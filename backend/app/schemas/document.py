from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    document_type: str
    original_filename: str
    mime_type: str
    file_size: int
    uploaded_by: int
    description: str | None
    created_at: datetime