-- Knowledge graph: see docs/adr/0002 and docs/adr/0003.

-- One topic per bookmark, chosen by the LLM. NULL = not assigned yet.
-- No CHECK constraint: the list lives in backend/app/services/llm_ai.py.
ALTER TABLE public.bookmarks ADD COLUMN IF NOT EXISTS topic TEXT;

-- One embedding per bookmark. Fails if duplicates exist: remove the older rows first.
CREATE UNIQUE INDEX IF NOT EXISTS bookmark_embeddings_bookmark_unique
  ON public.bookmark_embeddings(bookmark_id);

-- Links each of a user's bookmarks to its 3 most similar, as undirected pairs.
-- MATERIALIZED forces an exact comparison within one user, instead of the HNSW
-- index, which is approximate and spans all users.
CREATE OR REPLACE FUNCTION public.graph_links(p_user_id UUID)
RETURNS TABLE (
  source UUID,
  target UUID,
  similarity FLOAT
)
LANGUAGE SQL STABLE
AS $$
  WITH mine AS MATERIALIZED (
    SELECT b.id, be.embedding
    FROM public.bookmarks b
    INNER JOIN public.bookmark_embeddings be ON be.bookmark_id = b.id
    WHERE b.user_id = p_user_id
      AND be.embedding IS NOT NULL
  )
  SELECT
    LEAST(a.id, near.id) AS source,
    GREATEST(a.id, near.id) AS target,
    MAX(1 - near.distance) AS similarity
  FROM mine a
  CROSS JOIN LATERAL (
    SELECT o.id, a.embedding <=> o.embedding AS distance
    FROM mine o
    WHERE o.id <> a.id
    ORDER BY distance, o.id
    LIMIT 3
  ) near
  GROUP BY 1, 2;
$$;
