from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.application import ApplicationStatus, ApplicationType


class ApplicationCreateRequest(BaseModel):
    application_number: str = Field(min_length=3, max_length=30)
    applicant_name: str = Field(min_length=2, max_length=150)
    application_type: ApplicationType
    district: str = Field(min_length=2, max_length=100)
    taluka: str = Field(min_length=2, max_length=100)
    village: str = Field(min_length=2, max_length=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_number: str
    applicant_name: str
    application_type: ApplicationType
    district: str
    taluka: str
    village: str
    status: ApplicationStatus
    created_by: int
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: list[ApplicationResponse]
    total: int