import io
import json
import re
from pathlib import Path
from uuid import uuid4

import numpy as np
from docx import Document as DocxDocument
from fastapi import UploadFile, status
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader
from sklearn.feature_extraction.text import HashingVectorizer
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.ai.ai_factory import get_ai_provider
from app.core.exceptions import AppException
from app.models.document import Document, DocumentChunk
from app.schemas.rag import RagAskRequest, RagAskResponse, RagSourceItem

MAX_DOC_BYTES = 10 * 1024 * 1024  # 10 MB
VECTOR_STORE_DIR = Path(__file__).resolve().parents[2] / "chroma_db"
VECTOR_INDEX_FILE = VECTOR_STORE_DIR / "local_vectors.npz"
VECTOR_META_FILE = VECTOR_STORE_DIR / "local_metadata.json"

_VECTORIZER = HashingVectorizer(
    n_features=512,
    alternate_sign=False,
    norm="l2",
    ngram_range=(1, 2),
)

_SPLITTER = RecursiveCharacterTextSplitter(
    chunk_size=700,
    chunk_overlap=120,
    separators=["\n\n", "\n", ". ", " ", ""],
)


def _clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _embed_texts(texts: list[str]) -> np.ndarray:
    """Generate L2-normalized local dense embeddings without requiring an external API key."""
    matrix = _VECTORIZER.transform(texts).toarray().astype(np.float32)
    return matrix


def _load_vector_store() -> tuple[np.ndarray, list[dict]]:
    VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)
    if VECTOR_INDEX_FILE.exists() and VECTOR_META_FILE.exists():
        data = np.load(VECTOR_INDEX_FILE)
        vectors = data["vectors"]
        meta = json.loads(VECTOR_META_FILE.read_text(encoding="utf-8"))
        return vectors, meta
    return np.zeros((0, 512), dtype=np.float32), []


def _save_vector_store(vectors: np.ndarray, meta: list[dict]) -> None:
    VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(VECTOR_INDEX_FILE, vectors=vectors)
    VECTOR_META_FILE.write_text(json.dumps(meta), encoding="utf-8")


def _extract_pages(content: bytes, ext: str) -> list[tuple[int | None, str]]:
    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(content))
        pages = []
        for idx, page in enumerate(reader.pages, start=1):
            txt = (page.extract_text() or "").strip()
            if txt:
                pages.append((idx, txt))
        return pages
    if ext == ".docx":
        doc = DocxDocument(io.BytesIO(content))
        full = "\n".join(p.text for p in doc.paragraphs if p.text.strip()).strip()
        return [(None, full)] if full else []
    return []


async def upload_and_ingest_document(
    db: Session,
    *,
    user_id: int,
    file: UploadFile,
    title: str | None,
    role_tag: str | None,
) -> Document:
    """Validate, extract, chunk, embed, and persist a user's private document."""
    filename = Path(file.filename or "document").name
    ext = Path(filename).suffix.lower()
    if ext not in {".pdf", ".docx"}:
        raise AppException(
            message="Only PDF (.pdf) and Word (.docx) documents are supported.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_file_type",
        )

    content = await file.read()
    if not content:
        raise AppException(
            message="Uploaded document is empty.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="empty_file",
        )
    if len(content) > MAX_DOC_BYTES:
        raise AppException(
            message="Document exceeds the 10 MB size limit.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="file_too_large",
        )

    doc_title = (title or Path(filename).stem).strip()
    doc_row = Document(
        user_id=user_id,
        title=doc_title[:200],
        original_filename=filename[:255],
        file_type=ext.lstrip("."),
        role_tag=role_tag.strip() if role_tag and role_tag.strip() else None,
        status="processing",
        chunk_count=0,
    )
    db.add(doc_row)
    db.flush()

    try:
        pages = _extract_pages(content, ext)
        if not pages:
            raise ValueError("No readable text found in document.")

        chunk_records: list[tuple[str, int, int | None, str, dict]] = []
        chunk_idx = 0
        for page_num, page_text in pages:
            cleaned = _clean_text(page_text)
            for piece in _SPLITTER.split_text(cleaned):
                if len(piece.strip()) < 20:
                    continue
                vec_id = f"u{user_id}_d{doc_row.id}_c{chunk_idx}_{uuid4().hex[:8]}"
                metadata = {
                    "vector_id": vec_id,
                    "user_id": user_id,
                    "document_id": doc_row.id,
                    "document_title": doc_row.title,
                    "role_tag": doc_row.role_tag,
                    "page_number": page_num,
                    "chunk_index": chunk_idx,
                }
                chunk_records.append((vec_id, chunk_idx, page_num, piece.strip(), metadata))
                chunk_idx += 1

        if not chunk_records:
            raise ValueError("Document produced no valid text chunks.")

        new_vectors = _embed_texts([rec[3] for rec in chunk_records])
        existing_vectors, existing_meta = _load_vector_store()

        if existing_vectors.shape[0] == 0:
            combined_vectors = new_vectors
        else:
            combined_vectors = np.vstack([existing_vectors, new_vectors])

        combined_meta = existing_meta + [rec[4] for rec in chunk_records]
        _save_vector_store(combined_vectors, combined_meta)

        for vec_id, c_idx, p_num, piece, metadata in chunk_records:
            db.add(
                DocumentChunk(
                    document_id=doc_row.id,
                    user_id=user_id,
                    vector_id=vec_id,
                    chunk_index=c_idx,
                    page_number=p_num,
                    content=piece,
                    chunk_metadata=metadata,
                )
            )

        doc_row.status = "ready"
        doc_row.chunk_count = len(chunk_records)
        db.commit()
        db.refresh(doc_row)
        return doc_row
    except Exception as exc:
        doc_row.status = "failed"
        doc_row.error_message = str(exc)
        db.commit()
        raise AppException(
            message=f"Document ingestion failed: {exc}",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="ingestion_failed",
        ) from exc


