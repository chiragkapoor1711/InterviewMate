from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import MessageResponse
from app.schemas.rag import DocumentResponse, RagAskRequest, RagAskResponse
from app.services.rag_service import (
    ask_knowledge_assistant,
    delete_user_document,
    list_user_documents,
    upload_and_ingest_document,
)

router = APIRouter(prefix="/rag", tags=["RAG Knowledge Assistant"])


@router.post(
    "/documents/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and index a PDF or DOCX into your private RAG knowledge base",
)
async def upload_rag_document(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    role_tag: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentResponse:
    doc = await upload_and_ingest_document(
        db,
        user_id=current_user.id,
        file=file,
        title=title,
        role_tag=role_tag,
    )
    return DocumentResponse.model_validate(doc)


@router.get("/documents", response_model=list[DocumentResponse])
def get_rag_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentResponse]:
    rows = list_user_documents(db, current_user.id)
    return [DocumentResponse.model_validate(r) for r in rows]


@router.delete("/documents/{document_id}", response_model=MessageResponse)
def remove_rag_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_user_document(db, current_user.id, document_id)
    return MessageResponse(message="Document deleted from knowledge base.")


@router.post("/ask", response_model=RagAskResponse)
def query_rag_assistant(
    payload: RagAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RagAskResponse:
    return ask_knowledge_assistant(db, user_id=current_user.id, payload=payload)
