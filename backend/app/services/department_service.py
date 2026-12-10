
from sqlalchemy.orm import Session

from app.models.department import Department


def get_all_departments(db: Session):
    return (
        db.query(Department)
        .order_by(Department.name.asc())
        .all()
    )
