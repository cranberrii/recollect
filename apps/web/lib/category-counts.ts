import type { createClient } from '@/lib/supabase/server';

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

/** The signed-in user's categories with bookmark counts, most used first. */
export async function getCategoryCounts(supabase: SupabaseServerClient) {
  const { data } = await supabase
    .from('bookmark_categories')
    .select(`
      categories (
        name
      )
    `);

  const counts: Record<string, number> = {};
  data?.forEach((item: { categories: { name: string } | { name: string }[] | null }) => {
    const categories = item.categories;
    // Handle both single object and array cases
    const name = Array.isArray(categories) ? categories[0]?.name : categories?.name;
    if (name) {
      counts[name] = (counts[name] || 0) + 1;
    }
  });

  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}
