from uuid import UUID

from sqlalchemy.orm import Session

from app.models.complaint import Complaint
from app.schemas.complaint import ComplaintCreate
from datetime import datetime, timezone

from app.models.complaint_status_history import ComplaintStatusHistory
from app.schemas.complaint import ComplaintStatusUpdate

from app.models.user import User
from app.models.complaint_status_history import ComplaintStatusHistory
from app.models.notification import Notification
from sqlalchemy import func
from app.models.department import Department
from app.ml.predict import predict_resolution_time


def create_complaint(
    db: Session,
    complaint_data: ComplaintCreate,
    submitted_by: UUID
):
    # Look up the department so the ML model receives its readable name.
    department = (
        db.query(Department)
        .filter(Department.id == complaint_data.department_id)
        .first()
    )

    predicted_resolution_hours = None

    # A prediction is optional: complaint submission must still work if the
    # model is not trained yet or prediction fails for any reason.
    if department is not None:
        try:
            prediction = predict_resolution_time(
                title=complaint_data.title,
                description=complaint_data.description,
                department=department.name,
                priority=complaint_data.priority,
            )

            if prediction.get("available") is True:
                predicted_resolution_hours = prediction.get(
                    "predicted_resolution_time_hours"
                )
        except Exception:
            # Do not block complaint submission because of an ML error.
            predicted_resolution_hours = None

    # Create the complaint and store only a real, available prediction.
    new_complaint = Complaint(
        **complaint_data.model_dump(),
        submitted_by=submitted_by,
        predicted_resolution_hours=predicted_resolution_hours,
    )

    try:
        db.add(new_complaint)
        db.commit()
        db.refresh(new_complaint)
        return new_complaint

    except Exception:
        db.rollback()
        raise


# READ: Retrieve all complaints
def get_complaints(
    db: Session,
    skip: int = 0,
    limit: int = 100
):
    return (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


# READ: Retrieve one complaint using its ID
def get_complaint_by_id(
    db: Session,
    complaint_id: UUID
):
    return (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id)
        .first()
    )


# UPDATE: Change complaint status
def update_complaint_status(
    db: Session,
    complaint_id: UUID,
    status_data: ComplaintStatusUpdate,
    changed_by: UUID | None = None
):
    complaint = get_complaint_by_id(db, complaint_id)

    if complaint is None:
        return None

    old_status = complaint.status

    try:
        complaint.status = status_data.status
        complaint.updated_at = datetime.now(timezone.utc)

        history = ComplaintStatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status=status_data.status,
            changed_by=changed_by,
            remarks=status_data.remarks
        )

        db.add(history)
        db.commit()
        db.refresh(complaint)

        return complaint

    except Exception:
        db.rollback()
        raise


# DELETE: Remove a complaint
def delete_complaint(
    db: Session,
    complaint_id: UUID
):
    complaint = get_complaint_by_id(db, complaint_id)

    if complaint is None:
        return None

    try:
        db.delete(complaint)
        db.commit()

        return True

    except Exception:
        db.rollback()
        raise


def get_my_complaints(db: Session, user_id):
    return (
        db.query(Complaint)
        .filter(Complaint.submitted_by == user_id)
        .order_by(Complaint.created_at.desc())
        .all()
    )


def assign_complaint(db: Session, complaint_id, staff_id, admin_id):
    # Step 1: Find the complaint
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id)
        .first()
    )

    if not complaint:
        return None

    # Step 2: Find the staff member
    staff = (
        db.query(User)
        .filter(User.id == staff_id)
        .first()
    )

    if not staff or staff.role != "staff":
        raise ValueError("The selected user is not a valid staff member")

    old_status = complaint.status

    try:
        # Step 3: Assign the complaint to staff
        complaint.assigned_to = staff.id
        complaint.status = "assigned"

        # Step 4: Create status history
        history = ComplaintStatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status="assigned",
            changed_by=admin_id,
            remarks=f"Complaint assigned to {staff.full_name}"
        )

        db.add(history)

        # Step 5: Create notification for staff
        notification = Notification(
            user_id=staff.id,
            complaint_id=complaint.id,
            title="New Complaint Assigned",
            message=f'A complaint titled "{complaint.title}" has been assigned to you.'
        )

        db.add(notification)

        # Step 6: Save everything to the database
        db.commit()
        db.refresh(complaint)

        return complaint

    except Exception:
        db.rollback()
        raise


