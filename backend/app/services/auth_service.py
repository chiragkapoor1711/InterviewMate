from datetime import datetime, timedelta, timezone
from fastapi import status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.security import (
    create_access_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.models.password_reset import PasswordResetToken
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest


def register_user(db: Session, payload: RegisterRequest) -> tuple[User, str]:
    """Create a new user account after verifying email uniqueness."""
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise AppException(
            message="An account with this email address already exists.",
            status_code=status.HTTP_409_CONFLICT,
            code="email_already_exists",
        )

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id)
    return user, token


def authenticate_user(db: Session, payload: LoginRequest) -> tuple[User, str]:
    """Authenticate user credentials and issue a JWT access token."""
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise AppException(
            message="Invalid email or password.",
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="invalid_credentials",
        )

    if not user.is_active:
        raise AppException(
            message="This account is inactive.",
            status_code=status.HTTP_403_FORBIDDEN,
            code="account_inactive",
        )

    token = create_access_token(subject=user.id)
    return user, token


def create_password_reset(db: Session, email: str) -> str | None:
    """Create a single-use password reset token if the account exists."""
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not user.is_active:
        return None

    now = datetime.now(timezone.utc)
    active_tokens = db.scalars(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        )
    ).all()
    for token_row in active_tokens:
        token_row.used_at = now

    settings = get_settings()
    raw_token, token_hash = generate_reset_token()
    expires_at = now + timedelta(
        minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES
    )

    reset_entry = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=expires_at,
    )
    db.add(reset_entry)
    db.commit()
    return raw_token


def reset_password_with_token(
    db: Session, raw_token: str, new_password: str
) -> None:
    """Validate a password reset token and update the user's password."""
    token_hash = hash_reset_token(raw_token.strip())
    reset_entry = db.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == token_hash
        )
    )

    if reset_entry is None or reset_entry.used_at is not None:
        raise AppException(
            message="This password reset token is invalid or has already been used.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_reset_token",
        )

    expires_at = reset_entry.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)
    if expires_at <= now:
        raise AppException(
            message="This password reset token has expired. Please request a new one.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="expired_reset_token",
        )

    user = db.get(User, reset_entry.user_id)
    if user is None or not user.is_active:
        raise AppException(
            message="Associated user account is unavailable.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="invalid_reset_token",
        )

    user.hashed_password = hash_password(new_password)
    reset_entry.used_at = now
    db.commit()
