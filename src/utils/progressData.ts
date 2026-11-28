import { cache } from 'react';
import { notFound } from 'next/navigation';

import type { Tables } from '#/types/database';

import { buildDashboard, type DashboardInput } from './dashboardData';
import { bestAttempt, buildTrail, getMenteeData, isOpenTrail } from './menteeData';
import { mockActivities, mockProgressInput } from './mockData';
import { isMockMode } from './mockMode';
import { fetchAll } from './supabase/fetchAll';
import { createClient } from './supabase/server';

// finished attempts with their xp (DashboardInput doesn't carry it)
type ScoredAttempt = Pick<Tables<'attempts'>, 'activity_id' | 'correct_count' | 'total_count' | 'xp'>;

interface ProgressTrail {
    editionId: string;
    name: string;
    status: string;
}

// one line per remote activity of the trail, in the trail order
function buildActivities(input: DashboardInput, scored: ScoredAttempt[]) {
    // presences and reflections only change the branches, not used here
    const { trailItems } = buildTrail(input.activities, input.attempts, new Set(), new Set());

    return trailItems.map((item) => {
        const own = scored.filter((attempt) => attempt.activity_id === item.id);
        const best = bestAttempt(own);

        return {
            id: item.id,
            title: item.title,
            status: item.status,
            attempts: own.length,
            best: best ? { correct: best.correct_count ?? 0, total: best.total_count ?? 0 } : null,
            xp: best?.xp ?? 0,
        };
    });
}

function buildProgress(
    input: DashboardInput,
    editionId: string,
    trails: ProgressTrail[],
    scored: ScoredAttempt[],
) {
    return {
        ...buildDashboard(input),
        editionId,
        trails,
        activities: buildActivities(input, scored),
        // only once signed
        certificateCode: input.certificate?.status === 'signed' ? input.certificate.code : null,
    };
}

function mockProgress(editionId: string, trails: ProgressTrail[]) {
    const scored = mockProgressInput.attempts.filter((attempt) => attempt.finished_at).map((attempt) => {
        const points = mockActivities.find((activity) => activity.id === attempt.activity_id)?.points ?? 0;
        return {
            ...attempt,
            xp: attempt.total_count ? Math.round((points * (attempt.correct_count ?? 0)) / attempt.total_count) : 0,
        };
    });

    return buildProgress(mockProgressInput, editionId, trails, scored);
}

// her own progress, with the same math as the mentor's panel; null: no trail yet.
// Without an edition, the active trail, otherwise the most recent one
export const getMyProgress = cache(async (edition?: string) => {
    const { user, stats: { totalXp }, enrollments } = await getMenteeData();

    // newest first
    const trails = enrollments.filter(isOpenTrail);
    if (!trails.length) return null;

    const trail = edition
        ? trails.find((row) => row.editionId === edition)
        : trails.find((row) => row.status === 'active') ?? trails[0];
    if (!trail) notFound();

    const { editionId } = trail;
    if (isMockMode) return mockProgress(editionId, trails);

    const supabase = await createClient();

    const [
        activities, attendance, reflections, attempts, answers, stats, certificate, xpEntries,
    ] = await Promise.all([
        supabase.from('activities')
            .select('id, title, kind, position, parent_id, starts_at, ends_at, activity_items(count)')
            .eq('edition_id', editionId),
        supabase.from('attendance').select('activity_id, status, checked_in_at, activities!inner(edition_id)')
            .eq('mentee_id', user.id).eq('activities.edition_id', editionId),
        supabase.from('reflections').select('activity_id, rating, content, created_at')
            .eq('mentee_id', user.id).eq('edition_id', editionId),
        fetchAll((from, to) => supabase.from('attempts')
            .select(`activity_id, finished_at, correct_count, total_count, xp,
                attempt_answers(count), activities!inner(edition_id)`)
            .eq('mentee_id', user.id).eq('activities.edition_id', editionId)
            .order('id').range(from, to)),
        fetchAll((from, to) => supabase.from('attempt_answers')
            .select('is_correct, attempts!inner(mentee_id, activities!inner(edition_id))')
            .eq('attempts.mentee_id', user.id).eq('attempts.activities.edition_id', editionId)
            .order('attempt_id').order('item_id').range(from, to)),
        supabase.from('user_stats').select('streak_days, last_active_on').eq('profile_id', user.id).maybeSingle(),
        supabase.from('certificates').select('id, status, certificate_code')
            .eq('mentee_id', user.id).eq('edition_id', editionId).maybeSingle(),
        supabase.from('xp_entries').select('xp, earned_at').eq('mentee_id', user.id).eq('edition_id', editionId),
    ]);

    for (const result of [
        activities, attendance, reflections, attempts, answers, stats, certificate, xpEntries,
    ]) {
        if (result.error) throw new Error(result.error.message);
    }

    const input: DashboardInput = {
        // the screen shows no avatar
        mentee: { id: user.id, full_name: user.name, username: user.username, avatar_url: null },
        avatarUrl: null,
        trailName: trail.name,
        trailSubtitle: trail.subtitle,
        trailCompleted: trail.status === 'completed',
        activities: activities.data!.map(({ activity_items, ...activity }) => ({
            ...activity,
            itemCount: activity_items[0]?.count ?? 0,
        })),
        attendance: attendance.data!,
        reflections: reflections.data!,
        attempts: attempts.data!.map(({ attempt_answers, ...attempt }) => ({
            ...attempt,
            answered: attempt_answers[0]?.count ?? 0,
        })),
        answers: answers.data!,
        xpEntries: xpEntries.data!,
        stats: stats.data,
        certificate: certificate.data && {
            id: certificate.data.id,
            status: certificate.data.status,
            code: certificate.data.certificate_code,
        },
        xpAllTrails: totalXp,
    };

    const finished = attempts.data!.filter((attempt) => attempt.finished_at);

    return buildProgress(input, editionId, trails, finished);
});