
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, func, text
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


class ComplaintStatusHistory(Base):
    __tablename__ = "complaint_status_history"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()")
    )

    complaint_id = Column(
        UUID(as_uuid=True),
        ForeignKey("complaints.id"),
        nullable=False
    )

    old_status = Column(String, nullable=True)
    new_status = Column(String, nullable=False)

    changed_by = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=True
    )

    remarks = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
