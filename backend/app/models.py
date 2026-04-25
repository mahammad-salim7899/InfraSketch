from typing import Any, Literal

from pydantic import BaseModel, Field


OutputFormat = Literal["docker", "kubernetes"]


class DiagramNode(BaseModel):
    id: str
    type: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)


class DiagramEdge(BaseModel):
    id: str | None = None
    source: str
    target: str


class GenerateRequest(BaseModel):
    nodes: list[DiagramNode] = Field(default_factory=list)
    edges: list[DiagramEdge] = Field(default_factory=list)
    format: OutputFormat = "docker"


class GenerateResponse(BaseModel):
    code: str
    format: OutputFormat
    generated_by: str = "local-generator"
    fallback_reason: str | None = None
