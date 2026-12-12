
import uuid

from datetime import datetime, timezone, timedelta

from sqlalchemy import (
    Column,
    String,
    Text,
    DateTime,
    Boolean,
    ForeignKey,
    Float,
    func
)
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    title = Column(String, nullable=False)

    description = Column(Text, nullable=False)

    submitted_by = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False
    )

    department_id = Column(
        UUID(as_uuid=True),
        ForeignKey("departments.id"),
        nullable=False
    )

    assigned_to = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=True
    )

    priority = Column(
        String,
        nullable=False,
        default="medium"
    )

    status = Column(
        String,
        nullable=False,
        default="submitted"
    )

    is_anonymous = Column(
        Boolean,
        nullable=False,
        default=False
    )

    image_url = Column(String, nullable=True)

    # Store the ML-predicted resolution time in hours.
    # NULL means that no prediction was available.
    predicted_resolution_hours = Column(
        Float,
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )

    # Calculate whether the complaint is overdue.
    @property
    def is_overdue(self):
        if self.status == "resolved":
            return False

        if self.created_at is None:
            return False

        created_time = self.created_at

        # Handle timestamps without timezone information safely.
        if created_time.tzinfo is None:
            created_time = created_time.replace(tzinfo=timezone.utc)

        current_time = datetime.now(timezone.utc)

        return (
            current_time - created_time
            > timedelta(days=7)
        )
