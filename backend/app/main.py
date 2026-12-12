
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler

from app.database import test_database_connection, SessionLocal
from app.routers import complaints, departments, auth, notifications, ml
from app.models import (
    User,
    Department,
    Complaint,
    ComplaintStatusHistory,
    Notification
)
from app.services.escalation_service import (
    check_and_notify_overdue_complaints
)


def run_overdue_check():
    """
    Create a separate database session for the scheduled
    overdue complaint check.
    """
    db = SessionLocal()

    try:
        check_and_notify_overdue_complaints(db)
    except Exception as error:
        print(f"Automatic overdue check failed: {error}")
    finally:
        db.close()


# Create the background scheduler.
scheduler = BackgroundScheduler(timezone="UTC")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Run one overdue check when the application starts.
    print("Running initial overdue complaint check...")
    run_overdue_check()

    # Schedule another check every 24 hours.
    scheduler.add_job(
        run_overdue_check,
        trigger="interval",
        hours=24,
        id="overdue_complaint_check",
        replace_existing=True,
        max_instances=1,
        coalesce=True
    )

    scheduler.start()
    print("Automatic overdue complaint scheduler started.")

    yield

    # Stop the scheduler when FastAPI shuts down.
    if scheduler.running:
        scheduler.shutdown(wait=False)

    print("Automatic overdue complaint scheduler stopped.")


# Create our FastAPI application.
app = FastAPI(
    title="Smart Campus Management System",
    description="A platform for campus complaint management",
    version="1.0.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register routers.
app.include_router(complaints.router)
app.include_router(departments.router)
app.include_router(auth.router)
app.include_router(notifications.router)
app.include_router(ml.router)


# Home route.
@app.get("/")
def home():
    return {
        "message": "Welcome to Smart Campus Management System",
        "status": "Backend is running successfully"
    }


# Health check route.
@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Database test route.
@app.get("/test-db")
def test_db():
    try:
        test_database_connection()
        return {
            "message": "Supabase database connected successfully!"
        }
    except Exception as error:
        return {
            "message": "Database connection failed",
            "error": str(error)
        }
