import { cache } from 'react';

import type { MaterialWithUrl } from '#/components/MaterialList/MaterialList';
import type { Tables } from '#/types/database';

import { signMaterialUrls } from './materials';
import { activeFirst, getMenteeData, isOpenTrail, type EventStatus } from './menteeData';
import { mockEvents, mockMaterials } from './mockData';
import { isMockMode } from './mockMode';
import { createClient } from './supabase/server';

type EventRow = Pick<Tables<'activities'>, 'id' | 'title' | 'starts_at' | 'edition_id'>;

type MenteeData = Awaited<ReturnType<typeof getMenteeData>>;

// what the queries return (or the mock)
interface FilesRows {
    events: EventRow[];
    materials: MaterialWithUrl[]; // only of events with her presence
}

// active trail first, then the completed ones (newest first)
function buildFiles({ enrollments, trailItems, attendedIds }: MenteeData, rows: FilesRows) {
    const branches = trailItems.flatMap((item) => item.branches);

    return enrollments
        .filter(isOpenTrail)
        .sort(activeFirst)
        .map((enrollment) => {
            const current = enrollment.status === 'active';

            const events = rows.events
                .filter((event) => event.edition_id === enrollment.editionId)
                .flatMap((event) => {
                    if (!event.starts_at) return [];

                    // current trail: same status as the trail; completed ones show only attended events
                    const status: EventStatus | undefined = current
                        ? branches.find((branch) => branch.id === event.id)?.status
                        : attendedIds.includes(event.id) ? 'attended' : undefined;
                    if (!status) return [];

                    return [{
                        id: event.id,
                        title: event.title,
                        startsAt: event.starts_at,
                        status,
                        materials: rows.materials.filter((material) => material.activity_id === event.id),
                    }];
                })
                // newest first
                .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

            return { editionId: enrollment.editionId, name: enrollment.name, current, events };
        });
}

export type FilesTrail = ReturnType<typeof buildFiles>[number];

export const getFilesData = cache(async () => {
    const mentee = await getMenteeData();

    if (isMockMode) {
        return buildFiles(mentee, {
            events: mockEvents,
            materials: mockMaterials
                .filter((material) => mentee.attendedIds.includes(material.activity_id))
                .map((material) => ({ ...material, signedUrl: null })),
        });
    }

    const editionIds = mentee.enrollments.filter(isOpenTrail).map((enrollment) => enrollment.editionId);
    if (!editionIds.length) return [];

    const supabase = await createClient();

    const events = await supabase.from('activities').select('id, title, starts_at, edition_id')
        .eq('kind', 'presencial').in('edition_id', editionIds);

    if (events.error) throw new Error(events.error.message);

    const eventIds = events.data.map((event) => event.id);

    // RLS: only the materials of events with her presence come back
    const materials = eventIds.length
        ? await supabase.from('activity_materials').select('*').in('activity_id', eventIds)
            .order('position').order('created_at')
        : null;

    if (materials?.error) throw new Error(materials.error.message);

    return buildFiles(mentee, {
        events: events.data,
        materials: await signMaterialUrls(supabase, materials?.data ?? []),
    });
});