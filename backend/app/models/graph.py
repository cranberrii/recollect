from pydantic import BaseModel


class GraphNode(BaseModel):
    id: str
    url: str
    title: str | None = None
    summary: str | None = None
    favicon_url: str | None = None
    topic: str
    categories: list[str]


class GraphLink(BaseModel):
    source: str
    target: str
    similarity: float


class GraphResponse(BaseModel):
    topics: list[str]
    nodes: list[GraphNode]
    links: list[GraphLink]
