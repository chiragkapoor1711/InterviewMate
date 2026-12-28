from datetime import datetime
from pydantic import BaseModel


class QuestionSummary(BaseModel):
    """Summary representation of a question for paginated listings."""

    id: int
    question_text: str
    role: str
    category: str
    difficulty: str
    experience_level: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class QuestionDetail(QuestionSummary):
    """Full question detail including rubric concepts and sample answer."""

    expected_concepts: list[str]
    evaluation_keywords: list[str]
    sample_answer: str
    updated_at: datetime


class PaginatedQuestionsResponse(BaseModel):
    """Paginated question bank response."""

    items: list[QuestionSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class FacetCount(BaseModel):
    """Role or category facet with active question count."""

    name: str
    question_count: int


class FacetListResponse(BaseModel):
    """List of roles or categories."""

    items: list[FacetCount]
