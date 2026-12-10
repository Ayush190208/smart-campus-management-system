
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_user, require_roles
from uuid import UUID
from app.database import get_db

from typing import Literal
from fastapi import Query

from app.schemas.complaint import PaginatedComplaintResponse
from app.services.complaint_service import get_paginated_complaints

from fastapi import UploadFile, File
from app.services.complaint_service import attach_complaint_image
from app.services.complaint_service import get_complaint_image_path
from app.services.storage_service import generate_complaint_image_url
from app.services.complaint_service import remove_complaint_image

from app.services.complaint_service import filter_complaints
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintAssign,
    ComplaintStatusUpdate,
    ComplaintHistoryResponse
)
from app.services.complaint_service import (
    create_complaint,
    get_my_complaints,
    assign_complaint,
    update_assigned_complaint_status,
    get_complaint_history,
    get_assigned_complaints,
    get_all_complaints,
    get_student_dashboard_stats,
    get_recent_student_complaints,
    get_admin_dashboard_stats,
    get_department_complaint_stats,
    get_priority_complaint_stats
)

from app.models.user import User


router = APIRouter(
    prefix="/complaints",
    tags=["Complaints"]
)


@router.get("/test")
def test_complaints(db: Session = Depends(get_db)):
    return {
        "message": "Complaint router is connected to the database session!"
    }


@router.post(
    "/",
    response_model=ComplaintResponse,
    status_code=status.HTTP_201_CREATED
)
def submit_complaint(
    complaint_data: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        new_complaint = create_complaint(
            db=db,
            complaint_data=complaint_data,
            submitted_by=current_user.id
        )

        return new_complaint

    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to submit complaint"
        )


@router.get(
    "/my",
    response_model=list[ComplaintResponse]
)
def read_my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_my_complaints(
        db=db,
        user_id=current_user.id
    )


@router.put(
    "/{complaint_id}/assign",
    response_model=ComplaintResponse
)
def assign_complaint_to_staff(
    complaint_id: str,
    assignment_data: ComplaintAssign,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    try:
        updated_complaint = assign_complaint(
            db=db,
            complaint_id=complaint_id,
            staff_id=assignment_data.assigned_to,
            admin_id=current_user.id
        )

        if not updated_complaint:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Complaint not found"
            )

        return updated_complaint

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.put(
    "/{complaint_id}/status",
    response_model=ComplaintResponse
)
def update_complaint_status(
    complaint_id: UUID,
    status_data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("staff"))
):
    try:
        updated_complaint = update_assigned_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=status_data.status,
            staff_id=current_user.id,
            remarks=status_data.remarks
        )

        if not updated_complaint:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Complaint not found"
            )

        return updated_complaint

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get(
    "/{complaint_id}/history",
    response_model=list[ComplaintHistoryResponse]
)
def read_complaint_history(
    complaint_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    history = get_complaint_history(
        db=db,
        complaint_id=complaint_id,
        user_id=current_user.id
    )

    if history is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found"
        )

    return history


@router.get(
    "/assigned",
    response_model=list[ComplaintResponse]
)
def read_assigned_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("staff"))
):
    return get_assigned_complaints(
        db=db,
        staff_id=current_user.id
    )


@router.get(
    "/",
    response_model=list[ComplaintResponse]
)
def read_all_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_all_complaints(db=db)


@router.get("/student/dashboard")
def student_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    return get_student_dashboard_stats(
        db=db,
        user_id=current_user.id
    )


@router.get(
    "/student/recent",
    response_model=list[ComplaintResponse]
)
def read_recent_student_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    return get_recent_student_complaints(
        db=db,
        user_id=current_user.id
    )


@router.get("/admin/dashboard")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_admin_dashboard_stats(db=db)


@router.get("/admin/department-stats")
def admin_department_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_department_complaint_stats(db=db)


@router.get("/admin/priority-stats")
def admin_priority_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_priority_complaint_stats(db=db)


# NEW: Admin-only endpoint for overdue complaints
@router.get(
    "/admin/overdue",
    response_model=list[ComplaintResponse]
)
def admin_overdue_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    complaints = get_all_complaints(db=db)

    overdue_complaints = [
        complaint
        for complaint in complaints
        if complaint.is_overdue
    ]

    return overdue_complaints


@router.get("/admin/filter", response_model=list[ComplaintResponse])
def admin_filter_complaints(
    status_filter: Literal[
        "submitted", "assigned", "in_progress", "resolved"
    ] | None = Query(default=None, alias="status"),

    priority_filter: Literal[
        "low", "medium", "high"
    ] | None = Query(default=None, alias="priority"),

    department_id: UUID | None = None,

    db: Session = Depends(get_db),

    current_user: User = Depends(require_roles("admin"))
):
    return filter_complaints(
        db=db,
        status_filter=status_filter,
        priority_filter=priority_filter,
        department_id=department_id
    )


@router.get(
    "/admin/paginated",
    response_model=PaginatedComplaintResponse
)
def read_paginated_complaints(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_order: Literal["newest", "oldest"] = "newest",
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_paginated_complaints(
        db=db,
        page=page,
        page_size=page_size,
        sort_order=sort_order
    )


@router.post("/{complaint_id}/image", response_model=ComplaintResponse)
def upload_complaint_image_endpoint(
    complaint_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    try:
        updated_complaint = attach_complaint_image(
            db=db,
            complaint_id=complaint_id,
            user_id=current_user.id,
            file=file
        )

        if updated_complaint is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Complaint not found"
            )

        return updated_complaint

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Image upload failed"
        )


@router.get("/{complaint_id}/image-url")
def get_complaint_image_url(
    complaint_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        image_path = get_complaint_image_path(
            db=db,
            complaint_id=complaint_id,
            current_user=current_user
        )

        signed_url = generate_complaint_image_url(image_path)

        return {
            "signed_url": signed_url,
            "expires_in": 300
        }

    except PermissionError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view this image"
        )

    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No image is attached to this complaint"
        )

    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not generate image URL"
        )


@router.delete(
    "/{complaint_id}/image",
    response_model=ComplaintResponse
)
def delete_complaint_image_endpoint(
    complaint_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("student"))
):
    try:
        updated_complaint = remove_complaint_image(
            db=db,
            complaint_id=complaint_id,
            user_id=current_user.id
        )

        if updated_complaint is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Complaint not found"
            )

        return updated_complaint

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Image removal failed or storage cleanup is pending"
        )
