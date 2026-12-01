import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

BadgeIcon = Literal["search", "shield", "compass", "key", "crown", "feather"]
ProfileAccentColor = Literal["coral", "emerald", "sky", "amber", "rose", "teal"]

USERNAME_PATTERN = re.compile(r"^[a-zA-Z0-9_]{3,24}$")


class RegisterRequest(BaseModel):
    """Request payload for user registration."""

    username: str
    display_name: str
    password: str = Field(min_length=6, max_length=128)
    guest_id: str | None = None

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not USERNAME_PATTERN.match(cleaned):
            raise ValueError(
                "Логин должен содержать 3–24 символа: только латиница, цифры и «_»."
            )
        return cleaned

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not (2 <= len(cleaned) <= 32):
            raise ValueError("Имя сыщика должно быть длиной от 2 до 32 символов.")
        return cleaned


class LoginRequest(BaseModel):
    """Request payload for user login."""

    username: str = Field(min_length=1)
    password: str = Field(min_length=1)

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.strip().lower()


class UpdateProfileRequest(BaseModel):
    """Request payload for updating user profile customization."""

    display_name: str | None = None
    badge_icon: BadgeIcon | None = None
    accent_color: ProfileAccentColor | None = None

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not (2 <= len(cleaned) <= 32):
            raise ValueError("Имя сыщика должно быть длиной от 2 до 32 символов.")
        return cleaned


class UserProfile(BaseModel):
    """Public profile representation of an authenticated detective."""

    id: int
    username: str
    display_name: str
    badge_icon: str
    accent_color: str
    created_at: str


class AuthResponse(BaseModel):
    """Authentication response containing JWT token and user profile."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserProfile
    migrated_games_count: int = 0
