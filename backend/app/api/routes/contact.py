from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.contact import ContactInquiryCreate, ContactInquiryResponse
from app.services.contact_service import create_contact_inquiry

router = APIRouter(prefix="/contact", tags=["Contact"])


@router.post(
    "",
    response_model=ContactInquiryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a public contact inquiry",
)
def submit_contact_inquiry(
    payload: ContactInquiryCreate,
    db: Session = Depends(get_db),
) -> ContactInquiryResponse:
    """Validate and persist a contact inquiry from the public website."""
    inquiry = create_contact_inquiry(db, payload)
    return ContactInquiryResponse.model_validate(inquiry)
