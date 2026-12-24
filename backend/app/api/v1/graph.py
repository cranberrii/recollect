from fastapi import APIRouter

from app.core.deps import CurrentUserId, SupabaseClient
from app.models.graph import GraphLink, GraphNode, GraphResponse
from app.services.llm_ai import OTHER_TOPIC, TOPICS

router = APIRouter()


@router.get("", response_model=GraphResponse)
async def get_graph(user_id: CurrentUserId, supabase: SupabaseClient):
    """The user's bookmarks as nodes, joined to their most similar bookmarks."""
    # The service role key bypasses RLS: both queries must be scoped to user_id.
    bookmarks = (
        supabase.table("bookmarks")
        .select(
            "id,url,title,summary,favicon_url,topic,"
            "bookmark_categories(categories(name))"
        )
        .eq("user_id", user_id)
        .order("created_at")
        .execute()
        .data
    )
    links = supabase.rpc("graph_links", {"p_user_id": user_id}).execute().data

    nodes = [
        GraphNode(
            id=b["id"],
            url=b["url"],
            title=b["title"],
            summary=b["summary"],
            favicon_url=b["favicon_url"],
            topic=b["topic"] if b["topic"] in TOPICS else OTHER_TOPIC,
            categories=[c["categories"]["name"] for c in b["bookmark_categories"]],
        )
        for b in bookmarks
    ]
    # A bookmark can be added or deleted between the two queries.
    ids = {node.id for node in nodes}
    return GraphResponse(
        topics=TOPICS,
        nodes=nodes,
        links=[
            GraphLink(**link)
            for link in links
            if link["source"] in ids and link["target"] in ids
        ],
    )
