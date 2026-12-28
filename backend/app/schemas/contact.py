from datetime import datetime
from pydantic import BaseModel, Field, field_validator


class ContactInquiryCreate(BaseModel):
    """Validated payload for public contact form submissions."""

    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=255)
    topic: str = Field(..., min_length=2, max_length=100)
    message: str = Field(..., min_length=15, max_length=4000)

    @field_validator("name", "topic", "message", mode="before")
    @classmethod
    def strip_text(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address.")
        return cleaned


class ContactInquiryResponse(BaseModel):
    """Response returned after persisting a contact inquiry."""

    id: int
    name: str
    email: str
    topic: str
    created_at: datetime

    model_config = {"from_attributes": True}
