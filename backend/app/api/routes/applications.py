from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import User
from app.models.application import Application, ApplicationStatus, ApplicationType
from app.schemas.application import (
    ApplicationCreateRequest,
    ApplicationListResponse,
    ApplicationResponse,
)
from app.services.audit_service import record_audit_event

router = APIRouter(prefix="/applications", tags=["Applications"])



@router.post(
    "",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    payload: ApplicationCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("scrutiny_officer", "administrator")
    ),
):
    application = Application(
        application_number=payload.application_number,
        applicant_name=payload.applicant_name,
        application_type=payload.application_type,
        district=payload.district,
        taluka=payload.taluka,
        village=payload.village,
        status=ApplicationStatus.RECEIVED,
        created_by=current_user.id,
    )

    try:
        db.add(application)
        db.flush()

        record_audit_event(
            db=db,
            user_id=current_user.id,
            application_id=application.id,
            action="APPLICATION_CREATED",
            description=(
                f"Application {application.application_number} created."
            ),
        )

        db.commit()
        db.refresh(application)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An application with this application number already exists",
        )

    return application


@router.get("", response_model=ApplicationListResponse)
def list_applications(
    status_filter: ApplicationStatus | None = Query(
        default=None, alias="status"
    ),
    application_type: ApplicationType | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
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
    query = db.query(Application)

    if status_filter is not None:
        query = query.filter(Application.status == status_filter)

    if application_type is not None:
        query = query.filter(
            Application.application_type == application_type
        )

    total = query.count()

    applications = (
        query.order_by(Application.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return {"items": applications, "total": total}


@router.get("/{application_id}", response_model=ApplicationResponse)
def get_application(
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
    application = (
        db.query(Application)
        .filter(Application.id == application_id)
        .first()
    )

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    return application