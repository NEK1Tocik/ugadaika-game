from fastapi import APIRouter, Depends, Header

from app.models.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserProfile,
)
from app.routes.deps import get_current_user
from app.services.container import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
def register_user(
    payload: RegisterRequest,
    x_guest_id: str | None = Header(default=None),
) -> AuthResponse:
    """Register a new detective account and migrate any guest progress."""
    return auth_service.register(payload, header_guest_id=x_guest_id)


@router.post("/login", response_model=AuthResponse)
def login_user(payload: LoginRequest) -> AuthResponse:
    """Authenticate an existing detective and issue a JWT token."""
    return auth_service.login(payload)


@router.get("/me", response_model=UserProfile)
def get_me(current_user: UserProfile = Depends(get_current_user)) -> UserProfile:
    """Return the profile of the currently authenticated user."""
    return current_user


@router.patch("/me", response_model=UserProfile)
def update_me(
    payload: UpdateProfileRequest,
    current_user: UserProfile = Depends(get_current_user),
) -> UserProfile:
    """Update display_name, badge_icon, or accent_color of the authenticated user."""
    return auth_service.update_profile(current_user.id, payload)
