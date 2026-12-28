from datetime import datetime
from pydantic import BaseModel, Field


class CodingQuestionSummary(BaseModel):
    id: int
    title: str
    slug: str
    difficulty: str
    topic: str

    model_config = {"from_attributes": True}


class CodingQuestionDetail(CodingQuestionSummary):
    description: str
    examples: list[dict]
    constraints: list[str]
    starter_code: dict[str, str]


class ExecuteCodeRequest(BaseModel):
    language: str = Field(..., pattern="^(python|javascript|java)$")
    code: str = Field(..., min_length=5, max_length=20000)


class TestCaseResult(BaseModel):
    case_index: int
    passed: bool
    input_preview: str
    expected: str
    actual: str
    error: str | None = None


class CodingSubmissionResponse(BaseModel):
    id: int
    coding_question_id: int
    language: str
    passed_count: int
    total_count: int
    status: str
    results: list[TestCaseResult]
    complexity_note: str
    created_at: datetime
