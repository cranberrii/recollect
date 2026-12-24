# Spec: Knowledge Graph page

**Status:** built, not released

A dashboard page that shows a user's bookmarks as a graph, so they can see the
themes in what they saved and what connects those themes.

- Why it is modelled this way: [ADR 0002](../adr/0002-knowledge-graph-ontology.md)
- Why links are computed and topics stored: [ADR 0003](../adr/0003-graph-links-computed-topics-stored.md)
- Terms: [CONTEXT.md](../../CONTEXT.md)

## Scope

**In v1:** the graph page, its API endpoint, topic assignment for new and
existing bookmarks.

**Not in v1:** editing topics, filtering by topic, public or shared graphs,
hyperlink links, LLM-labelled relationships.

## 1. Database

One new migration in `supabase/migrations/`.

- **`bookmarks.topic`**: nullable `text`. Null means "not assigned". No check
  constraint, because the list lives in backend code.
- **Unique index on `bookmark_embeddings.bookmark_id`**. The current migrations
  define none, and the upsert in `_process_bookmark_ai` sends no `id`, so
  re-enriching a bookmark can insert a second embedding. Prod had no duplicates
  on 2026-12-24; check again before applying.
- **`graph_links(p_user_id uuid)`** returns `source uuid, target uuid,
  similarity float`:
  - For each of the user's bookmarks with an embedding, take the 3 others with
    the highest cosine similarity. Break ties by bookmark id.
  - Merge A→B and B→A into one row, with `source < target`.
  - Compare exactly rather than through the HNSW index, which is approximate and
    covers all users.
  - Run as security invoker, like the existing search functions, so row-level
    security still applies if a browser calls it directly.

## 2. Backend

### Topic assignment

- Add the 11 topics from ADR 0002, in that order, as a constant in
  `app/services/llm_ai.py`. This is the only definition of the list.
- Add a required `topic` field to the `enrich_bookmark` JSON schema, as an enum
  of the list. Tell the model to pick the most specific topic, and "General AI /
  ML" only when no other AI topic fits.
- Validate the returned value. Treat anything not on the list as null.
- `_process_bookmark_ai` saves the topic together with the summary. If
  enrichment fails or returns no valid topic, leave the stored topic unchanged.
- Change the embedding upsert to conflict on `bookmark_id`.

A topic is therefore reassigned whenever a bookmark's title, description or
content is edited, which already re-runs enrichment.

### `GET /api/v1/graph`

New router `app/api/v1/graph.py`, registered in `app/main.py`. Requires a signed-in
user; guests are allowed. The backend uses the service role key, which bypasses
row-level security, so **every query must filter by the user's id**.

```json
{
  "topics": ["Agents & tool use", "..."],
  "nodes": [
    {
      "id": "uuid",
      "url": "https://example.com",
      "title": "Example",
      "summary": "…",
      "favicon_url": "https://example.com/favicon.ico",
      "topic": "Agents & tool use",
      "categories": ["ai agents"]
    }
  ],
  "links": [{ "source": "uuid", "target": "uuid", "similarity": 0.83 }]
}
```

- `topics` is the full list in order, so the web app never hard-codes it.
- `nodes` holds every bookmark, including archived ones and ones without an
  embedding. `topic` is never null: the API returns "Other" when none is stored.
- `title` and `summary` can be null. The page falls back to the URL for a title.
- Never return `content` or embeddings.

## 3. Web

### Page and navigation

- Route: `apps/web/app/dashboard/graph/page.tsx`, using `DashboardLayout` and the
  same signed-out redirect as the dashboard.
- Sidebar: add "Knowledge Graph" under "All Bookmarks", linking to
  `/dashboard/graph`.
- "All Bookmarks" has no link today. Give it `/dashboard`, or it does nothing
  from the graph page.
- Reading and Archive filter the dashboard list only. Hide that section on the
  graph page.
- Both pages need the sidebar's category counts, so move that query out of
  `app/dashboard/page.tsx` into a shared helper.

### Graph

- Draw with `react-force-graph-2d`, the only new dependency. Load it with server
  rendering turned off, since it needs a browser canvas.
- **Nodes** are coloured by topic. Hovering shows the title.
- **Topic labels** appear as text over each topic's region, so colour is never
  the only cue. Topics with no bookmarks are not shown.
- **Layout** pulls each node towards its topic's region.
- **Lines** get thicker and darker with similarity. Scale to the range in the
  response, because scores sit close together.
- Zoom, pan and drag work with mouse and touch. Colours must be readable in light
  and dark mode.
- With reduced motion turned on, show the settled layout without animating it.

### Details panel

Clicking a node highlights it and its links and opens a panel with its title,
summary, topic, categories, linked bookmarks (most similar first) and an "Open
link" button that opens a new tab. Clicking a linked bookmark moves the selection
to it. The panel sits at the side on desktop and at the bottom on phones. It
closes with a button, Escape, or a click on empty space.

### List

Below the graph, list all bookmarks grouped by topic, in topic order. Selecting
one opens the same panel. The canvas is invisible to keyboards and screen
readers, so everything in the graph must also be reachable from this list.

### States

| State | Shown |
|---|---|
| Loading | A loading indicator. The backend scales to zero, so the first request can be slow |
| Request failed | An error message with a retry button |
| 0-1 bookmarks | A short message inviting the user to save more |
| 2 or more | The graph and list |

## 4. Existing bookmarks

`backend/scripts/backfill_topics.py` assigns a topic to every bookmark that has
none, for all users. It makes one small LLM call per bookmark from the saved
title, description and summary.

- Dry run by default: prints how many bookmarks it would process, without
  calling the LLM or writing anything. `--apply` does both.
- Safe to re-run: it skips bookmarks that already have a topic.
- One failed bookmark is reported and does not stop the rest.

## 5. Tests

- `enrich_bookmark` returns a valid topic, and null for one not on the list.
- A failed enrichment leaves an existing topic unchanged.
- `GET /api/v1/graph` rejects a request without a token.
- One user's response never contains another user's bookmarks or links.
- Archived bookmarks and bookmarks without an embedding are in `nodes`.
- A bookmark with no stored topic is returned as "Other".
- `graph_links`, against a real Postgres with pgvector: no self-links, no
  duplicate pairs, and every bookmark with an embedding has at least
  min(3, others) links.

Before release, check the page in a browser at desktop and phone widths, in light
and dark mode, and using only the keyboard.

## 6. Release order

1. Check for duplicate embeddings, then apply the migration.
2. Deploy the backend, then the web app.
3. Run the backfill: dry run, then `--apply`.

Merging to `master` deploys both services automatically, so apply the migration
before merging. The backfill uses the `LLM_MODEL` in `backend/.env`; set it to the
production model for this run so old and new bookmarks are classified alike.

The migration goes first because the new backend writes to `topic`. Until the
backfill runs, existing bookmarks show as "Other".
