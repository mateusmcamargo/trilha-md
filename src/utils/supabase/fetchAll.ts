// must not be above the max rows of the api (supabase/config.toml: max_rows)
const PAGE_SIZE = 1000;

// the api cuts every response at its row limit: reads page by page until a short one.
// The query needs a unique order, so no row is skipped or repeated between pages
export async function fetchAll<Row>(
    page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>,
) {
    const rows: Row[] = [];

    for (;;) {
        const { data, error } = await page(rows.length, rows.length + PAGE_SIZE - 1);
        rows.push(...data ?? []);

        if (error || !data || data.length < PAGE_SIZE) return { data: rows, error };
    }
}