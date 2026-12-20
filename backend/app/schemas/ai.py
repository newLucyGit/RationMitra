from enum import Enum

from pydantic import BaseModel, Field
from datetime import datetime
from pydantic import BaseModel, ConfigDict



class AnalysisStage(str, Enum):
    INITIAL_REVIEW = "INITIAL_REVIEW"
    DOCUMENT_REVIEW = "DOCUMENT_REVIEW"
    FINAL_REVIEW = "FINAL_REVIEW"


class FindingSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class AIFindingResult(BaseModel):
    category: str
    severity: FindingSeverity
    title: str
    description: str
    evidence: str


class AIAnalysisResult(BaseModel):
    summary: str
    missing_information: list[str]
    findings: list[AIFindingResult]
    recommended_actions: list[str]
    human_review_required: bool


class AIAnalysisRequest(BaseModel):
    stage: AnalysisStage
    additional_context: str = Field(default="", max_length=3000)


class AIFindingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    analysis_id: int
    category: str
    severity: str
    title: str
    description: str
    evidence: dict | None
    created_at: datetime


class AIAnalysisResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    stage: str
    status: str
    provider: str
    model_name: str
    summary: str | None
    structured_result: dict | None
    requested_by: int
    created_at: datetime
    findings: list[AIFindingResponse] = Field(default_factory=list)