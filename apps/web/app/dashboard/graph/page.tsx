import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/dashboard';
import { GraphView } from '@/components/graph/graph-view';
import { getCategoryCounts } from '@/lib/category-counts';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Knowledge Graph | Recollect' };

export default async function KnowledgeGraphPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const [{ count: totalBookmarks }, categories] = await Promise.all([
    supabase.from('bookmarks').select('*', { count: 'exact', head: true }),
    getCategoryCounts(supabase),
  ]);

  return (
    <DashboardLayout
      user={user}
      categories={categories}
      totalBookmarks={totalBookmarks ?? 0}
      activeSection="graph"
      isAnonymous={user.is_anonymous === true}
    >
      <h1 className="font-display font-semibold text-xl sm:text-2xl tracking-tight text-surface-900 dark:text-surface-100">
        Knowledge Graph
      </h1>
      <p className="mt-1 mb-6 text-sm text-surface-600 dark:text-surface-400">
        Your bookmarks, grouped by topic. Lines join the most similar ones; thicker means closer.
      </p>
      <GraphView />
    </DashboardLayout>
  );
}
