from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import User
from app.models.application import Application
from app.models.document import ApplicationDocument
from app.schemas.document import DocumentResponse
from app.services.audit_service import record_audit_event


router = APIRouter(tags=["Documents"])

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads"
MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_TYPES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
}


def validate_file(filename: str, content_type: str, content: bytes):
    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_TYPES:
        raise HTTPException(400, detail="Unsupported file extension")

    if content_type != ALLOWED_TYPES[extension]:
        raise HTTPException(400, detail="File content type does not match extension")

    signatures = {
        ".pdf": content.startswith(b"%PDF-"),
        ".jpg": content.startswith(b"\xff\xd8\xff"),
        ".jpeg": content.startswith(b"\xff\xd8\xff"),
        ".png": content.startswith(b"\x89PNG\r\n\x1a\n"),
    }

    if not signatures[extension]:
        raise HTTPException(400, detail="Invalid file content")


@router.post(
    "/applications/{application_id}/documents",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    application_id: int,
    document_type: str = Form(..., min_length=2, max_length=100),
    description: str | None = Form(default=None),
    file: UploadFile = File(...),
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
    application = db.query(Application).filter(
        Application.id == application_id
    ).first()

    if application is None:
        raise HTTPException(404, detail="Application not found")

    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(400, detail="Empty file")

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(413, detail="Maximum file size is 10 MB")

    original_filename = Path(file.filename or "document").name
    content_type = file.content_type or ""
    validate_file(original_filename, content_type, content)

    extension = Path(original_filename).suffix.lower()
    stored_filename = f"{uuid4().hex}{extension}"

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    file_path = UPLOAD_DIR / stored_filename

    file_path.write_bytes(content)

    document = ApplicationDocument(
        application_id=application_id,
        document_type=document_type,
        original_filename=original_filename,
        storage_path=stored_filename,
        mime_type=content_type,
        file_size=len(content),
        uploaded_by=current_user.id,
        description=description,
    )

    try:
        db.add(document)
        db.flush()

        record_audit_event(
            db=db,
            user_id=current_user.id,
            application_id=application_id,
            action="DOCUMENT_UPLOADED",
            description=(
                f"Uploaded {original_filename} "
                f"as {document_type}."
            ),
        )
        
        db.commit()
        db.refresh(document)
    except Exception:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise

    return document


@router.get(
    "/applications/{application_id}/documents",
    response_model=list[DocumentResponse],
)
def list_documents(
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
        db.query(ApplicationDocument)
        .filter(ApplicationDocument.application_id == application_id)
        .order_by(ApplicationDocument.created_at.desc())
        .all()
    )


@router.get("/documents/{document_id}/download")
def download_document(
    document_id: int,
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
    document = db.query(ApplicationDocument).filter(
        ApplicationDocument.id == document_id
    ).first()

    if document is None:
        raise HTTPException(404, detail="Document not found")

    file_path = (UPLOAD_DIR / document.storage_path).resolve()

    if file_path.parent != UPLOAD_DIR.resolve() or not file_path.is_file():
        raise HTTPException(404, detail="Stored file not found")

    return FileResponse(
        path=file_path,
        media_type=document.mime_type,
        filename=document.original_filename,
    )