
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.department import DepartmentResponse
from app.services.department_service import get_all_departments


router = APIRouter(
    prefix="/departments",
    tags=["Departments"]
)


@router.get("/", response_model=list[DepartmentResponse])
def read_departments(db: Session = Depends(get_db)):
    return get_all_departments(db)
