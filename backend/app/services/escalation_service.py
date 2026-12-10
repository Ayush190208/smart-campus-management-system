
from datetime import datetime, timezone, timedelta

from sqlalchemy.orm import Session

from app.models.complaint import Complaint
from app.models.notification import Notification
from app.models.user import User


def check_and_notify_overdue_complaints(db: Session):
    """
    Find unresolved complaints older than 7 days
    and notify all administrators.

    Avoid creating duplicate notifications for the
    same administrator and complaint.
    """

    try:
        cutoff_time = datetime.now(timezone.utc) - timedelta(days=7)

        # Find unresolved complaints older than 7 days.
        overdue_complaints = (
            db.query(Complaint)
            .filter(
                Complaint.status.in_([
                    "submitted",
                    "assigned",
                    "in_progress"
                ]),
                Complaint.created_at < cutoff_time
            )
            .all()
        )

        # Find all administrator accounts.
        admins = (
            db.query(User)
            .filter(User.role == "admin")
            .all()
        )

        notifications_created = 0

        for complaint in overdue_complaints:
            for admin in admins:

                # Check whether this admin was already notified
                # about this particular complaint.
                existing_notification = (
                    db.query(Notification)
                    .filter(
                        Notification.user_id == admin.id,
                        Notification.complaint_id == complaint.id,
                        Notification.title == "Overdue Complaint Alert"
                    )
                    .first()
                )

                if existing_notification:
                    continue

                notification = Notification(
                    user_id=admin.id,
                    complaint_id=complaint.id,
                    title="Overdue Complaint Alert",
                    message=(
                        f'The complaint "{complaint.title}" '
                        f'has remained unresolved for more than 7 days.'
                    )
                )

                db.add(notification)
                notifications_created += 1

        db.commit()

        print(
            f"Overdue check completed. "
            f"Notifications created: {notifications_created}"
        )

        return notifications_created

    except Exception:
        db.rollback()
        raise
