from sqlalchemy.orm import Session

from app.models.contact import ContactInquiry
from app.schemas.contact import ContactInquiryCreate


def create_contact_inquiry(
    db: Session, payload: ContactInquiryCreate
) -> ContactInquiry:
    """Persist a validated contact inquiry to the database."""
    inquiry = ContactInquiry(
        name=payload.name,
        email=payload.email,
        topic=payload.topic,
        message=payload.message,
    )
    db.add(inquiry)
    db.commit()
    db.refresh(inquiry)
    return inquiry
