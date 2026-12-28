from fastapi import APIRouter

from app.api.routes.admin import router as admin_router
from app.api.routes.analytics import router as analytics_router
from app.api.routes.applications import router as applications_router
from app.api.routes.auth import router as auth_router
from app.api.routes.coding import router as coding_router
from app.api.routes.contact import router as contact_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.health import router as health_router
from app.api.routes.interviews import router as interviews_router
from app.api.routes.questions import router as questions_router
from app.api.routes.rag import router as rag_router
from app.api.routes.resumes import router as resumes_router
from app.api.routes.roadmap import router as roadmap_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(contact_router)
api_router.include_router(dashboard_router)
api_router.include_router(interviews_router)
api_router.include_router(questions_router)
api_router.include_router(analytics_router)
api_router.include_router(admin_router)
api_router.include_router(resumes_router)
api_router.include_router(rag_router)
api_router.include_router(coding_router)
api_router.include_router(roadmap_router)
api_router.include_router(applications_router)