def update_assigned_complaint_status(
    db: Session,
    complaint_id,
    new_status: str,
    staff_id,
    remarks: str | None = None
):
    # Step 1: Find the complaint
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id)
        .first()
    )

    if not complaint:
        return None

    # Step 2: Verify that this staff member is assigned
    if complaint.assigned_to != staff_id:
        raise ValueError("You are not assigned to this complaint")

    old_status = complaint.status

    # Step 3: Validate the status transition
    if old_status == "assigned" and new_status == "in_progress":
        pass
    elif old_status == "in_progress" and new_status == "resolved":
        pass
    else:
        raise ValueError(
            f"Cannot change status from {old_status} to {new_status}"
        )

    try:
        # Step 4: Update complaint status
        complaint.status = new_status
        complaint.updated_at = datetime.now(timezone.utc)

        # Step 5: Create status history
        history = ComplaintStatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status=new_status,
            changed_by=staff_id,
            remarks=remarks
        )

        db.add(history)

        # Step 6: Create notification for the student
        notification = Notification(
            user_id=complaint.submitted_by,
            complaint_id=complaint.id,
            title="Complaint Status Updated",
            message=(
                f'Your complaint "{complaint.title}" '
                f'has been updated to {new_status.replace("_", " ")}.'
            )
        )

        db.add(notification)

        # Step 7: Save everything together
        db.commit()
        db.refresh(complaint)

        return complaint

    except Exception:
        db.rollback()
        raise


def get_complaint_history(db: Session, complaint_id, user_id):
    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.id == complaint_id,
            Complaint.submitted_by == user_id
        )
        .first()
    )

    if not complaint:
        return None

    history = (
        db.query(ComplaintStatusHistory)
        .filter(
            ComplaintStatusHistory.complaint_id == complaint_id
        )
        .order_by(ComplaintStatusHistory.created_at.asc())
        .all()
    )

    return history


def get_assigned_complaints(db: Session, staff_id):
    return (
        db.query(Complaint)
        .filter(Complaint.assigned_to == staff_id)
        .order_by(Complaint.created_at.desc())
        .all()
    )


def get_all_complaints(db: Session):
    return (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .all()
    )


def get_user_notifications(db: Session, user_id):
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .all()
    )


def mark_notification_as_read(db: Session, notification_id, user_id):
    notification = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        )
        .first()
    )

    if not notification:
        return None

    try:
        notification.is_read = True

        db.commit()
        db.refresh(notification)

        return notification

    except Exception:
        db.rollback()
        raise


def get_unread_notification_count(db: Session, user_id):
    return (
        db.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        )
        .count()
    )


def mark_all_notifications_as_read(db: Session, user_id):
    try:
        updated_count = (
            db.query(Notification)
            .filter(
                Notification.user_id == user_id,
                Notification.is_read == False
            )
            .update(
                {"is_read": True},
                synchronize_session=False
            )
        )

        db.commit()

        return updated_count

    except Exception:
        db.rollback()
        raise


def get_student_dashboard_stats(db: Session, user_id):
    complaints = (
        db.query(Complaint)
        .filter(Complaint.submitted_by == user_id)
        .all()
    )

    total = len(complaints)

    pending = sum(
        1 for complaint in complaints
        if complaint.status in ["submitted", "assigned"]
    )

    in_progress = sum(
        1 for complaint in complaints
        if complaint.status == "in_progress"
    )

    resolved = sum(
        1 for complaint in complaints
        if complaint.status == "resolved"
    )

    return {
        "total_complaints": total,
        "pending_complaints": pending,
        "in_progress_complaints": in_progress,
        "resolved_complaints": resolved
    }


def get_recent_student_complaints(
    db: Session,
    user_id,
    limit: int = 5
):
    return (
        db.query(Complaint)
        .filter(Complaint.submitted_by == user_id)
        .order_by(Complaint.created_at.desc())
        .limit(limit)
        .all()
    )


def get_admin_dashboard_stats(db: Session):
    total = db.query(Complaint).count()

    pending = (
        db.query(Complaint)
        .filter(Complaint.status.in_(["submitted", "assigned"]))
        .count()
    )

    in_progress = (
        db.query(Complaint)
        .filter(Complaint.status == "in_progress")
        .count()
    )

    resolved = (
        db.query(Complaint)
        .filter(Complaint.status == "resolved")
        .count()
    )

    total_students = (
        db.query(User)
        .filter(User.role == "student")
        .count()
    )

    total_staff = (
        db.query(User)
        .filter(User.role == "staff")
        .count()
    )

    return {
        "total_complaints": total,
        "pending_complaints": pending,
        "in_progress_complaints": in_progress,
        "resolved_complaints": resolved,
        "total_students": total_students,
        "total_staff": total_staff
    }


