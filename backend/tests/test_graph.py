from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.core.deps import get_supabase_client
from app.main import app
from app.services.llm_ai import TOPICS

from .conftest import TEST_USER_ID


def row(id, **overrides):
    return {
        "id": id,
        "url": f"https://example.com/{id}",
        "title": id.upper(),
        "summary": None,
        "favicon_url": None,
        "topic": "Evaluation & benchmarking",
        "bookmark_categories": [],
        **overrides,
    }


def stub(mock_supabase, bookmarks, links):
    query = mock_supabase.table.return_value.select.return_value.eq.return_value
    query.order.return_value.execute.return_value = MagicMock(data=bookmarks)
    mock_supabase.rpc.return_value.execute.return_value = MagicMock(data=links)


def test_returns_topics_nodes_and_links(client, mock_supabase):
    link = {"source": "a", "target": "b", "similarity": 0.8}
    categories = [{"categories": {"name": "llm evaluation"}}]
    stub(mock_supabase, [row("a", bookmark_categories=categories), row("b")], [link])

    response = client.get("/api/v1/graph")

    assert response.status_code == 200
    body = response.json()
    assert body["topics"] == TOPICS
    assert body["links"] == [link]
    assert body["nodes"][0] == {
        "id": "a",
        "url": "https://example.com/a",
        "title": "A",
        "summary": None,
        "favicon_url": None,
        "topic": "Evaluation & benchmarking",
        "categories": ["llm evaluation"],
    }


def test_missing_or_retired_topic_becomes_other(client, mock_supabase):
    stub(mock_supabase, [row("a", topic=None), row("b", topic="Retired")], [])

    nodes = client.get("/api/v1/graph").json()["nodes"]

    assert [n["topic"] for n in nodes] == ["Other", "Other"]


def test_only_queries_the_signed_in_user(client, mock_supabase):
    stub(mock_supabase, [], [])

    assert client.get("/api/v1/graph").json()["nodes"] == []

    mock_supabase.table.return_value.select.return_value.eq.assert_called_once_with(
        "user_id", TEST_USER_ID
    )
    mock_supabase.rpc.assert_called_once_with("graph_links", {"p_user_id": TEST_USER_ID})


def test_drops_links_to_bookmarks_not_in_the_response(client, mock_supabase):
    """A bookmark saved between the two queries must not break the page."""
    stub(
        mock_supabase,
        [row("a")],
        [{"source": "a", "target": "saved-just-now", "similarity": 0.8}],
    )

    assert client.get("/api/v1/graph").json()["links"] == []


def test_requires_a_token():
    app.dependency_overrides[get_supabase_client] = lambda: MagicMock()
    try:
        assert TestClient(app).get("/api/v1/graph").status_code == 401
    finally:
        app.dependency_overrides.clear()
