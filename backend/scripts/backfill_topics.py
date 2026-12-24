"""Assign a topic to bookmarks that have none, for all users.

Makes one small LLM call per bookmark, from its saved title, description and
summary. Uses the Supabase project and LLM_MODEL in backend/.env. Safe to
re-run: bookmarks that already have a topic are skipped.

Run from the backend dir:
    uv run python scripts/backfill_topics.py                # dry run, no LLM calls
    uv run python scripts/backfill_topics.py --apply        # classify and save
    uv run python scripts/backfill_topics.py --all --apply  # redo every bookmark,
                                                            # after changing TOPICS
"""

import argparse
import asyncio
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from supabase import create_client

from app.core.config import settings
from app.services.llm_ai import classify_topic


def fetch_bookmarks(client, redo_all: bool) -> list[dict]:
    rows: list[dict] = []
    while True:
        query = client.table("bookmarks").select("id,title,description,summary")
        if not redo_all:
            query = query.is_("topic", "null")
        page = query.order("id").range(len(rows), len(rows) + 999).execute().data
        if not page:
            return rows
        rows.extend(page)


async def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="call the LLM and save")
    parser.add_argument("--all", action="store_true", help="redo existing topics too")
    args = parser.parse_args()

    if not settings.supabase_url or not settings.supabase_service_role_key:
        print("ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.")
        return 1

    client = create_client(settings.supabase_url, settings.supabase_service_role_key)
    bookmarks = fetch_bookmarks(client, args.all)
    print(f"{len(bookmarks)} bookmarks to classify with {settings.llm_model}")
    print(f"in {settings.supabase_url}")
    if not args.apply:
        print("Dry run. Re-run with --apply to classify and save.")
        return 0

    saved: Counter[str] = Counter()
    failed = 0
    # ponytail: one at a time; run a few concurrently if this ever takes too long.
    for b in bookmarks:
        try:
            topic = await classify_topic(
                b["title"] or "", b["description"] or "", b["summary"] or ""
            )
            if topic is None:
                raise ValueError("model returned no valid topic")
            client.table("bookmarks").update({"topic": topic}).eq("id", b["id"]).execute()
            saved[topic] += 1
        except Exception as e:
            failed += 1
            print(f"FAILED {b['id']}: {e}")

    for topic, count in saved.most_common():
        print(f"{count:4}  {topic}")
    print(f"Saved {saved.total()}, failed {failed}.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
