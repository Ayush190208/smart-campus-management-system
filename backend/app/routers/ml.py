
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.ml.predict import predict_resolution_time


router = APIRouter(
    prefix="/ml",
    tags=["Machine Learning"]
)


# Request structure for a new complaint
class ComplaintPredictionRequest(BaseModel):

    title: str = Field(
        min_length=3,
        max_length=200
    )

    description: str = Field(
        min_length=5,
        max_length=5000
    )

    department: str = Field(
        min_length=2,
        max_length=100
    )

    priority: str = Field(
        min_length=3,
        max_length=20
    )


# Predict expected complaint resolution time
@router.post("/predict-resolution-time")
def predict_complaint_resolution_time(
    request: ComplaintPredictionRequest
):

    result = predict_resolution_time(
        title=request.title,
        description=request.description,
        department=request.department,
        priority=request.priority
    )

    return result
