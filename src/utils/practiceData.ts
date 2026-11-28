import { cache } from 'react';

import { parseItem, type ActivityItem, type ItemSolution } from '#/components/minigames/types';
import type { Tables } from '#/types/database';

import { activeFirst, bestAttempt, getMenteeData, isOpenTrail } from './menteeData';
import { mockActivities, mockActivityItems, mockRows } from './mockData';
import { isMockMode } from './mockMode';
import { fetchAll } from './supabase/fetchAll';
import { createClient } from './supabase/server';

type ScoredAttempt = Pick<Tables<'attempts'>, 'correct_count' | 'total_count' | 'xp'>;

type AnswerRow = Pick<Tables<'practice_answers'>, 'item_id' | 'is_correct' | 'answered_at'>;

// remote activity with a finished attempt, with every finished attempt of hers
interface PracticeRow {
    id: string;
    title: string;
    position: number;
    editionId: string;
    trailName: string;
    attempts: ScoredAttempt[];
}

function buildActivity({ attempts, ...activity }: PracticeRow) {
    const best = bestAttempt(attempts);

    return {
        ...activity,
        best: { correct: best?.correct_count ?? 0, total: best?.total_count ?? 0 },
        // some attempt with every item right
        mastered: attempts.some((attempt) =>
            !!attempt.total_count && attempt.correct_count === attempt.total_count),
    };
}

export type PracticeActivity = ReturnType<typeof buildActivity>;

interface PracticeData {
    activities: PracticeActivity[];
    reviewItemIds: string[]; // newest mistake first
}

const nothingToPractice: PracticeData = { activities: [], reviewItemIds: [] };

// items whose latest answer (trail or practice) is wrong, newest first
function reviewIds(answers: AnswerRow[]) {
    const latest = new Map<string, boolean>();

    [...answers]
        .sort((a, b) => Date.parse(b.answered_at) - Date.parse(a.answered_at))
        .forEach((row) => {
            if (!latest.has(row.item_id)) latest.set(row.item_id, row.is_correct);
        });

    return [...latest].filter(([, isCorrect]) => !isCorrect).map(([itemId]) => itemId);
}

function mockPractice() {
    const enrollment = mockRows.enrollments[0];

    const activities = mockActivities.flatMap((activity) => {
        const attempts = mockRows.attempts
            .filter((attempt) => attempt.activity_id === activity.id && attempt.finished_at)
            .map((attempt) => ({ ...attempt, xp: null }));

        return attempts.length ? [buildActivity({
            id:        activity.id,
            title:     activity.title,
            position:  activity.position ?? 0,
            editionId: enrollment.edition_id,
            trailName: enrollment.editions.name,
            attempts,
        })] : [];
    });

    // the last two items of every activity she didn't master, latest activity first
    const review = activities
        .filter((activity) => !activity.mastered)
        .reverse()
        .flatMap((activity) => [`${activity.id}-item-4`, `${activity.id}-item-5`]);

    return { activities, reviewItemIds: review };
}

// finished remote activities of her trails (active or completed) and the mistakes to review
export const getPracticeData = cache(async (): Promise<PracticeData> => {
    if (isMockMode) return mockPractice();

    const { user, enrollments } = await getMenteeData();
    const trails = enrollments.filter(isOpenTrail).sort(activeFirst);

    if (!trails.length) return nothingToPractice;

    const supabase = await createClient();

    const attempts = await fetchAll((from, to) => supabase.from('attempts')
        .select('activity_id, correct_count, total_count, xp, activities!inner(title, position, kind, edition_id)')
        .eq('mentee_id', user.id)
        .not('finished_at', 'is', null)
        .eq('activities.kind', 'remota')
        .in('activities.edition_id', trails.map((trail) => trail.editionId))
        .order('id').range(from, to));

    if (attempts.error) throw new Error(attempts.error.message);

    const rows = new Map<string, PracticeRow>();

    attempts.data.forEach(({ activity_id, activities, ...attempt }) => {
        const row: PracticeRow = rows.get(activity_id) ?? {
            id:        activity_id,
            title:     activities.title,
            position:  activities.position ?? 0,
            editionId: activities.edition_id,
            trailName: trails.find((trail) => trail.editionId === activities.edition_id)?.name ?? 'Sem nome',
            attempts:  [],
        };
        row.attempts.push(attempt);
        rows.set(activity_id, row);
    });

    // trail by trail, in the trail order
    const trailIndex = (editionId: string) => trails.findIndex((trail) => trail.editionId === editionId);
    const activities = [...rows.values()]
        .sort((a, b) => trailIndex(a.editionId) - trailIndex(b.editionId) || a.position - b.position)
        .map(buildActivity);

    if (!activities.length) return nothingToPractice;

    const ids = activities.map((activity) => activity.id);

    const [trailAnswers, practiceAnswers] = await Promise.all([
        fetchAll((from, to) => supabase.from('attempt_answers')
            .select('item_id, is_correct, answered_at, attempts!inner(mentee_id, activity_id)')
            .eq('attempts.mentee_id', user.id)
            .in('attempts.activity_id', ids)
            .order('attempt_id').order('item_id').range(from, to)),
        fetchAll((from, to) => supabase.from('practice_answers')
            .select('item_id, is_correct, answered_at, activity_items!inner(activity_id)')
            .eq('mentee_id', user.id)
            .in('activity_items.activity_id', ids)
            .order('id').range(from, to)),
    ]);

    if (trailAnswers.error) throw new Error(trailAnswers.error.message);
    if (practiceAnswers.error) throw new Error(practiceAnswers.error.message);

    return { activities, reviewItemIds: reviewIds([...trailAnswers.data, ...practiceAnswers.data]) };
});

// what the player needs; solutions only in demo mode
interface PracticeItems {
    items: ActivityItem[];
    solutions?: Record<string, ItemSolution>;
}

const toItems = (rows: Parameters<typeof parseItem>[0][]) =>
    rows.map(parseItem).filter((item): item is ActivityItem => !!item);

// every item of one activity, in its order
export async function getActivityItems(activityId: string): Promise<PracticeItems> {
    if (isMockMode) return mockActivityItems(activityId);

    const supabase = await createClient();
    const { data, error } = await supabase.from('activity_items')
        .select('id, type, content').eq('activity_id', activityId).order('position');

    if (error) throw new Error(error.message);
    return { items: toItems(data) };
}

// items of any activity, in the requested order (mistake review)
export async function getPracticeItems(ids: string[]): Promise<PracticeItems> {
    if (isMockMode) {
        // mock item ids are '<activity id>-item-<number>'
        const sources = ids.map((id) => mockActivityItems(id.replace(/-item-\d+$/, '')));

        return {
            items: ids.flatMap((id, index) => sources[index].items.find((item) => item.id === id) ?? []),
            solutions: Object.assign({}, ...sources.map((source) => source.solutions)),
        };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.from('activity_items').select('id, type, content').in('id', ids);

    if (error) throw new Error(error.message);

    const items = toItems(data);
    return { items: ids.flatMap((id) => items.find((item) => item.id === id) ?? []) };
}