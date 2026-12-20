from sqlalchemy.orm import Session

from app.models.audit_event import AuditEvent


def record_audit_event(
    db: Session,
    user_id: int,
    action: str,
    description: str,
    application_id: int | None = None,
):
    event = AuditEvent(
        user_id=user_id,
        application_id=application_id,
        action=action,
        description=description,
    )

    db.add(event)
    return event