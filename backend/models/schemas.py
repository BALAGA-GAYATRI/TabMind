from pydantic import BaseModel


class SummarizeRequest(BaseModel):
    url: str
    title: str
    content: str


class SummarizeResponse(BaseModel):
    url: str
    title: str
    summary: str
    content_type: str | None = None


class ClassifyRequest(BaseModel):
    tabs: list[SummarizeResponse]


class ClassifyResponse(BaseModel):
    groups: dict[str, list[str]]  # content_type -> list of URLs


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    url: str
    content: str
    message: str
    history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    reply: str
