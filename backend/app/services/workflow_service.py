from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.application import Application, ApplicationStatus
from app.models.workflow_event import WorkflowEvent
from app.models.user import User
from app.services.audit_service import record_audit_event


TRANSITIONS = {
    ApplicationStatus.RECEIVED: {
        ApplicationStatus.INITIAL_REVIEW: "scrutiny_officer",
    },
    ApplicationStatus.INITIAL_REVIEW: {
        ApplicationStatus.DOCUMENT_REVIEW: "scrutiny_officer",
        ApplicationStatus.RETURNED: "scrutiny_officer",
    },
    ApplicationStatus.DOCUMENT_REVIEW: {
        ApplicationStatus.FINAL_REVIEW: "reviewing_officer",
        ApplicationStatus.RETURNED: "reviewing_officer",
    },
    ApplicationStatus.FINAL_REVIEW: {
        ApplicationStatus.APPROVED: "decision_officer",
        ApplicationStatus.REJECTED: "decision_officer",
        ApplicationStatus.RETURNED: "decision_officer",
    },
}


def get_application_for_update(db: Session, application_id: int):
    application = (
        db.query(Application)
        .filter(Application.id == application_id)
        .with_for_update()
        .first()
    )

    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")

    return application


def transition_application(
    db: Session,
    application_id: int,
    target_status: ApplicationStatus,
    remarks: str,
    current_user: User,
):
    application = get_application_for_update(db, application_id)

    current_status = application.status
    allowed_transitions = TRANSITIONS.get(current_status, {})
    required_role = allowed_transitions.get(target_status)

    if required_role is None:
        raise HTTPException(
            status_code=400,
            detail=f"Transition from {current_status.value} to "
                   f"{target_status.value} is not allowed",
        )

    user_roles = {role.name for role in current_user.roles}

    if required_role not in user_roles:
        raise HTTPException(
            status_code=403,
            detail=f"Requires the {required_role} role",
        )

    if target_status == ApplicationStatus.RETURNED:
        application.return_to_stage = current_status

    application.status = target_status

    event = WorkflowEvent(
        application_id=application.id,
        from_status=current_status,
        to_status=target_status,
        event_type="STATUS_CHANGE",
        remarks=remarks,
        performed_by=current_user.id,
    )

    db.add(event)

    record_audit_event(
        db=db,
        user_id=current_user.id,
        application_id=application.id,
        action="WORKFLOW_TRANSITION",
        description=(
            f"Application moved from {current_status.value} "
            f"to {target_status.value}. Remarks: {remarks}"
        ),
    )

    try:
        db.commit()
        db.refresh(application)
        db.refresh(event)
    except Exception:
        db.rollback()
        raise

    return application, event


def resubmit_application(
    db: Session,
    application_id: int,
    remarks: str,
    current_user: User,
):
    application = get_application_for_update(db, application_id)

    if application.status != ApplicationStatus.RETURNED:
        raise HTTPException(
            status_code=400,
            detail="Only returned applications can be resubmitted",
        )

    if application.return_to_stage is None:
        raise HTTPException(
            status_code=400,
            detail="No previous workflow stage is recorded",
        )

    user_roles = {role.name for role in current_user.roles}

    if not user_roles.intersection({"scrutiny_officer", "administrator"}):
        raise HTTPException(
            status_code=403,
            detail="Only a Scrutiny Officer or Administrator can "
                   "simulate applicant resubmission",
        )

    previous_status = application.status
    resume_status = application.return_to_stage

    application.status = resume_status
    application.return_to_stage = None

    event = WorkflowEvent(
        application_id=application.id,
        from_status=previous_status,
        to_status=resume_status,
        event_type="SIMULATED_RESUBMISSION",
        remarks=remarks,
        performed_by=current_user.id,
    )

    db.add(event)

    record_audit_event(
        db=db,
        user_id=current_user.id,
        application_id=application.id,
        action="APPLICATION_RESUBMITTED",
        description=(
            f"Application resubmitted to {resume_status.value}. "
            f"Remarks: {remarks}"
        ),
    )

    try:
        db.commit()
        db.refresh(application)
        db.refresh(event)
    except Exception:
        db.rollback()
        raise

    return application, event