from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models import User
from app.models.application import Application
from app.models.audit_event import AuditEvent


router = APIRouter(tags=["Audit"])


class AuditEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int | None
    user_id: int
    action: str
    description: str
    ip_address: str | None
    created_at: datetime


@router.get(
    "/applications/{application_id}/audit-history",
    response_model=list[AuditEventResponse],
)
def get_audit_history(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(
            "scrutiny_officer",
            "reviewing_officer",
            "decision_officer",
            "administrator",
        )
    ),
):
    application = db.query(Application.id).filter(
        Application.id == application_id
    ).first()

    if application is None:
        raise HTTPException(404, detail="Application not found")

    return (
        db.query(AuditEvent)
        .filter(AuditEvent.application_id == application_id)
        .order_by(AuditEvent.created_at.asc(), AuditEvent.id.asc())
        .all()
    )