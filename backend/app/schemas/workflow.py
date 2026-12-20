from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.application import ApplicationStatus


class WorkflowTransitionRequest(BaseModel):
    to_status: ApplicationStatus
    remarks: str = Field(min_length=3, max_length=2000)


class WorkflowResubmissionRequest(BaseModel):
    remarks: str = Field(min_length=3, max_length=2000)


class WorkflowEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    from_status: ApplicationStatus
    to_status: ApplicationStatus
    event_type: str
    remarks: str
    performed_by: int
    created_at: datetime