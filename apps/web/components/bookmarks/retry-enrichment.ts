import { createClient } from '@/lib/supabase/client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/** Re-runs AI enrichment in the background. Returns whether it was started. */
export async function retryEnrichment(bookmark: { id: string; title: string | null }): Promise<boolean> {
  try {
    const { data: { session } } = await createClient().auth.getSession();
    if (!session) return false;

    // Sending a title, even unchanged, makes the backend enrich the bookmark again.
    const response = await fetch(`${API_URL}/api/v1/bookmarks/${bookmark.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: bookmark.title }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
