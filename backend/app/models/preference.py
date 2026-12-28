from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class UserPreference(Base):
    """Saved default interview configuration preferences per user."""

    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    default_job_role: Mapped[str] = mapped_column(String(120), nullable=False)
    default_custom_role: Mapped[str | None] = mapped_column(String(120), nullable=True)
    default_experience_level: Mapped[str] = mapped_column(String(40), nullable=False)
    default_interview_type: Mapped[str] = mapped_column(String(40), nullable=False)
    default_difficulty: Mapped[str] = mapped_column(String(20), nullable=False)
    default_question_count: Mapped[int] = mapped_column(Integer, nullable=False)
    default_answer_mode: Mapped[str] = mapped_column(String(20), nullable=False)
    default_duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
