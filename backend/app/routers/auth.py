
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.user import UserCreate, UserResponse, UserLogin
from app.services.auth_service import (
    register_user,
    authenticate_user,
    create_staff,
    get_staff_members,
    get_student_members
)
from app.core.security import create_access_token
from app.core.dependencies import get_current_user, require_roles
from app.models.user import User


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    try:
        new_user = register_user(db, user_data)
        return new_user

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/login")
def login(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    # Verify the user's email and password
    user = authenticate_user(
        db,
        user_data.email,
        user_data.password
    )

    # Reject incorrect credentials
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # Generate a JWT containing the user's ID
    access_token = create_access_token(
        data={"sub": str(user.id)}
    )

    # Return the token and basic user information
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role
        }
    }


@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


@router.post(
    "/create-staff",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def create_staff_account(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    try:
        new_staff = create_staff(db, user_data)
        return new_staff

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get(
    "/staff-members",
    response_model=list[UserResponse]
)
def read_staff_members(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_staff_members(db)


@router.get(
    "/student-members",
    response_model=list[UserResponse]
)
def read_student_members(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    return get_student_members(db)
