
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError

from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt

from app.core.config import settings
from jwt.exceptions import InvalidTokenError

# Create one password hasher
password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    """
    Converts a plain-text password into a secure Argon2 hash.
    """
    return password_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Checks whether the entered password matches the stored hash.
    """
    try:
        return password_hasher.verify(hashed_password, plain_password)

    except (VerifyMismatchError, VerificationError):
        return False

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):

    # Make a copy so the original data is not modified
    to_encode = data.copy()

    # Set the token expiration time
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    # Add expiration time to the JWT payload
    to_encode.update({"exp": expire})

    # Generate and return the signed JWT token
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )

    return encoded_jwt

def verify_access_token(token: str):

    try:
        # Decode and verify the JWT
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )

        # Extract the user's ID
        user_id = payload.get("sub")

        # Reject tokens without a user ID
        if user_id is None:
            return None

        return user_id

    except InvalidTokenError:
        # Reject invalid, expired, or incorrectly signed tokens
        return None
