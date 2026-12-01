# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Heavy readers, researchers and developers who save a lot of links (articles, papers, docs, repos, blog posts) and later can't find them again by title or folder.

## Product Purpose
Recollect is an AI-powered bookmark manager. You save a URL; it scrapes the page, writes a summary, assigns categories and embeds the content so you can find it later by what it was about, not what it was called. Success: a user types a half-remembered idea and gets the right link back.

## Positioning
Search by meaning over your own saved links. Hybrid search (semantic + category keyword, fused with RRF) on content Recollect read for you at save time.

## Operating Context
- Save from the web app (paste a URL). A Chrome extension exists but is **not public yet**; do not link or promote it.
- Dashboard: collections, reading list, archive, search modes (semantic / keyword / hybrid).
- Auth: Google OAuth or email/password via Supabase at `/login`.
- Guest mode: anonymous session, no account needed, limited to **10 bookmarks**.

## Capabilities and Constraints
- Scraping: title, description, content, favicon (50KB, 10s timeout).
- AI summary + categories per bookmark; embeddings for semantic search.
- Archive of page content; reading list.
- Undecided / do not claim: pricing, free vs paid, open-source status, privacy/data-retention promises.

## Brand Commitments
Name: Recollect. Logo mark: Fraunces bold "R" on an amber gradient tile (sidebar, landing, login).

## Evidence on Hand
No testimonials, user counts, press, or benchmarks exist. Do not fabricate any.

## Product Principles
- Finding beats filing: users should never have to organize to retrieve.
- Let people try before committing (guest mode).
- Claim only what the product does today.
