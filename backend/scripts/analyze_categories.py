"""Report how many bookmark categories exist and what kinds. Read-only.

Prints markdown tables: totals, `type` column split, themes, near-duplicate
names and most-used names. Output has no user ids, but category names come from
users' bookmarks and this repo is public: check --names output before sharing.

Run from the backend dir (uses the Supabase project in backend/.env):
    uv run python scripts/analyze_categories.py
    uv run python scripts/analyze_categories.py --names   # + every name by theme
"""

import argparse
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from supabase import create_client

from app.core.config import settings

# ponytail: first matching regex wins, tuned by eye on the Dec 2026 names.
# New names may land in "Other"; use embeddings if the list outgrows this.
THEMES = [
    ("Placeholder / junk", r"^(uncategorized|unknown|placeholder|needs |empty)|^https?:"),
    ("Evaluation & benchmarking", r"\beval|benchmark|judge|grader|error analysis|statistic|standard error|confidence interval|critique shadow"),
    ("Safety, security & compliance", r"safety|security|secure|privacy|secrets|compliance|alignment|ethics|governance|sandbox|prompt injection"),
    ("Agents & tool use", r"agent|harness|tool[ -](call|us|integ)|\bmcp\b|context7|autonomous|orchestrat|self-improv|long horizon|antibrittle|collaborative ai|ai collaboration|skill"),
    ("Training & reinforcement learning", r"reinforcement|\brl\b|training|fine-tun|synthetic data"),
    ("Context, memory & retrieval", r"context|memory|\brag\b|retriev|embedding|search engine|enterprise search|code search|knowledge|ontolog|chunking|repl env|recursive language"),
    ("Business, finance & industry", r"business|enterprise|econom|industry|saas|job auto|adoption|transformation|customer|capital|hedge|invest|\bipo\b|multi-manager|operational infra|advertis|media planning|campaign|professional serv|legal|広告|frontier ai labs"),
    ("Models, architecture & inference", r"llm|language model|\blm\b|models?\b|transformer|attention|diffusion|multimodal|gemma|\bmoe\b|reasoning|inference|test-time|decomposition|audio support|prompt eng|hugging face"),
    ("Infrastructure & hardware", r"infrastructure|distributed|cloud|hardware|cerebras|wse-3|observability|monitoring|mlops|databricks|data engineering"),
    ("Software engineering & dev tools", r"software|developer|coding|code|github|open[ -]source|\bapi|sdk|slack|plugin|documentation|technical debt|automation|workflow|productivity|project management|team collab|specification|design|dashboard|iterative"),
    ("General AI / ML", r"\bai\b|\bagi\b|genai|artificial intelligence|machine learning|\bml\b|data science|anthropic"),
]


def theme_of(name: str) -> str:
    return next((t for t, rx in THEMES if re.search(rx, name)), "Other / non-AI")


def dedupe_key(name: str) -> str:
    """Collapse spelling variants: hyphens, '(LLMs)' suffixes, &/and, plurals."""
    name = re.sub(r"\s*\([^)]*\)$", "", name)
    name = re.sub(r"\band\b|[&/_-]", " ", name)
    return " ".join(re.sub(r"(?<=[a-z]{2})(?<!s)s$", "", w) for w in name.split())


def fetch_all(client, table: str, columns: str, order: list[str]) -> list[dict]:
    rows: list[dict] = []
    while True:
        query = client.table(table).select(columns)
        for col in order:
            query = query.order(col)
        page = query.range(len(rows), len(rows) + 999).execute().data
        if not page:
            return rows
        rows.extend(page)


def table(header: list[str], rows) -> None:
    print("| " + " | ".join(header) + " |\n|" + "---|" * len(header))
    for row in rows:
        print("| " + " | ".join(str(c) for c in row) + " |")
    print()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--names", action="store_true", help="list every name by theme")
    args = parser.parse_args()

    if not settings.supabase_url or not settings.supabase_service_role_key:
        print("ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.")
        return 1
    client = create_client(settings.supabase_url, settings.supabase_service_role_key)

    cats = fetch_all(client, "categories", "id,name,type,user_id", ["id"])
    links = fetch_all(
        client, "bookmark_categories", "bookmark_id,category_id",
        ["bookmark_id", "category_id"],
    )
    bookmarks = fetch_all(client, "bookmarks", "id,user_id", ["id"])

    name_of = {c["id"]: c["name"] for c in cats}
    uses = Counter(name_of[link["category_id"]] for link in links)
    names = set(name_of.values())
    linked_ids = {link["category_id"] for link in links}
    per_bookmark = Counter(link["bookmark_id"] for link in links)
    sizes = Counter(per_bookmark[b["id"]] for b in bookmarks)
    top_user = Counter(b["user_id"] for b in bookmarks).most_common(1)

    print("### Totals\n")
    table(["Metric", "Count"], [
        ("Category rows", len(cats)),
        ("Distinct names", len(names)),
        ("Rows with no bookmark", len(cats) - len(linked_ids)),
        ("Distinct names in use", len(uses)),
        ("Names used exactly once", sum(n == 1 for n in uses.values())),
        ("Bookmarks", len(bookmarks)),
        ("Bookmark-category links", len(links)),
        ("Users with bookmarks", len({b["user_id"] for b in bookmarks})),
        ("Bookmarks owned by the largest user", top_user[0][1] if top_user else 0),
    ])

    print("### `type` column\n")
    table(["Type", "Rows"], Counter(c["type"] for c in cats).most_common())

    print("### Categories per bookmark\n")
    table(["Categories", "Bookmarks"], sorted(sizes.items()))

    by_theme: dict[str, list[str]] = defaultdict(list)
    for name in sorted(names, key=lambda n: (-uses[n], n)):
        by_theme[theme_of(name)].append(name)
    theme_links = {t: sum(uses[n] for n in ns) for t, ns in by_theme.items()}
    assert sum(theme_links.values()) == len(links)

    print("### Themes\n")
    table(["Theme", "Distinct names", "Links", "% of links"], [
        (t, len(by_theme[t]), n, f"{n / max(len(links), 1):.0%}")
        for t, n in sorted(theme_links.items(), key=lambda x: -x[1])
    ])

    variants: dict[str, list[str]] = defaultdict(list)
    for name in sorted(names):
        variants[dedupe_key(name)].append(name)
    dupes = [v for v in variants.values() if len(v) > 1]
    print(f"### Spelling variants ({sum(map(len, dupes))} names → {len(dupes)})\n")
    table(["Variants", "Links"], [
        (", ".join(f"`{n}`" for n in v), sum(uses[n] for n in v)) for v in dupes
    ])

    print("### Names used more than once\n")
    table(["Name", "Links"], [(n, c) for n, c in uses.most_common() if c > 1])

    if args.names:
        print("### All names by theme\n")
        for theme, members in by_theme.items():
            print(f"**{theme}**: " + ", ".join(f"{n} ({uses[n]})" for n in members) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
