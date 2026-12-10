
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from uuid import UUID
from datetime import datetime


# Schema for student registration
class UserCreate(BaseModel):

    full_name: str = Field(min_length=3, max_length=100)

    email: EmailStr

    password: str = Field(min_length=8, max_length=128)


# Schema for displaying user information
class UserResponse(BaseModel):

    id: UUID

    full_name: str

    email: EmailStr

    role: str

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
