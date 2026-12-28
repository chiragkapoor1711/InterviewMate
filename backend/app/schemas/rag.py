from datetime import datetime
from pydantic import BaseModel, Field


class DocumentResponse(BaseModel):
    id: int
    title: str
    original_filename: str
    file_type: str
    role_tag: str | None
    status: str
    chunk_count: int
    error_message: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class RagAskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=2000)
    role_tag: str | None = Field(default=None, max_length=100)
    top_k: int = Field(default=4, ge=1, le=10)
    similarity_threshold: float = Field(default=0.1, ge=0.0, le=1.0)


class RagSourceItem(BaseModel):
    document_id: int
    document_title: str
    page_number: int | None
    chunk_index: int
    similarity: float
    snippet: str


class RagAskResponse(BaseModel):
    answer: str
    sufficient_context: bool
    provider: str
    sources: list[RagSourceItem]
