import os
import sqlite3
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.models.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserProfile,
)
from app.services.storage import StorageService

DEFAULT_JWT_SECRET = "ugadaika-local-dev-secret-key-2026-32b"
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 7


class UsernameAlreadyExistsError(Exception):
    """Raised when registering with a username that is already taken."""


class InvalidCredentialsError(Exception):
    """Raised when login credentials are invalid."""


class InvalidTokenError(Exception):
    """Raised when a bearer JWT token is missing, invalid, or expired."""


class AuthService:
    """Handles user registration, password hashing, JWT tokens, and profile updates."""

    def __init__(
        self,
        storage_service: StorageService,
        jwt_secret: str | None = None,
    ) -> None:
        self._storage = storage_service
        self._jwt_secret = (
            jwt_secret
            or os.environ.get("UGADAIKA_JWT_SECRET")
            or DEFAULT_JWT_SECRET
        )

    def register(
        self,
        payload: RegisterRequest,
        header_guest_id: str | None = None,
    ) -> AuthResponse:
        """Register a new detective user and migrate any guest progress."""
        password_hash = self._hash_password(payload.password)
        now = datetime.now(timezone.utc).isoformat()
        effective_guest_id = (payload.guest_id or header_guest_id or "").strip()

        with self._storage.connect() as conn:
            try:
                cursor = conn.execute(
                    """
                    INSERT INTO users (
                        username,
                        display_name,
                        password_hash,
                        badge_icon,
                        accent_color,
                        created_at
                    )
                    VALUES (?, ?, ?, 'search', 'coral', ?)
                    """,
                    (payload.username, payload.display_name, password_hash, now),
                )
            except sqlite3.IntegrityError as exc:
                raise UsernameAlreadyExistsError(
                    f"Логин «{payload.username}» уже занят. Выберите другой."
                ) from exc

            user_id = int(cursor.lastrowid or 0)
            migrated_games_count = 0
            if effective_guest_id:
                migrated_games_count = self._storage.migrate_guest_to_user(
                    conn, user_id, effective_guest_id
                )

            row = conn.execute(
                "SELECT id, username, display_name, badge_icon, accent_color, created_at "
                "FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
            conn.commit()

        user = self._row_to_profile(row)
        token = self._create_access_token(user.id, user.username)
        return AuthResponse(
            access_token=token,
            user=user,
            migrated_games_count=migrated_games_count,
        )

    def login(self, payload: LoginRequest) -> AuthResponse:
        """Authenticate an existing user by username and password."""
        with self._storage.connect() as conn:
            row = conn.execute(
                "SELECT id, username, display_name, password_hash, badge_icon, accent_color, created_at "
                "FROM users WHERE username = ?",
                (payload.username,),
            ).fetchone()

        if row is None or not self._verify_password(
            payload.password, str(row["password_hash"])
        ):
            raise InvalidCredentialsError("Неверный логин или пароль")

        user = self._row_to_profile(row)
        token = self._create_access_token(user.id, user.username)
        return AuthResponse(access_token=token, user=user, migrated_games_count=0)

    def get_user_from_token(self, token: str) -> UserProfile:
        """Validate JWT bearer token and return the associated user profile."""
        try:
            decoded = jwt.decode(
                token,
                self._jwt_secret,
                algorithms=[JWT_ALGORITHM],
            )
            user_id = int(decoded["sub"])
        except Exception as exc:
            raise InvalidTokenError("Недействительный или истёкший токен.") from exc

        with self._storage.connect() as conn:
            row = conn.execute(
                "SELECT id, username, display_name, badge_icon, accent_color, created_at "
                "FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()

        if row is None:
            raise InvalidTokenError("Пользователь не найден.")

        return self._row_to_profile(row)

    def update_profile(
        self, user_id: int, payload: UpdateProfileRequest
    ) -> UserProfile:
        """Update display_name, badge_icon, and/or accent_color for a user."""
        updates: list[str] = []
        values: list[object] = []

        if payload.display_name is not None:
            updates.append("display_name = ?")
            values.append(payload.display_name)
        if payload.badge_icon is not None:
            updates.append("badge_icon = ?")
            values.append(payload.badge_icon)
        if payload.accent_color is not None:
            updates.append("accent_color = ?")
            values.append(payload.accent_color)

        with self._storage.connect() as conn:
            if updates:
                values.append(user_id)
                conn.execute(
                    f"UPDATE users SET {', '.join(updates)} WHERE id = ?",
                    tuple(values),
                )
                conn.commit()

            row = conn.execute(
                "SELECT id, username, display_name, badge_icon, accent_color, created_at "
                "FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()

        if row is None:
            raise InvalidTokenError("Пользователь не найден.")
        return self._row_to_profile(row)

    def _create_access_token(self, user_id: int, username: str) -> str:
        now = datetime.now(timezone.utc)
        payload = {
            "sub": str(user_id),
            "username": username,
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(days=JWT_EXPIRE_DAYS)).timestamp()),
        }
        return jwt.encode(payload, self._jwt_secret, algorithm=JWT_ALGORITHM)

    @staticmethod
    def _hash_password(password: str) -> str:
        hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())
        return hashed.decode("utf-8")

    @staticmethod
    def _verify_password(password: str, password_hash: str) -> bool:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))

    @staticmethod
    def _row_to_profile(row: sqlite3.Row) -> UserProfile:
        return UserProfile(
            id=int(row["id"]),
            username=str(row["username"]),
            display_name=str(row["display_name"]),
            badge_icon=str(row["badge_icon"]),
            accent_color=str(row["accent_color"]),
            created_at=str(row["created_at"]),
        )
