
from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime


class DepartmentResponse(BaseModel):
    id: UUID
    name: str
    description: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
