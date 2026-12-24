import { createClient } from '@/lib/supabase/server';
import { getCategoryCounts } from '@/lib/category-counts';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/dashboard';
import { QuickStats } from '@/components/dashboard/quick-stats';
import { BookmarkSection } from '@/components/bookmarks/bookmark-section';
import { HealthCheck } from '@/components/dashboard/health-check';

const PAGE_SIZE = 20;

export default async function DashboardPage({ searchParams }: { searchParams: { page?: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Total count (not capped by display limit)
  const { count: totalBookmarks } = await supabase
    .from('bookmarks')
    .select('*', { count: 'exact', head: true });

  const totalPages = Math.max(1, Math.ceil((totalBookmarks ?? 0) / PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1));

  // Fetch one page of bookmarks with categories
  const { data: bookmarks } = await supabase
    .from('bookmarks')
    .select(`
      *,
      bookmark_categories (
        categories (
          name
        )
      )
    `)
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  // Date boundaries for stats
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const { count: recentlyAdded } = await supabase
    .from('bookmarks')
    .select('*', { count: 'exact', head: true })
    .gt('created_at', oneDayAgo.toISOString());

  const { count: thisWeekAdded } = await supabase
    .from('bookmarks')
    .select('*', { count: 'exact', head: true })
    .gt('created_at', oneWeekAgo.toISOString());

  const { count: lastWeekAdded } = await supabase
    .from('bookmarks')
    .select('*', { count: 'exact', head: true })
    .gt('created_at', twoWeeksAgo.toISOString())
    .lte('created_at', oneWeekAgo.toISOString());

  const categories = await getCategoryCounts(supabase);

  const stats = {
    totalBookmarks: totalBookmarks ?? 0,
    categoriesCount: categories.length,
    recentlyAdded: recentlyAdded ?? 0,
    thisWeekAdded: thisWeekAdded ?? 0,
    lastWeekAdded: lastWeekAdded ?? 0,
    topCategory: categories[0]?.name,
  };

  return (
    <DashboardLayout
      user={user}
      categories={categories}
      totalBookmarks={totalBookmarks ?? 0}
      activeSection="all"
      isAnonymous={user.is_anonymous === true}
    >
      <HealthCheck />
      <QuickStats stats={stats} />
      <BookmarkSection initialBookmarks={bookmarks || []} totalBookmarks={totalBookmarks ?? 0} page={page} totalPages={totalPages} />
    </DashboardLayout>
  );
}
