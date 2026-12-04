from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.stats import RecordGameRequest
from app.routes import auth as auth_route
from app.routes import casebook as casebook_route
from app.routes import daily as daily_route
from app.routes import deps as route_deps
from app.routes import stats as stats_route
from app.services.auth_service import AuthService
from app.services.catalog_service import CatalogService
from app.services.daily_service import DailyService
from app.services.progression_service import ProgressionService
from app.services.storage import StorageService


@pytest.fixture()
def isolated_env(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> tuple[TestClient, CatalogService, StorageService, DailyService]:
    catalog = CatalogService()
    progression = ProgressionService()
    storage = StorageService(
        catalog_service=catalog,
        db_path=tmp_path / "stage7_test.db",
        progression_service=progression,
    )
    auth_svc = AuthService(
        storage_service=storage, jwt_secret="stage7-secret-key-for-testing-123456"
    )
    daily_svc = DailyService(
        catalog_service=catalog,
        storage_service=storage,
        progression_service=progression,
    )

    monkeypatch.setattr(stats_route, "storage_service", storage)
    monkeypatch.setattr(stats_route, "daily_service", daily_svc)
    monkeypatch.setattr(casebook_route, "storage_service", storage)
    monkeypatch.setattr(daily_route, "daily_service", daily_svc)
    monkeypatch.setattr(route_deps, "auth_service", auth_svc)
    monkeypatch.setattr(auth_route, "auth_service", auth_svc)

    return TestClient(app), catalog, storage, daily_svc


def test_progression_ranks_and_xp_calculation() -> None:
    prog = ProgressionService()

    r1 = prog.build_progression(0)
    assert r1.rank_level == 1
    assert r1.rank_title == "Стажёр бюро"
    assert r1.next_rank_title == "Младший сыщик"
    assert r1.next_rank_xp == 150
    assert r1.progress_percent == 0.0

    r2 = prog.build_progression(150)
    assert r2.rank_level == 2
    assert r2.rank_title == "Младший сыщик"
    assert r2.next_rank_xp == 400

    assert prog.build_progression(400).rank_title == "Следователь"
    assert prog.build_progression(800).rank_title == "Старший детектив"
    assert prog.build_progression(1400).rank_title == "Мастер дедукции"

    r6 = prog.build_progression(2200)
    assert r6.rank_level == 6
    assert r6.rank_title == "Легенда сыска"
    assert r6.next_rank_title is None
    assert r6.next_rank_xp is None
    assert r6.progress_percent == 100.0

    total = prog.calculate_total_xp(
        history_rows=[
            ("classic", 1, 5),      # 25
            ("detective", 1, 4),    # 40
            ("hints", 1, 2),        # 50 + 15 = 65
            ("hints", 0, 4),        # 10
        ],
        daily_outcomes=[1],         # 75
        unlocked_achievements_count=2,  # 100
        discovered_items_count=3,       # 45
    )
    assert total == 25 + 40 + 65 + 10 + 75 + 100 + 45


def test_xp_gain_and_rank_up_in_record_game(
    isolated_env: tuple[TestClient, CatalogService, StorageService, DailyService],
) -> None:
    client, _, _, _ = isolated_env
    headers = {"X-Guest-Id": "guest-xp-1"}

    # Classic win (+25) + 1 new discovery (+15) + 2 achievements first_case & binary_master (+100) = 140 XP
    res1 = client.post(
        "/api/stats/record",
        headers=headers,
        json={
            "category_id": "animals",
            "mode": "classic",
            "target_name": "Лев",
            "item_id": 1,
            "won": True,
            "steps_count": 5,
        },
    )
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["xp_gained"] == 140
    assert body1["ranked_up"] is False
    assert body1["is_new_discovery"] is True
    assert body1["stats"]["progression"]["total_xp"] == 140
    assert body1["stats"]["progression"]["rank_level"] == 1

    # Loss (+10) -> reaches 150 XP -> rank up to Младший сыщик
    res2 = client.post(
        "/api/stats/record",
        headers=headers,
        json={
            "category_id": "animals",
            "mode": "classic",
            "target_name": "Тигр",
            "won": False,
            "steps_count": 5,
        },
    )
    assert res2.status_code == 200
    body2 = res2.json()
    assert body2["xp_gained"] == 10
    assert body2["ranked_up"] is True
    assert body2["is_new_discovery"] is False
    assert body2["stats"]["progression"]["total_xp"] == 150
    assert body2["stats"]["progression"]["rank_level"] == 2
    assert body2["stats"]["progression"]["rank_title"] == "Младший сыщик"


def test_casebook_spoilers_hidden_and_unlocking(
    isolated_env: tuple[TestClient, CatalogService, StorageService, DailyService],
) -> None:
    client, _, _, _ = isolated_env
    headers = {"X-Guest-Id": "guest-casebook"}

    cb_initial = client.get("/api/casebook", headers=headers)
    assert cb_initial.status_code == 200
    data0 = cb_initial.json()
    assert data0["discovered_count"] == 0
    assert data0["total_count"] == 93
    assert data0["progress_percent"] == 0.0
    assert len(data0["categories"]) == 3

    for cat in data0["categories"]:
        assert cat["total_count"] == 31
        for item in cat["items"]:
            assert item["discovered"] is False
            assert item["name"] is None
            assert item["description"] is None
            assert item["interesting_fact"] is None
            assert item["emoji"] is None
            assert item["image_url"] is None

    # Losing must NOT unlock in casebook
    client.post(
        "/api/stats/record",
        headers=headers,
        json={
            "category_id": "cities",
            "mode": "hints",
            "target_name": "Москва",
            "won": False,
            "steps_count": 4,
        },
    )
    assert client.get("/api/casebook", headers=headers).json()["discovered_count"] == 0

    # Winning unlocks Москва twice -> times_solved == 2
    win1 = client.post(
        "/api/stats/record",
        headers=headers,
        json={
            "category_id": "cities",
            "mode": "detective",
            "target_name": "Москва",
            "won": True,
            "steps_count": 5,
        },
    )
    assert win1.json()["is_new_discovery"] is True

    win2 = client.post(
        "/api/stats/record",
        headers=headers,
        json={
            "category_id": "cities",
            "mode": "classic",
            "target_name": "Москва",
            "won": True,
            "steps_count": 5,
        },
    )
    assert win2.json()["is_new_discovery"] is False

    cb_after = client.get("/api/casebook", headers=headers).json()
    assert cb_after["discovered_count"] == 1
    cities = next(c for c in cb_after["categories"] if c["id"] == "cities")
    assert cities["discovered_count"] == 1
    unlocked = next(i for i in cities["items"] if i["discovered"])
    assert unlocked["name"] == "Москва"
    assert unlocked["times_solved"] == 2
    assert unlocked["interesting_fact"]
    assert unlocked["image_url"]


def test_casebook_backfill_from_legacy_wins(tmp_path: Path) -> None:
    db_path = tmp_path / "backfill.db"
    catalog = CatalogService()
    storage1 = StorageService(catalog_service=catalog, db_path=db_path)

    # Record a win and clear discovered_items to simulate pre-Stage 7 database
    storage1.record_game(
        RecordGameRequest(
            category_id="names",
            mode="classic",
            target_name="Анна",
            won=True,
            steps_count=5,
        ),
        guest_id="legacy-guest",
    )
    with storage1.connect() as conn:
        conn.execute("DELETE FROM discovered_items")
        conn.commit()

    assert storage1.get_casebook(guest_id="legacy-guest").discovered_count == 0

    # Re-initializing StorageService runs backfill automatically
    storage2 = StorageService(catalog_service=catalog, db_path=db_path)
    cb = storage2.get_casebook(guest_id="legacy-guest")
    assert cb.discovered_count == 1


def test_daily_case_determinism_gameplay_and_replay_protection(
    isolated_env: tuple[TestClient, CatalogService, StorageService, DailyService],
) -> None:
    client, _, _, daily_svc = isolated_env
    headers = {"X-Guest-Id": "guest-daily"}

    # Determinism check across repeated calls and distinct dates
    a1 = daily_svc.select_item_for_date("2026-12-04")
    a2 = daily_svc.select_item_for_date("2026-12-04")
    b1 = daily_svc.select_item_for_date("2026-12-05")
    assert a1[0] == a2[0] and a1[2].id == a2[2].id and a1[3] == a2[3]
    assert (a1[0], a1[2].id) != (b1[0], b1[2].id)

    status0 = client.get("/api/daily/today", headers=headers)
    assert status0.status_code == 200
    body0 = status0.json()
    assert body0["completed"] is False
    assert body0["status"] == "playing"
    assert body0["hints_revealed"] == 1
    assert len(body0["hints"]) == 1

    # Wrong guess opens next hint
    wrong = client.post(
        "/api/daily/today/guess",
        headers=headers,
        json={"guess": "ЗаведомоНеправильныйВариант"},
    )
    assert wrong.status_code == 200
    assert wrong.json()["hints_revealed"] == 2
    assert wrong.json()["attempts"] == 1
    assert wrong.json()["wrong_guesses"] == ["ЗаведомоНеправильныйВариант"]

    # Reveal explicit hint #3
    next_hint = client.post("/api/daily/today/next-hint", headers=headers)
    assert next_hint.status_code == 200
    assert next_hint.json()["hints_revealed"] == 3

    # Solve today's item using its real name (with ё->е tolerant lowercase check)
    _, _, today_item, _ = daily_svc.select_item_for_date(body0["date_key"])
    tolerant_guess = today_item.name.lower().replace("ё", "е")
    win_res = client.post(
        "/api/daily/today/guess",
        headers=headers,
        json={"guess": f"  {tolerant_guess}  "},
    )
    assert win_res.status_code == 200
    win_body = win_res.json()
    assert win_body["completed"] is True
    assert win_body["status"] == "won"
    assert win_body["daily_streak"] == 1
    completion = win_body["completion"]
    assert completion["won"] is True
    assert completion["hints_used"] == 3
    assert completion["is_new_discovery"] is True
    # 75 (daily win) + 15 (new discovery) + 50 (first_case) = 140 XP
    assert completion["xp_gained"] == 140
    assert "🟩🟩🟩⬜ (3/4)" in completion["share_text"]
    assert today_item.name not in completion["share_text"]

    # Casebook now has 1 unlocked item
    assert client.get("/api/casebook", headers=headers).json()["discovered_count"] == 1

    # Replay protection: GET still returns completed state; POST actions fail with 400
    again = client.get("/api/daily/today", headers=headers)
    assert again.status_code == 200
    assert again.json()["completed"] is True
    assert client.post(
        "/api/daily/today/guess", headers=headers, json={"guess": today_item.name}
    ).status_code == 400
    assert client.post("/api/daily/today/next-hint", headers=headers).status_code == 400
    assert client.post("/api/daily/today/give-up", headers=headers).status_code == 400


def test_guest_migration_and_isolated_reset(
    isolated_env: tuple[TestClient, CatalogService, StorageService, DailyService],
) -> None:
    client, _, _, daily_svc = isolated_env
    guest1 = {"X-Guest-Id": "guest-migrate-1"}
    guest2 = {"X-Guest-Id": "guest-other-2"}

    # Guest 1 plays classic win + completes daily case
    client.post(
        "/api/stats/record",
        headers=guest1,
        json={
            "category_id": "animals",
            "mode": "classic",
            "target_name": "Лев",
            "item_id": 1,
            "won": True,
            "steps_count": 5,
        },
    )
    daily_date = daily_svc.resolve_date_key()
    _, _, daily_item, _ = daily_svc.select_item_for_date(daily_date)
    client.post(
        "/api/daily/today/guess",
        headers=guest1,
        json={"guess": daily_item.name},
    )

    # Guest 2 unlocks something separately
    client.post(
        "/api/stats/record",
        headers=guest2,
        json={
            "category_id": "cities",
            "mode": "classic",
            "target_name": "Токио",
            "won": True,
            "steps_count": 5,
        },
    )

    # Register Guest 1 -> should migrate stats, casebook, XP, and daily completion
    reg = client.post(
        "/api/auth/register",
        headers=guest1,
        json={
            "username": "detective_mig",
            "display_name": "Детектив Миг",
            "password": "password123",
        },
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    auth_headers = {"Authorization": f"Bearer {token}"}

    user_stats = client.get("/api/stats", headers=auth_headers).json()
    assert user_stats["total_played"] == 1
    assert user_stats["progression"]["total_xp"] > 0

    user_cb = client.get("/api/casebook", headers=auth_headers).json()
    expected_cb = 1 if (daily_item.name == "Лев") else 2
    assert user_cb["discovered_count"] == expected_cb

    user_daily = client.get("/api/daily/today", headers=auth_headers).json()
    assert user_daily["completed"] is True

    # Guest 1 cache is now empty after migration
    assert client.get("/api/casebook", headers=guest1).json()["discovered_count"] == 0

    # Resetting user clears user's progress without touching guest 2
    reset_res = client.post("/api/stats/reset", headers=auth_headers)
    assert reset_res.status_code == 200
    assert reset_res.json()["stats"]["progression"]["total_xp"] == 0
    assert client.get("/api/casebook", headers=auth_headers).json()["discovered_count"] == 0
    assert client.get("/api/daily/today", headers=auth_headers).json()["completed"] is False

    # Guest 2 remains intact
    assert client.get("/api/casebook", headers=guest2).json()["discovered_count"] == 1
