
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import hash_password
from app.core.security import verify_password


def register_user(db: Session, user_data: UserCreate):

    # Check whether the email is already registered
    existing_user = (
        db.query(User)
        .filter(User.email == user_data.email)
        .first()
    )

    if existing_user:
        raise ValueError("Email is already registered")

    # Hash the password before storing it
    hashed_password = hash_password(user_data.password)

    # Create a new student account
    new_user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        password_hash=hashed_password,
        role="student"
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return new_user

    except Exception:
        db.rollback()
        raise


def authenticate_user(db: Session, email: str, password: str):

    # Find the user using their email
    user = (
        db.query(User)
        .filter(User.email == email)
        .first()
    )

    # Reject the login if the user does not exist
    if not user:
        return None

    # Compare the entered password with the stored Argon2 hash
    if not verify_password(password, user.password_hash):
        return None

    # Return the user if authentication succeeds
    return user


def create_staff(db: Session, user_data: UserCreate):

    # Check whether this email is already registered
    existing_user = (
        db.query(User)
        .filter(User.email == user_data.email)
        .first()
    )

    if existing_user:
        raise ValueError("Email is already registered")

    # Hash the password before storing it
    hashed_password = hash_password(user_data.password)

    # Create a new staff account
    new_staff = User(
        full_name=user_data.full_name,
        email=user_data.email,
        password_hash=hashed_password,
        role="staff"
    )

    try:
        db.add(new_staff)
        db.commit()
        db.refresh(new_staff)
        return new_staff

    except Exception:
        db.rollback()
        raise


def get_staff_members(db: Session):

    # Retrieve only users whose role is staff
    staff_members = (
        db.query(User)
        .filter(User.role == "staff")
        .order_by(User.full_name.asc())
        .all()
    )

    return staff_members


def get_student_members(db: Session):

    # Retrieve only users whose role is student
    student_members = (
        db.query(User)
        .filter(User.role == "student")
        .order_by(User.full_name.asc())
        .all()
    )

    return student_members
