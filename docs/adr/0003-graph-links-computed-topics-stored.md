# Graph links are computed on request; topics are stored

**Status:** accepted

The knowledge graph ([ADR 0002](0002-knowledge-graph-ontology.md)) needs two
derived facts, and we treat them differently. **Links are computed each time the
graph is requested**, by a Postgres function behind `GET /api/v1/graph`.
**A bookmark's topic is stored on the bookmark**, written by the AI step that
runs when a bookmark is saved.

The difference is cost and stability. Links are cheap to compute, and any new
bookmark can change which 3 are closest to an existing one. A topic costs an LLM
call and should not change between visits.

## Considered options

- **Store links in a table.** Rejected: every add, edit or delete would have to
  update other bookmarks' links, and a missed update leaves stale ones. Accounts
  are capped at 250 bookmarks (about 31,000 pairs), and the Postgres function
  took about 0.3 seconds at that cap in a local test.
- **Compute links in the browser.** Rejected: row-level security gives browsers
  no access to `bookmark_embeddings`, and sending 250 vectors of 1,536 numbers
  to the page would be wasteful.
- **Assign topics when the graph is requested.** Rejected: slow, costs an LLM
  call per bookmark, and could give a different answer each time.

## Consequences

- The cost of a request grows with the square of the bookmark count. Raising the
  250 cap substantially means revisiting this decision.
- Similarity only means something between embeddings from the same model.
  Changing `EMBEDDING_MODEL` requires re-embedding every bookmark.
- The topic list lives in backend code, not in a database constraint, so
  changing it needs no migration. It does require reassigning topics to
  existing bookmarks.
- Bookmarks saved before this feature need a one-time script to assign topics.
- A bookmark with no stored topic, because the AI step failed or has not
  finished, is shown as "Other".
