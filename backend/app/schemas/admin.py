from datetime import datetime
from pydantic import BaseModel, Field, field_validator


class AdminOverviewResponse(BaseModel):
    total_users: int
    active_users: int
    total_questions: int
    active_questions: int
    total_interviews: int
    completed_interviews: int
    average_score: float | None
    interviews_by_status: dict[str, int]


class AdminUserItem(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminUserDetail(AdminUserItem):
    total_interviews: int
    completed_interviews: int
    average_score: float | None


class PaginatedUsersResponse(BaseModel):
    items: list[AdminUserItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class UserStatusUpdateRequest(BaseModel):
    is_active: bool


class UserRoleUpdateRequest(BaseModel):
    role: str = Field(..., pattern="^(user|admin)$")


class AdminInterviewItem(BaseModel):
    id: int
    user_id: int
    user_email: str
    user_name: str
    title: str
    effective_role: str
    interview_type: str
    difficulty: str
    status: str
    score: float | None
    created_at: datetime


class AdminContactItem(BaseModel):
    id: int
    name: str
    email: str
    topic: str
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CatalogItemResponse(BaseModel):
    id: int
    name: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class CatalogCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class CatalogUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    is_active: bool | None = None

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: str | None) -> str | None:
        return value.strip() if isinstance(value, str) else value


class AdminQuestionCreateRequest(BaseModel):
    question_text: str = Field(..., min_length=10, max_length=2000)
    role: str = Field(..., min_length=2, max_length=100)
    category: str = Field(..., min_length=2, max_length=50)
    difficulty: str = Field(..., pattern="^(Easy|Medium|Hard)$")
    experience_level: str = Field(..., min_length=2, max_length=40)
    expected_concepts: list[str] = Field(..., min_length=1)
    evaluation_keywords: list[str] = Field(..., min_length=1)
    sample_answer: str = Field(..., min_length=15, max_length=5000)
    is_active: bool = True


class AdminQuestionUpdateRequest(BaseModel):
    question_text: str | None = Field(default=None, min_length=10, max_length=2000)
    role: str | None = Field(default=None, min_length=2, max_length=100)
    category: str | None = Field(default=None, min_length=2, max_length=50)
    difficulty: str | None = Field(default=None, pattern="^(Easy|Medium|Hard)$")
    experience_level: str | None = Field(default=None, min_length=2, max_length=40)
    expected_concepts: list[str] | None = None
    evaluation_keywords: list[str] | None = None
    sample_answer: str | None = Field(default=None, min_length=15, max_length=5000)
    is_active: bool | None = None