def list_user_documents(db: Session, user_id: int) -> list[Document]:
    return list(
        db.scalars(
            select(Document)
            .where(Document.user_id == user_id)
            .order_by(desc(Document.created_at))
        ).all()
    )


def delete_user_document(db: Session, user_id: int, document_id: int) -> None:
    doc = db.scalar(
        select(Document).where(Document.id == document_id, Document.user_id == user_id)
    )
    if doc is None:
        raise AppException(
            message="Document not found.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="document_not_found",
        )

    # Remove vectors belonging to this document from local vector store
    vectors, meta = _load_vector_store()
    if vectors.shape[0] > 0:
        keep_indices = [
            i for i, m in enumerate(meta) if m.get("document_id") != document_id
        ]
        if len(keep_indices) != len(meta):
            if keep_indices:
                _save_vector_store(
                    vectors[keep_indices],
                    [meta[i] for i in keep_indices],
                )
            else:
                _save_vector_store(np.zeros((0, 512), dtype=np.float32), [])

    db.delete(doc)
    db.commit()


def ask_knowledge_assistant(
    db: Session, *, user_id: int, payload: RagAskRequest
) -> RagAskResponse:
    """Retrieve user-isolated context chunks and synthesize a cited answer."""
    vectors, meta = _load_vector_store()
    if vectors.shape[0] == 0:
        return RagAskResponse(
            answer=(
                "Your knowledge base has no uploaded documents yet, or does not contain "
                "sufficient information to answer this question."
            ),
            sufficient_context=False,
            provider="retrieval",
            sources=[],
        )

    # Strict user_id isolation + optional case-insensitive role_tag filter
    req_role = (
        payload.role_tag.strip().lower()
        if payload.role_tag and payload.role_tag.strip()
        else None
    )
    candidate_indices = [
        i
        for i, m in enumerate(meta)
        if m.get("user_id") == user_id
        and (
            not req_role
            or (m.get("role_tag") or "").strip().lower() == req_role
        )
    ]

    if not candidate_indices:
        return RagAskResponse(
            answer=(
                "The knowledge base does not contain sufficient information for your account "
                "or selected role filter."
            ),
            sufficient_context=False,
            provider="retrieval",
            sources=[],
        )

    query_clean = _clean_text(payload.question)
    query_vec = _embed_texts([query_clean])[0]
    candidate_vecs = vectors[candidate_indices]
    similarities = candidate_vecs @ query_vec

    # Load candidate chunks from DB to compute hybrid keyword overlap alongside vector similarity
    candidate_vec_ids = [meta[idx]["vector_id"] for idx in candidate_indices]
    all_candidate_chunks = {
        c.vector_id: c
        for c in db.scalars(
            select(DocumentChunk).where(
                DocumentChunk.vector_id.in_(candidate_vec_ids),
                DocumentChunk.user_id == user_id,
            )
        ).all()
    }

    stop_words = {
        "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
        "in", "on", "at", "to", "for", "of", "with", "by", "from", "as",
        "what", "which", "who", "whom", "whose", "where", "when", "why", "how",
        "do", "does", "did", "can", "could", "will", "would", "should", "may",
        "this", "that", "these", "those", "it", "its", "i", "me", "my", "you",
        "your", "about", "explain", "describe", "tell", "give",
    }
    query_tokens = {
        tok
        for tok in re.findall(r"[a-z0-9]{2,}", query_clean.lower())
        if tok not in stop_words
    }
    is_summary_query = bool(
        re.search(
            r"\b(summarize|summary|overview|key points|topics|contents|what is in)\b",
            query_clean.lower(),
        )
    )

    scored_candidates: list[tuple[int, float]] = []
    for idx, cos_sim in zip(candidate_indices, similarities.tolist()):
        c_row = all_candidate_chunks.get(meta[idx]["vector_id"])
        if c_row is None:
            continue
        hybrid_score = float(cos_sim)
        if query_tokens:
            chunk_lower = c_row.content.lower()
            hits = sum(1 for tok in query_tokens if tok in chunk_lower)
            overlap_ratio = hits / len(query_tokens)
            hybrid_score = max(hybrid_score, overlap_ratio * 0.65)
        scored_candidates.append((idx, hybrid_score))

    ranked = sorted(scored_candidates, key=lambda x: x[1], reverse=True)

    top_matches = [
        (idx, sim)
        for idx, sim in ranked[: payload.top_k]
        if sim >= payload.similarity_threshold
    ]

    if not top_matches and is_summary_query and ranked:
        top_matches = ranked[: payload.top_k]

    if not top_matches:
        return RagAskResponse(
            answer=(
                "The uploaded documents do not contain sufficient relevant information "
                "to answer this question confidently."
            ),
            sufficient_context=False,
            provider="retrieval",
            sources=[],
        )

    chunk_rows = all_candidate_chunks

    sources: list[RagSourceItem] = []
    context_blocks: list[str] = []
    for source_num, (idx, sim) in enumerate(top_matches, start=1):
        m = meta[idx]
        c_row = chunk_rows.get(m["vector_id"])
        if c_row is None:
            continue
        sources.append(
            RagSourceItem(
                document_id=m["document_id"],
                document_title=m["document_title"],
                page_number=m.get("page_number"),
                chunk_index=m["chunk_index"],
                similarity=round(float(sim), 3),
                snippet=c_row.content[:280],
            )
        )
        page_label = f"p.{m['page_number']}" if m.get("page_number") else "doc"
        context_blocks.append(
            f"[Source {source_num}: {m['document_title']} ({page_label})]\n{c_row.content}"
        )

    if not sources:
        return RagAskResponse(
            answer="The knowledge base does not contain sufficient information to answer this question.",
            sufficient_context=False,
            provider="retrieval",
            sources=[],
        )

    provider = get_ai_provider()
    answer_text = ""
    provider_label = "extractive"

    if provider.is_llm and hasattr(provider, "_call_gemini"):
        prompt = (
            "You are a technical interview preparation assistant. Answer the user's question "
            "ONLY using the retrieved context sources below. Cite sources like [Source 1]. "
            "If the context is insufficient, state that clearly.\n\n"
            f"Question: {payload.question}\n\n"
            "Context:\n" + "\n\n".join(context_blocks)
        )
        try:
            answer_text = provider._call_gemini(prompt, json_mode=False, timeout=20.0)
            provider_label = provider.provider_name
        except Exception:
            answer_text = ""

    if not answer_text:
        # Provider-independent grounded extractive synthesis
        bullets = [
            f"[Source {i + 1} — {s.document_title}"
            + (f", p.{s.page_number}" if s.page_number else "")
            + f"]: {s.snippet}"
            for i, s in enumerate(sources)
        ]
        answer_text = (
            "Based on your uploaded knowledge base documents:\n\n"
            + "\n\n".join(bullets)
        )

    return RagAskResponse(
        answer=answer_text,
        sufficient_context=True,
        provider=provider_label,
        sources=sources,
    )
