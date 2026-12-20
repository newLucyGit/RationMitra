from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import User
from app.models.workflow_event import WorkflowEvent
from app.schemas.workflow import (
    WorkflowTransitionRequest,
    WorkflowResubmissionRequest,
    WorkflowEventResponse,
)
from app.services.workflow_service import (
    transition_application,
    resubmit_application,
)

router = APIRouter(tags=["Workflow"])


@router.post(
    "/applications/{application_id}/transition",
    response_model=WorkflowEventResponse,
)
def transition(
    application_id: int,
    payload: WorkflowTransitionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _, event = transition_application(
        db=db,
        application_id=application_id,
        target_status=payload.to_status,
        remarks=payload.remarks,
        current_user=current_user,
    )
    return event


@router.post(
    "/applications/{application_id}/resubmit",
    response_model=WorkflowEventResponse,
)
def resubmit(
    application_id: int,
    payload: WorkflowResubmissionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _, event = resubmit_application(
        db=db,
        application_id=application_id,
        remarks=payload.remarks,
        current_user=current_user,
    )
    return event


@router.get(
    "/applications/{application_id}/workflow-history",
    response_model=list[WorkflowEventResponse],
)
def get_workflow_history(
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
    events = (
        db.query(WorkflowEvent)
        .filter(WorkflowEvent.application_id == application_id)
        .order_by(WorkflowEvent.created_at.asc(), WorkflowEvent.id.asc())
        .all()
    )

    # Return 404 if the application itself does not exist.
    from app.models.application import Application

    application_exists = (
        db.query(Application.id)
        .filter(Application.id == application_id)
        .first()
    )

    if application_exists is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Application not found")

    return events