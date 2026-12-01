from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.stats import RecordGameRequest
from app.routes import stats as stats_route
from app.services.catalog_service import CatalogService
from app.services.storage import StorageService


def _make_storage(tmp_path: Path) -> StorageService:
    catalog = CatalogService()
    return StorageService(catalog_service=catalog, db_path=tmp_path / "test_ugadaika.db")


def test_stats_calculations_and_streaks(tmp_path: Path) -> None:
    storage = _make_storage(tmp_path)

    initial = storage.get_stats()
    assert initial.total_played == 0
    assert initial.total_won == 0
    assert initial.win_rate == 0.0
    assert initial.current_streak == 0
    assert initial.best_streak == 0

    # Win, Win, Loss, Win -> total 4, won 3, win_rate 75.0, current_streak 1, best_streak 2
    storage.record_game(
        RecordGameRequest(
            category_id="animals",
            mode="classic",
            target_name="Лев",
            won=True,
            steps_count=5,
        )
    )
    storage.record_game(
        RecordGameRequest(
            category_id="cities",
            mode="detective",
            target_name="Москва",
            won=True,
            steps_count=4,
        )
    )
    storage.record_game(
        RecordGameRequest(
            category_id="names",
            mode="hints",
            target_name="Иван",
            won=False,
            steps_count=4,
        )
    )
    res = storage.record_game(
        RecordGameRequest(
            category_id="animals",
            mode="hints",
            target_name="Тигр",
            won=True,
            steps_count=2,
        )
    )

    stats = res.stats
    assert stats.total_played == 4
    assert stats.total_won == 3
    assert stats.win_rate == 75.0
    assert stats.current_streak == 1
    assert stats.best_streak == 2

    animals_stat = next(c for c in stats.by_category if c.category_id == "animals")
    assert animals_stat.played == 2
    assert animals_stat.won == 2
    assert animals_stat.win_rate == 100.0

    hints_stat = next(m for m in stats.by_mode if m.mode == "hints")
    assert hints_stat.played == 2
    assert hints_stat.won == 1
    assert hints_stat.win_rate == 50.0


def test_achievements_unlock_conditions_and_no_duplicates(tmp_path: Path) -> None:
    storage = _make_storage(tmp_path)

    # 1. Classic win in animals -> unlocks first_case + binary_master
    r1 = storage.record_game(
        RecordGameRequest(
            category_id="animals",
            mode="classic",
            target_name="Лев",
            won=True,
            steps_count=5,
        )
    )
    ids1 = {a.id for a in r1.newly_unlocked_achievements}
    assert ids1 == {"first_case", "binary_master"}

    # 2. Detective win in animals -> unlocks true_detective
    r2 = storage.record_game(
        RecordGameRequest(
            category_id="animals",
            mode="detective",
            target_name="Тигр",
            won=True,
            steps_count=5,
        )
    )
    ids2 = {a.id for a in r2.newly_unlocked_achievements}
    assert ids2 == {"true_detective"}

    # 3. Hints win with 2 hints in animals -> unlocks eagle_eye, zoologist, win_streak_3
    r3 = storage.record_game(
        RecordGameRequest(
            category_id="animals",
            mode="hints",
            target_name="Волк",
            won=True,
            steps_count=2,
        )
    )
    ids3 = {a.id for a in r3.newly_unlocked_achievements}
    assert ids3 == {"eagle_eye", "zoologist", "win_streak_3"}

    # 4. Repeating another animals win should NOT re-emit already unlocked achievements
    r4 = storage.record_game(
        RecordGameRequest(
            category_id="animals",
            mode="classic",
            target_name="Лиса",
            won=True,
            steps_count=5,
        )
    )
    assert r4.newly_unlocked_achievements == []

    # 5. Three city wins -> unlocks traveler; three name wins -> unlocks names_expert
    for city in ("Москва", "Париж", "Рим"):
        storage.record_game(
            RecordGameRequest(
                category_id="cities",
                mode="classic",
                target_name=city,
                won=True,
                steps_count=5,
            )
        )
    for name in ("Иван", "Анна", "Мария"):
        storage.record_game(
            RecordGameRequest(
                category_id="names",
                mode="detective",
                target_name=name,
                won=True,
                steps_count=4,
            )
        )

    achievements = storage.get_achievements()
    assert len(achievements) == 8
    assert all(item.unlocked and item.unlocked_at is not None for item in achievements)


def test_stats_api_endpoints_and_reset(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    isolated_storage = _make_storage(tmp_path)
    monkeypatch.setattr(stats_route, "storage_service", isolated_storage)
    client = TestClient(app)

    record_res = client.post(
        "/api/stats/record",
        json={
            "category_id": "cities",
            "mode": "hints",
            "target_name": "Токио",
            "won": True,
            "steps_count": 1,
            "duration_seconds": 12.5,
        },
    )
    assert record_res.status_code == 200
    body = record_res.json()
    assert body["stats"]["total_played"] == 1
    assert body["stats"]["total_won"] == 1
    unlocked_ids = {item["id"] for item in body["newly_unlocked_achievements"]}
    assert unlocked_ids == {"first_case", "eagle_eye"}

    stats_res = client.get("/api/stats")
    assert stats_res.status_code == 200
    assert stats_res.json()["win_rate"] == 100.0

    ach_res = client.get("/api/achievements")
    assert ach_res.status_code == 200
    ach_data = ach_res.json()
    assert ach_data["unlocked_count"] == 2
    assert ach_data["total_count"] == 8

    reset_res = client.post("/api/stats/reset")
    assert reset_res.status_code == 200
    assert reset_res.json()["stats"]["total_played"] == 0

    ach_after = client.get("/api/achievements").json()
    assert ach_after["unlocked_count"] == 0
