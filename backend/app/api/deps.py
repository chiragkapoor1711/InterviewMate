from fastapi import Depends, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import AppException
from app.core.security import decode_access_token
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve and validate the currently authenticated user from the Bearer JWT."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppException(
            message="Authentication credentials were not provided.",
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="not_authenticated",
        )

    try:
        payload = decode_access_token(credentials.credentials)
        subject = payload.get("sub")
        token_type = payload.get("type")
        if subject is None or token_type != "access":
            raise ValueError("Invalid token payload")
        user_id = int(subject)
    except (InvalidTokenError, ValueError, TypeError):
        raise AppException(
            message="Invalid or expired authentication token.",
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="invalid_token",
        )

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise AppException(
            message="User account not found or inactive.",
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="inactive_or_missing_user",
        )

    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Enforce server-side admin role authorization."""
    if current_user.role != "admin":
        raise AppException(
            message="Administrator privileges are required for this action.",
            status_code=status.HTTP_403_FORBIDDEN,
            code="admin_required",
        )
    return current_user
