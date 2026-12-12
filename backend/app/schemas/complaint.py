
from pydantic import BaseModel, ConfigDict, Field
from uuid import UUID
from typing import Literal
from datetime import datetime


# Schema for receiving a new complaint
class ComplaintCreate(BaseModel):

    title: str = Field(min_length=3, max_length=200)

    description: str = Field(min_length=10)

    department_id: UUID

    priority: Literal["low", "medium", "high"] = "medium"

    is_anonymous: bool = False


# Schema for sending complaint data back to the frontend
class ComplaintResponse(BaseModel):

    id: UUID
    title: str
    description: str
    submitted_by: UUID
    department_id: UUID
    assigned_to: UUID | None
    priority: str
    status: str
    is_anonymous: bool
    image_url: str | None

    # ML-predicted resolution time in hours.
    # None means that no prediction was available.
    predicted_resolution_hours: float | None = None

    created_at: datetime
    updated_at: datetime
    is_overdue: bool

    model_config = ConfigDict(from_attributes=True)


# Schema for assigning a complaint to a staff member
class ComplaintAssign(BaseModel):

    assigned_to: UUID


# Schema for updating complaint status
class ComplaintStatusUpdate(BaseModel):
    status: Literal["in_progress", "resolved"]
    remarks: str | None = None


class ComplaintHistoryResponse(BaseModel):
    id: UUID
    complaint_id: UUID
    old_status: str | None
    new_status: str
    changed_by: UUID | None
    remarks: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedComplaintResponse(BaseModel):
    total_complaints: int
    page: int
    page_size: int
    complaints: list[ComplaintResponse]