def get_department_complaint_stats(db: Session):
    results = (
        db.query(
            Department.name,
            func.count(Complaint.id).label("complaint_count")
        )
        .outerjoin(
            Complaint,
            Department.id == Complaint.department_id
        )
        .group_by(Department.id, Department.name)
        .order_by(func.count(Complaint.id).desc())
        .all()
    )

    return [
        {
            "department": department_name,
            "complaint_count": complaint_count
        }
        for department_name, complaint_count in results
    ]


def filter_complaints(
    db: Session,
    status_filter: str | None = None,
    priority_filter: str | None = None,
    department_id=None
):
    query = db.query(Complaint)

    if status_filter:
        query = query.filter(Complaint.status == status_filter)

    if priority_filter:
        query = query.filter(Complaint.priority == priority_filter)

    if department_id:
        query = query.filter(Complaint.department_id == department_id)

    return query.order_by(Complaint.created_at.desc()).all()


def get_paginated_complaints(
    db: Session,
    page: int = 1,
    page_size: int = 10,
    sort_order: str = "newest"
):
    query = db.query(Complaint)

    if sort_order == "newest":
        query = query.order_by(Complaint.created_at.desc())
    else:
        query = query.order_by(Complaint.created_at.asc())

    total_complaints = query.count()

    complaints = (
        query
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return {
        "total_complaints": total_complaints,
        "page": page,
        "page_size": page_size,
        "complaints": complaints
    }


def attach_complaint_image(db, complaint_id, user_id, file):
    from app.services.storage_service import (
        upload_complaint_image,
        delete_complaint_image
    )

    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.id == complaint_id,
            Complaint.submitted_by == user_id
        )
        .first()
    )

    if not complaint:
        return None

    # Upload the new image first.
    new_image_path = upload_complaint_image(file)

    # Remember the previous image path.
    old_image_path = complaint.image_url

    try:
        complaint.image_url = new_image_path
        complaint.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(complaint)

    except Exception:
        db.rollback()

        # Remove the new upload if the database update fails.
        try:
            delete_complaint_image(new_image_path)
        except RuntimeError:
            pass

        raise

    # Delete the previous image only after the database update succeeds.
    if old_image_path:
        try:
            delete_complaint_image(old_image_path)
        except RuntimeError:
            # Keep the database update even if old-file cleanup fails.
            pass

    return complaint


def get_complaint_image_path(db, complaint_id, current_user):
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id)
        .first()
    )

    if not complaint:
        return None

    # The student who submitted the complaint can view its image.
    is_owner = complaint.submitted_by == current_user.id

    # Only the staff member assigned to it can view its image.
    is_assigned_staff = (
        current_user.role == "staff"
        and complaint.assigned_to == current_user.id
    )

    # Admins can view images of all complaints.
    is_admin = current_user.role == "admin"

    if not (is_owner or is_assigned_staff or is_admin):
        raise PermissionError("You are not allowed to view this image")

    if not complaint.image_url:
        raise ValueError("No image is attached to this complaint")

    return complaint.image_url


def remove_complaint_image(db, complaint_id, user_id):
    from app.services.storage_service import delete_complaint_image

    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.id == complaint_id,
            Complaint.submitted_by == user_id
        )
        .first()
    )

    if not complaint:
        return None

    if not complaint.image_url:
        raise ValueError("This complaint has no attached image")

    old_image_path = complaint.image_url

    # Remove the image path from the database first.
    try:
        complaint.image_url = None
        complaint.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(complaint)

    except Exception:
        db.rollback()
        raise

    # Then remove the file from Supabase Storage.
    try:
        delete_complaint_image(old_image_path)
    except RuntimeError:
        # The database no longer references this image.
        # Storage cleanup can be retried separately if needed.
        raise RuntimeError(
            "Image was detached from the complaint, but storage cleanup failed"
        )

    return complaint


# ADMIN ANALYTICS: Retrieve complaint counts by priority
def get_priority_complaint_stats(db: Session):
    results = (
        db.query(
            Complaint.priority,
            func.count(Complaint.id).label("complaint_count")
        )
        .group_by(Complaint.priority)
        .all()
    )

    # Store the database results for quick lookup.
    counts = {
        priority: complaint_count
        for priority, complaint_count in results
    }

    # Always return all supported priorities, even if their count is zero.
    return [
        {
            "priority": priority,
            "complaint_count": counts.get(priority, 0)
        }
        for priority in ["low", "medium", "high"]
    ]