import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes import auth as auth_route
from app.routes import deps as route_deps
from app.routes import stats as stats_route
from app.services.auth_service import AuthService
from app.services.catalog_service import CatalogService
from app.services.storage import StorageService


@pytest.fixture()
def isolated_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    catalog = CatalogService()
    storage = StorageService(
        catalog_service=catalog,
        db_path=tmp_path / "auth_test.db",
    )
    auth_svc = AuthService(storage_service=storage, jwt_secret="test-secret-key-32-bytes-long-abc")

    monkeypatch.setattr(stats_route, "storage_service", storage)
    monkeypatch.setattr(route_deps, "auth_service", auth_svc)
    monkeypatch.setattr(auth_route, "auth_service", auth_svc)

    return TestClient(app)


def test_register_duplicate_and_validation(isolated_client: TestClient) -> None:
    # Short password -> 422
    bad_pw = isolated_client.post(
        "/api/auth/register",
        json={"username": "sherlock", "display_name": "Шерлок", "password": "123"},
    )
    assert bad_pw.status_code == 422

    # Invalid username -> 422
    bad_user = isolated_client.post(
        "/api/auth/register",
        json={"username": "ш!", "display_name": "Шерлок", "password": "password123"},
    )
    assert bad_user.status_code == 422

    # Valid registration -> 200
    ok = isolated_client.post(
        "/api/auth/register",
        json={
            "username": "Sherlock_01",
            "display_name": "Шерлок Холмс",
            "password": "password123",
        },
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["username"] == "sherlock_01"
    assert body["user"]["display_name"] == "Шерлок Холмс"
    assert body["migrated_games_count"] == 0

    # Duplicate username (case-insensitive) -> 409 Conflict
    dup = isolated_client.post(
        "/api/auth/register",
        json={
            "username": "sherlock_01",
            "display_name": "Другой",
            "password": "password123",
        },
    )
    assert dup.status_code == 409


def test_login_me_and_profile_update(isolated_client: TestClient) -> None:
    isolated_client.post(
        "/api/auth/register",
        json={
            "username": "watson",
            "display_name": "Доктор Ватсон",
            "password": "secret123",
        },
    )

    # Wrong password -> 401
    wrong = isolated_client.post(
        "/api/auth/login",
        json={"username": "watson", "password": "wrong"},
    )
    assert wrong.status_code == 401
    assert wrong.json()["detail"] == "Неверный логин или пароль"

    # Correct login -> 200
    login_res = isolated_client.post(
        "/api/auth/login",
        json={"username": "watson", "password": "secret123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Access /me without token -> 401
    no_auth = isolated_client.get("/api/auth/me")
    assert no_auth.status_code == 401

    # Access /me with token -> 200
    me_res = isolated_client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["username"] == "watson"

    # Update profile -> 200
    patch_res = isolated_client.patch(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "display_name": "Джон Ватсон",
            "badge_icon": "compass",
            "accent_color": "emerald",
        },
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["display_name"] == "Джон Ватсон"
    assert updated["badge_icon"] == "compass"
    assert updated["accent_color"] == "emerald"

    # Invalid badge_icon -> 422
    invalid_badge = isolated_client.patch(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
        json={"badge_icon": "invalid_icon"},
    )
    assert invalid_badge.status_code == 422


def test_guest_migration_on_register(isolated_client: TestClient) -> None:
    guest_headers = {"X-Guest-Id": "guest-uuid-42"}

    # Play two games as guest, unlocking first_case, binary_master, eagle_eye
    r1 = isolated_client.post(
        "/api/stats/record",
        headers=guest_headers,
        json={
            "category_id": "animals",
            "mode": "classic",
            "target_name": "Лев",
            "won": True,
            "steps_count": 5,
        },
    )
    assert r1.status_code == 200
    r2 = isolated_client.post(
        "/api/stats/record",
        headers=guest_headers,
        json={
            "category_id": "cities",
            "mode": "hints",
            "target_name": "Москва",
            "won": True,
            "steps_count": 2,
        },
    )
    assert r2.status_code == 200

    # Register with guest_id -> should migrate both games and all unlocked achievements
    reg_res = isolated_client.post(
        "/api/auth/register",
        json={
            "username": "migrated_user",
            "display_name": "Бывший Гость",
            "password": "password123",
            "guest_id": "guest-uuid-42",
        },
    )
    assert reg_res.status_code == 200
    reg_body = reg_res.json()
    assert reg_body["migrated_games_count"] == 2
    token = reg_body["access_token"]

    # User now owns the 2 games & 3 achievements
    user_stats = isolated_client.get(
        "/api/stats",
        headers={"Authorization": f"Bearer {token}"},
    ).json()
    assert user_stats["total_played"] == 2
    assert user_stats["total_won"] == 2

    user_ach = isolated_client.get(
        "/api/achievements",
        headers={"Authorization": f"Bearer {token}"},
    ).json()
    assert user_ach["unlocked_count"] == 3

    # Guest ID is now empty after migration
    guest_stats_after = isolated_client.get(
        "/api/stats",
        headers=guest_headers,
    ).json()
    assert guest_stats_after["total_played"] == 0


def test_user_data_isolation_and_reset(isolated_client: TestClient) -> None:
    token_a = isolated_client.post(
        "/api/auth/register",
        json={"username": "user_a", "display_name": "Алиса", "password": "password123"},
    ).json()["access_token"]
    token_b = isolated_client.post(
        "/api/auth/register",
        json={"username": "user_b", "display_name": "Борис", "password": "password123"},
    ).json()["access_token"]

    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    isolated_client.post(
        "/api/stats/record",
        headers=headers_a,
        json={
            "category_id": "animals",
            "mode": "classic",
            "target_name": "Тигр",
            "won": True,
            "steps_count": 5,
        },
    )
    isolated_client.post(
        "/api/stats/record",
        headers=headers_b,
        json={
            "category_id": "names",
            "mode": "detective",
            "target_name": "Иван",
            "won": True,
            "steps_count": 4,
        },
    )

    assert isolated_client.get("/api/stats", headers=headers_a).json()["total_played"] == 1
    assert isolated_client.get("/api/stats", headers=headers_b).json()["total_played"] == 1

    ach_a = isolated_client.get("/api/achievements", headers=headers_a).json()
    ach_b = isolated_client.get("/api/achievements", headers=headers_b).json()
    unlocked_a = {a["id"] for a in ach_a["achievements"] if a["unlocked"]}
    unlocked_b = {a["id"] for a in ach_b["achievements"] if a["unlocked"]}
    assert unlocked_a == {"first_case", "binary_master"}
    assert unlocked_b == {"first_case", "true_detective"}

    # Reset A -> B must remain completely untouched
    reset_a = isolated_client.post("/api/stats/reset", headers=headers_a)
    assert reset_a.status_code == 200
    assert reset_a.json()["stats"]["total_played"] == 0
    assert isolated_client.get("/api/stats", headers=headers_b).json()["total_played"] == 1
    assert isolated_client.get("/api/achievements", headers=headers_b).json()["unlocked_count"] == 2


def test_legacy_stage4_sqlite_migration(tmp_path: Path) -> None:
    db_file = tmp_path / "legacy.db"
    with sqlite3.connect(db_file) as conn:
        conn.execute(
            """
            CREATE TABLE game_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                category_id TEXT NOT NULL,
                mode TEXT NOT NULL,
                target_name TEXT NOT NULL,
                won INTEGER NOT NULL,
                steps_count INTEGER NOT NULL,
                duration_seconds REAL NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE user_achievements (
                achievement_id TEXT PRIMARY KEY,
                unlocked_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            INSERT INTO game_history (
                session_id, category_id, mode, target_name, won, steps_count, duration_seconds, created_at
            )
            VALUES ('legacy-1', 'animals', 'classic', 'Лев', 1, 5, 10.0, '2026-12-01T00:00:00Z')
            """
        )
        conn.execute(
            """
            INSERT INTO user_achievements (achievement_id, unlocked_at)
            VALUES ('first_case', '2026-12-01T00:00:00Z')
            """
        )
        conn.commit()

    storage = StorageService(catalog_service=CatalogService(), db_path=db_file)
    stats = storage.get_stats()
    assert stats.total_played == 1
    assert stats.total_won == 1
    achievements = storage.get_achievements()
    assert any(a.id == "first_case" and a.unlocked for a in achievements)
