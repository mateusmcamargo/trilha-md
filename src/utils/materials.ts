import type { Tables } from '#/types/database';

import type { createClient } from './supabase/server';

// PDFs live in a private bucket: signed links for one hour
export async function signMaterialUrls(
    supabase: Awaited<ReturnType<typeof createClient>>,
    materials: Tables<'activity_materials'>[],
) {
    const paths = materials.flatMap((material) => material.storage_path ?? []);
    const signed = new Map<string, string>();

    if (paths.length) {
        const { data } = await supabase.storage.from('materials').createSignedUrls(paths, 3600);
        data?.forEach(({ path, signedUrl }) => {
            if (path && signedUrl) signed.set(path, signedUrl);
        });
    }

    return materials.map((material) => ({
        ...material,
        signedUrl: material.storage_path ? signed.get(material.storage_path) ?? null : null,
    }));
}