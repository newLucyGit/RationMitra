from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.database import engine
from app.api.routes.auth import router as auth_router
from app.api.routes.users import router as users_router

from app.api.routes.applications import router as applications_router
from app.api.routes.workflow import router as workflow_router
from app.api.routes.documents import router as documents_router

from app.api.routes.audit import router as audit_router
from app.api.routes.ai import router as ai_router
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Ration Mitra API",
    description="AI-assisted ration card application review system",
    version="0.1.0"
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(applications_router)
app.include_router(workflow_router)
app.include_router(documents_router)
app.include_router(audit_router)
app.include_router(ai_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.107:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "message": "Welcome to Ration Mitra API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/health/database")
def database_health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database connection unavailable"
        )