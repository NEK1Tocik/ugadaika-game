from dataclasses import dataclass

from fastapi import Header

from app.models.auth import UserProfile
from app.services.auth_service import InvalidTokenError
from app.services.container import auth_service
from app.services.storage import DEFAULT_GUEST_ID


@dataclass(frozen=True)
class OwnerIdentity:
    """Resolved owner of stats and achievements (authenticated user or guest)."""

    user_id: int | None
    guest_id: str | None


def _extract_bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


def get_current_user(
    authorization: str | None = Header(default=None),
) -> UserProfile:
    """Require a valid Bearer JWT token and return the authenticated user."""
    token = _extract_bearer_token(authorization)
    if not token:
        raise InvalidTokenError("Требуется авторизация.")
    return auth_service.get_user_from_token(token)


def get_owner_identity(
    authorization: str | None = Header(default=None),
    x_guest_id: str | None = Header(default=None),
) -> OwnerIdentity:
    """Resolve authenticated user_id or fallback to X-Guest-Id / default-guest."""
    token = _extract_bearer_token(authorization)
    if token:
        try:
            user = auth_service.get_user_from_token(token)
            return OwnerIdentity(user_id=user.id, guest_id=None)
        except InvalidTokenError:
            pass

    guest = (x_guest_id or "").strip() or DEFAULT_GUEST_ID
    return OwnerIdentity(user_id=None, guest_id=guest)
