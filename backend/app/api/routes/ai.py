from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import User
from app.models.application import Application, ApplicationStatus
from app.models.document import ApplicationDocument
from app.models.workflow_event import WorkflowEvent
from app.models.ai_analysis import AIAnalysis
from app.models.ai_finding import AIFinding
from app.schemas.ai import (
    AIAnalysisRequest,
    AIAnalysisResponse,
    AnalysisStage,
)
from app.services.ai_service import analyze_application
from app.services.audit_service import record_audit_event
from app.core.config import settings


router = APIRouter(tags=["AI Analysis"])


STAGE_PERMISSIONS = {
    AnalysisStage.INITIAL_REVIEW: {
        "status": ApplicationStatus.INITIAL_REVIEW,
        "role": "scrutiny_officer",
    },
    AnalysisStage.DOCUMENT_REVIEW: {
        "status": ApplicationStatus.DOCUMENT_REVIEW,
        "role": "reviewing_officer",
    },
    AnalysisStage.FINAL_REVIEW: {
        "status": ApplicationStatus.FINAL_REVIEW,
        "role": "decision_officer",
    },
}


@router.post(
    "/applications/{application_id}/analyze",
    response_model=AIAnalysisResponse,
)
def analyze(
    application_id: int,
    payload: AIAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # 1. Retrieve the application
    application = (
        db.query(Application)
        .filter(Application.id == application_id)
        .first()
    )

    if application is None:
        raise HTTPException(404, detail="Application not found")

    # 2. Check that the requested stage matches the current status
    stage_rule = STAGE_PERMISSIONS[payload.stage]

    if application.status != stage_rule["status"]:
        raise HTTPException(
            400,
            detail="AI analysis stage does not match application status",
        )

    # 3. Check the user's role
    user_roles = {role.name for role in current_user.roles}

    if (
        stage_rule["role"] not in user_roles
        and "administrator" not in user_roles
    ):
        raise HTTPException(
            403,
            detail=f"Requires the {stage_rule['role']} role",
        )

    # 4. Collect application information
    application_data = {
        "application_number": application.application_number,
        "applicant_name": application.applicant_name,
        "application_type": application.application_type.value,
        "district": application.district,
        "taluka": application.taluka,
        "village": application.village,
        "status": application.status.value,
    }

    # 5. Collect document metadata (not actual file contents)
    documents = (
        db.query(ApplicationDocument)
        .filter(
            ApplicationDocument.application_id == application_id
        )
        .all()
    )

    document_data = [
        {
            "document_type": document.document_type,
            "original_filename": document.original_filename,
            "mime_type": document.mime_type,
            "file_size": document.file_size,
        }
        for document in documents
    ]

    # 6. Collect workflow history
    workflow_events = (
        db.query(WorkflowEvent)
        .filter(
            WorkflowEvent.application_id == application_id
        )
        .order_by(WorkflowEvent.created_at.asc())
        .all()
    )

    workflow_context = [
        {
            "from_status": event.from_status.value,
            "to_status": event.to_status.value,
            "remarks": event.remarks,
        }
        for event in workflow_events
    ]

    # 7. Include previous AI results as context
    previous_analyses = (
        db.query(AIAnalysis)
        .filter(AIAnalysis.application_id == application_id)
        .order_by(AIAnalysis.created_at.asc())
        .all()
    )

    previous_analysis_context = [
        {
            "stage": analysis.stage,
            "summary": analysis.summary,
            "findings": analysis.structured_result.get("findings", [])
            if analysis.structured_result else [],
        }
        for analysis in previous_analyses
    ]

    additional_context = (
        f"Workflow history: {workflow_context}\n"
        f"Previous AI analyses: {previous_analysis_context}\n"
        f"Additional officer context: {payload.additional_context}"
    )

    # 8. Request the AI analysis
    result = analyze_application(
        stage=payload.stage,
        application_data=application_data,
        document_data=document_data,
        additional_context=additional_context,
    )

    result_data = result.model_dump(mode="json")

    # 9. Save analysis, findings and audit event together
    analysis = AIAnalysis(
        application_id=application_id,
        stage=payload.stage.value,
        status="COMPLETED",
        provider="groq",
        model_name=settings.llm_model,
        summary=result.summary,
        structured_result=result_data,
        requested_by=current_user.id,
    )

    try:
        db.add(analysis)
        db.flush()

        saved_findings = []

        for finding in result.findings:
            db_finding = AIFinding(
                analysis_id=analysis.id,
                category=finding.category,
                severity=finding.severity.value,
                title=finding.title,
                description=finding.description,
                evidence={"text": finding.evidence},
            )

            db.add(db_finding)
            saved_findings.append(db_finding)

        record_audit_event(
            db=db,
            user_id=current_user.id,
            application_id=application_id,
            action="AI_ANALYSIS_COMPLETED",
            description=(
                f"AI analysis completed for {payload.stage.value}."
            ),
        )

        db.commit()
        db.refresh(analysis)

        for finding in saved_findings:
            db.refresh(finding)

    except Exception:
        db.rollback()
        raise

    return {
        **{
            column.name: getattr(analysis, column.name)
            for column in AIAnalysis.__table__.columns
        },
        "findings": saved_findings,
    }


@router.get(
    "/applications/{application_id}/ai-analyses",
    response_model=list[AIAnalysisResponse],
)
def get_ai_analyses(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    application = (
        db.query(Application.id)
        .filter(Application.id == application_id)
        .first()
    )

    if application is None:
        raise HTTPException(404, detail="Application not found")

    analyses = (
        db.query(AIAnalysis)
        .filter(AIAnalysis.application_id == application_id)
        .order_by(AIAnalysis.created_at.desc())
        .all()
    )

    response = []

    for analysis in analyses:
        findings = (
            db.query(AIFinding)
            .filter(AIFinding.analysis_id == analysis.id)
            .order_by(AIFinding.id.asc())
            .all()
        )

        response.append({
            "id": analysis.id,
            "application_id": analysis.application_id,
            "stage": analysis.stage,
            "status": analysis.status,
            "provider": analysis.provider,
            "model_name": analysis.model_name,
            "summary": analysis.summary,
            "structured_result": analysis.structured_result,
            "requested_by": analysis.requested_by,
            "created_at": analysis.created_at,
            "findings": findings,
        })

    return response