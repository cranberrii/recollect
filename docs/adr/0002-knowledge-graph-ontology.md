# The knowledge graph has one node type, one link type, and a fixed topic list

**Status:** accepted

The Knowledge Graph page exists to show a user **what themes run through their
bookmarks and what connects those themes**. We chose the smallest ontology that
does this:

- **Node: a bookmark.** Every bookmark of the signed-in user appears, including
  archived ones and ones without an embedding (those have no links). Two users
  who save the same URL have two unrelated nodes.
- **Link: similarity.** Each bookmark links to its 3 most similar bookmarks by
  embedding. Links have no direction, and A→B and B→A are one link.
- **Topic: an attribute of a bookmark, not a node.** The LLM picks exactly one
  from a fixed list. A topic shows as a colour, a label and a region of the
  layout. Lines crossing between regions show how topics connect.

Categories stay as descriptive detail on a bookmark and do not shape the graph.

## Topics

1. Agents & tool use
2. Models, architecture & inference
3. Evaluation & benchmarking
4. Training & reinforcement learning
5. Context, memory & retrieval
6. Safety, security & compliance
7. Infrastructure & hardware
8. Software engineering & dev tools
9. Business, finance & industry
10. General AI / ML (only when none of the above fits)
11. Other

The list comes from grouping the category names in prod into broad themes.

## Considered options

The figures come from the largest account in prod on 2026-12-24 (51 bookmarks,
50 with embeddings).

**What links bookmarks**

- **Shared categories.** Rejected: 93% of category names label a single
  bookmark, so 15 of the 50 would have no link.
- **A similarity cutoff.** Rejected: no value works well. 0.60 gives 365 links,
  and 0.70 leaves 16 bookmarks unlinked.
- **3 most similar (chosen).** 119 links and nothing unlinked.
- **Hyperlinks between saved pages.** Deferred: the scraper keeps only text, so
  this needs scraper changes and re-scraping.
- **LLM-labelled relationships** ("extends", "contradicts"). Deferred: one LLM
  call per pair, and the labels can be wrong.

**What a topic is**

- **Existing categories as nodes.** Rejected: 221 extra nodes, 205 of them
  attached to one bookmark.
- **Groups discovered from the links.** Rejected: adding one bookmark moved
  12-17% of the others to a different group on average, and up to 35-45%.
- **Fixed list (chosen).** Stable, needs no separate naming step, and is
  assigned in the LLM call that already writes the summary and categories.

## Consequences

- The list reflects AI-focused bookmarks, mostly one user's. Someone who saves
  other subjects will see mostly "Other". Revisit the list if "Other" grows.
- Topics and similarity are independent signals and will often disagree. In a
  rough test that guessed topics from category names, 34% of links joined
  bookmarks with the same topic (17% expected by chance). The layout therefore
  has to pull topics together; the links alone will not.
- An outlier still gets 3 links even when nothing is truly similar. Line
  thickness shows similarity, so weak links must look weak.
- Users cannot change a topic in v1.
