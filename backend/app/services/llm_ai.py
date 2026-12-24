import json
import logging
from dataclasses import dataclass

from openai import AsyncOpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)


# OpenRouter client (OpenAI-compatible)
client = AsyncOpenAI(
    api_key=settings.openrouter_api_key,
    base_url=settings.openrouter_base_url,
)


# The only definition of the topic list, in display order (docs/adr/0002).
# After changing it, reassign existing bookmarks: scripts/backfill_topics.py --all
OTHER_TOPIC = "Other"
TOPIC_GUIDE = {
    "Agents & tool use": "building or running AI agents: harnesses, orchestration, tool calling, coding agents",
    "Models, architecture & inference": "how models work or are served: architectures, model releases, inference speed",
    "Evaluation & benchmarking": "measuring AI quality: evals, benchmarks, graders, LLM judges",
    "Training & reinforcement learning": "making models better: pre-training, post-training, fine-tuning, RL",
    "Context, memory & retrieval": "getting information to a model: RAG, embeddings, search, agent memory, long context",
    "Safety, security & compliance": "AI safety, alignment, security, privacy, regulation",
    "Infrastructure & hardware": "chips, GPUs, clusters, cloud, data platforms, observability",
    "Software engineering & dev tools": "programming, databases, APIs and developer tools that are not mainly about AI agents",
    "Business, finance & industry": "companies, markets, investing, jobs, how organisations adopt technology",
    "General AI / ML": "AI content that spans several topics above with no main one",
    OTHER_TOPIC: "not about any of the above",
}
TOPICS = list(TOPIC_GUIDE)
TOPIC_SCHEMA = {"type": "string", "enum": TOPICS}
# Spelled out in the prompt because models may not see the schema's enum.
TOPIC_RULE = (
    "Pick the one topic that best matches the main subject, using its exact name. "
    "Judge by what the content is about, not by who wrote it or where it is used: "
    "evaluating agents is Evaluation & benchmarking.\n"
    + "\n".join(f"- {name}: {guide}" for name, guide in TOPIC_GUIDE.items())
)


@dataclass
class BookmarkEnrichment:
    summary: str
    categories: list[str]
    topic: str | None = None


def _valid_topic(value: object) -> str | None:
    """The schema asks for a listed topic, but not every model honours it."""
    return value if value in TOPICS else None


async def enrich_bookmark(
    title: str, description: str, content: str
) -> BookmarkEnrichment:
    """Generate a bookmark summary and categories in one LLM request."""
    prompt = f"""Analyze this website.

Title: {title}
Description: {description}
Content excerpt: {content[:10000]}

Summarize the content in 2-3 sentences and suggest 3-5 relevant categories.
{TOPIC_RULE}"""

    response = await client.chat.completions.create(
        model=settings.llm_model,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=512,
        response_format={
            "type": "json_schema",
            "json_schema": {
                "name": "bookmark_enrichment",
                "strict": True,
                "schema": {
                    "type": "object",
                    "properties": {
                        "summary": {"type": "string"},
                        "categories": {
                            "type": "array",
                            "items": {"type": "string"},
                            "minItems": 3,
                            "maxItems": 5,
                        },
                        "topic": TOPIC_SCHEMA,
                    },
                    "required": ["summary", "categories", "topic"],
                    "additionalProperties": False,
                },
            },
        },
        extra_body={"reasoning": {"effort": "low"}},
    )

    result = json.loads(response.choices[0].message.content or "{}")
    categories = [
        category.strip().lower().replace("_", " ")
        for category in result.get("categories", [])
        if category.strip()
    ]
    return BookmarkEnrichment(
        summary=result.get("summary", ""),
        categories=categories[:5],
        topic=_valid_topic(result.get("topic")),
    )


async def classify_topic(title: str, description: str, summary: str) -> str | None:
    """Pick a topic for an already enriched bookmark. None if the answer is invalid."""
    prompt = f"""Classify this bookmark.

Title: {title}
Description: {description}
Summary: {summary}

{TOPIC_RULE}"""

    response = await client.chat.completions.create(
        model=settings.llm_model,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=512,
        response_format={
            "type": "json_schema",
            "json_schema": {
                "name": "bookmark_topic",
                "strict": True,
                "schema": {
                    "type": "object",
                    "properties": {"topic": TOPIC_SCHEMA},
                    "required": ["topic"],
                    "additionalProperties": False,
                },
            },
        },
        extra_body={"reasoning": {"effort": "low"}},
    )

    result = json.loads(response.choices[0].message.content or "{}")
    return _valid_topic(result.get("topic"))


async def generate_categories(title: str, description: str, content: str) -> list[str]:
    """Generate tags for a bookmark using LLM."""
    prompt = f"""Analyze this website and suggest 3-5 relevant tags or categories.

Title: {title}
Content excerpt: {content[:10000]}

Return all the tags as a comma-separated list only, nothing else."""

    response = await client.chat.completions.create(
        model=settings.llm_model,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=512,
        extra_body={"reasoning": {"effort": "low"}}
    )

    tags_text = response.choices[0].message.content or ""
    # print(f"RAW category response - {response}")
    tags = [tag.strip().lower().replace("_", " ") for tag in tags_text.split(",") if tag.strip()]
    return tags[:5]


async def summarize_content(content: str) -> str:
    """Generate a summary of bookmark content."""
    logger.info(f"RAW summary content - {content[:1000]}")

    prompt = f"""Summarize the content in 2-3 sentences:

{content[:10000]}"""

    response = await client.chat.completions.create(
        model=settings.llm_model,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=512,
        extra_body={"reasoning": {"effort": "low"}}
    )

    return response.choices[0].message.content or ""
