from datetime import datetime
from enum import Enum

from sqlalchemy import (
    DateTime,
    Enum as SQLAlchemyEnum,
    ForeignKey,
    Integer,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ApplicationStatus(str, Enum):
    RECEIVED = "RECEIVED"
    INITIAL_REVIEW = "INITIAL_REVIEW"
    DOCUMENT_REVIEW = "DOCUMENT_REVIEW"
    FINAL_REVIEW = "FINAL_REVIEW"
    RETURNED = "RETURNED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class ApplicationType(str, Enum):
    NEW_RATION_CARD = "NEW_RATION_CARD"
    NAME_CORRECTION = "NAME_CORRECTION"
    ADD_MEMBER = "ADD_MEMBER"
    REMOVE_MEMBER = "REMOVE_MEMBER"
    ADDRESS_CHANGE = "ADDRESS_CHANGE"
    DUPLICATE_CARD = "DUPLICATE_CARD"


class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    application_number: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        nullable=False,
        index=True
    )

    applicant_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    application_type: Mapped[ApplicationType] = mapped_column(
        SQLAlchemyEnum(ApplicationType, native_enum=False),
        nullable=False
    )

    district: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    taluka: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    village: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    status: Mapped[ApplicationStatus] = mapped_column(
        SQLAlchemyEnum(ApplicationStatus, native_enum=False),
        default=ApplicationStatus.RECEIVED,
        nullable=False
    )

    return_to_stage: Mapped[ApplicationStatus | None] = mapped_column(
        SQLAlchemyEnum(ApplicationStatus, native_enum=False),
        nullable=True,
    )

    created_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )