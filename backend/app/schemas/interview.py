from datetime import datetime
from pydantic import BaseModel, Field, field_validator, model_validator

JOB_ROLES = [
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Python Developer",
    "Java Developer",
    "React Developer",
    "Data Analyst",
    "Software Engineer",
    "UI/UX Designer",
    "Custom Role",
]

EXPERIENCE_LEVELS = [
    "Fresher",
    "0-1 years",
    "1-3 years",
    "3-5 years",
    "5+ years",
]

INTERVIEW_TYPES = [
    "Technical",
    "HR",
    "Behavioral",
    "Coding",
    "Mixed",
]

DIFFICULTIES = ["Easy", "Medium", "Hard"]
QUESTION_COUNTS = [5, 10, 15]
ANSWER_MODES = ["Text", "Voice", "Both"]
DURATIONS = [10, 20, 30]


class InterviewOptionsResponse(BaseModel):
    job_roles: list[str]
    experience_levels: list[str]
    interview_types: list[str]
    difficulties: list[str]
    question_counts: list[int]
    answer_modes: list[str]
    durations: list[int]


class InterviewConfigPayload(BaseModel):
    """Validated interview configuration settings."""

    job_role: str
    custom_role: str | None = Field(default=None, max_length=120)
    experience_level: str
    interview_type: str
    difficulty: str
    question_count: int
    answer_mode: str
    duration_minutes: int

    @field_validator("custom_role", mode="before")
    @classmethod
    def strip_custom_role(cls, value: str | None) -> str | None:
        if isinstance(value, str):
            cleaned = value.strip()
            return cleaned or None
        return value

    @field_validator("job_role")
    @classmethod
    def validate_job_role(cls, value: str) -> str:
        if value not in JOB_ROLES:
            raise ValueError("Unsupported job role selected.")
        return value

    @field_validator("experience_level")
    @classmethod
    def validate_experience(cls, value: str) -> str:
        if value not in EXPERIENCE_LEVELS:
            raise ValueError("Unsupported experience level selected.")
        return value

    @field_validator("interview_type")
    @classmethod
    def validate_type(cls, value: str) -> str:
        if value not in INTERVIEW_TYPES:
            raise ValueError("Unsupported interview type selected.")
        return value

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, value: str) -> str:
        if value not in DIFFICULTIES:
            raise ValueError("Unsupported difficulty selected.")
        return value

    @field_validator("question_count")
    @classmethod
    def validate_question_count(cls, value: int) -> int:
        if value not in QUESTION_COUNTS:
            raise ValueError("Question count must be 5, 10, or 15.")
        return value

    @field_validator("answer_mode")
    @classmethod
    def validate_answer_mode(cls, value: str) -> str:
        if value not in ANSWER_MODES:
            raise ValueError("Unsupported answer mode selected.")
        return value

    @field_validator("duration_minutes")
    @classmethod
    def validate_duration(cls, value: int) -> int:
        if value not in DURATIONS:
            raise ValueError("Duration must be 10, 20, or 30 minutes.")
        return value

    @model_validator(mode="after")
    def validate_custom_role_requirement(self) -> "InterviewConfigPayload":
        if self.job_role == "Custom Role":
            if not self.custom_role or len(self.custom_role) < 2:
                raise ValueError(
                    "Please specify a custom job role (at least 2 characters)."
                )
        else:
            self.custom_role = None
        return self


class ConfigureInterviewRequest(InterviewConfigPayload):
    save_as_default: bool = False
    language: str = Field(default="en", pattern="^(en|hi)$")


class InterviewResponse(BaseModel):
    id: int
    title: str
    job_role: str
    custom_role: str | None
    effective_role: str
    experience_level: str
    interview_type: str
    difficulty: str
    question_count: int
    answer_mode: str
    language: str = "en"
    duration_minutes: int
    status: str
    answered_count: int = 0
    score: float | None
    created_at: datetime
    completed_at: datetime | None


class SessionQuestionItem(BaseModel):
    id: int
    order_index: int
    question_id: int
    question_text: str
    role: str
    category: str
    difficulty: str
    answer_text: str | None
    is_submitted: bool
    submitted_at: datetime | None
    follow_up_question: str | None = None
    follow_up_answer: str | None = None
    follow_up_submitted: bool = False


class InterviewSessionDetail(InterviewResponse):
    started_at: datetime | None
    expires_at: datetime | None
    elapsed_seconds: int | None
    current_question_index: int
    current_difficulty: str | None = None
    server_now: datetime
    questions: list[SessionQuestionItem]


class SubmitAnswerRequest(BaseModel):
    order_index: int = Field(..., ge=1)
    answer_text: str = Field(..., min_length=1, max_length=10000)

    @field_validator("answer_text", mode="before")
    @classmethod
    def strip_answer(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value


class SubmitFollowUpRequest(BaseModel):
    order_index: int = Field(..., ge=1)
    follow_up_answer: str = Field(..., min_length=1, max_length=10000)

    @field_validator("follow_up_answer", mode="before")
    @classmethod
    def strip_follow_up(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value


class CompleteInterviewRequest(BaseModel):
    abandoned: bool = False


class CategoryScoreItem(BaseModel):
    category: str
    average_score: float
    question_count: int


class QuestionEvaluationItem(BaseModel):
    order_index: int
    question_id: int
    question_text: str
    category: str
    difficulty: str
    answer_text: str | None
    is_submitted: bool
    follow_up_question: str | None = None
    follow_up_answer: str | None = None
    score: float
    keyword_score: float
    completeness_score: float
    accuracy_score: float
    clarity_score: float
    matched_concepts: list[str]
    missing_concepts: list[str]
    feedback: str
    improvement_suggestions: list[str]


class InterviewReportResponse(BaseModel):
    interview_id: int
    title: str
    effective_role: str
    experience_level: str
    interview_type: str
    difficulty: str
    status: str
    overall_score: float
    total_duration_seconds: int
    question_count: int
    answered_count: int
    provider_name: str
    evaluation_method: str
    is_llm_evaluation: bool
    disclaimer: str
    category_scores: list[CategoryScoreItem]
    strengths: list[str]
    weaknesses: list[str]
    improvement_tips: list[str]
    questions: list[QuestionEvaluationItem]
    completed_at: datetime | None


class PaginatedInterviewsResponse(BaseModel):
    items: list[InterviewResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PreferenceResponse(BaseModel):
    job_role: str
    custom_role: str | None
    experience_level: str
    interview_type: str
    difficulty: str
    question_count: int
    answer_mode: str
    duration_minutes: int
    has_saved_preferences: bool


class PracticeActivityPoint(BaseModel):
    date: str
    label: str
    count: int


class PerformanceTrendPoint(BaseModel):
    label: str
    score: float
    interview_type: str


class RecommendedArea(BaseModel):
    area: str
    reason: str
    suggested_type: str
    suggested_difficulty: str


class DashboardOverviewResponse(BaseModel):
    total_interviews: int
    completed_interviews: int
    average_score: float | None
    practice_activity: list[PracticeActivityPoint]
    recent_interviews: list[InterviewResponse]
    performance_trends: list[PerformanceTrendPoint]
    recommended_areas: list[RecommendedArea]
