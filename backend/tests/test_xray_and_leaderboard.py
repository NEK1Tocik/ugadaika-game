from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes import auth as auth_route
from app.routes import casebook as casebook_route
from app.routes import daily as daily_route
from app.routes import deps as route_deps
from app.routes import leaderboard as leaderboard_route
from app.routes import stats as stats_route
from app.services.auth_service import AuthService
from app.services.catalog_service import CatalogService
from app.services.daily_service import DailyService
from app.services.progression_service import ProgressionService
from app.services.storage import StorageService


@pytest.fixture()
def isolated_stage8(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> tuple[TestClient, CatalogService, StorageService]:
    catalog = CatalogService()
    progression = ProgressionService()
    storage = StorageService(
        catalog_service=catalog,
        db_path=tmp_path / "stage8_test.db",
        progression_service=progression,
    )
    auth_svc = AuthService(
        storage_service=storage, jwt_secret="stage8-secret-key-for-testing-123456"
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
    monkeypatch.setattr(leaderboard_route, "storage_service", storage)
    monkeypatch.setattr(route_deps, "auth_service", auth_svc)
    monkeypatch.setattr(auth_route, "auth_service", auth_svc)

    return TestClient(app), catalog, storage


@pytest.mark.parametrize(
    ("target_num", "answers", "expected_bin", "expected_formula"),
    [
        (1, [False, False, False, False, True], "00001", "0 + 0 + 0 + 0 + 1 = 1"),
        (22, [True, False, True, True, False], "10110", "16 + 0 + 4 + 2 + 0 = 22"),
        (31, [True, True, True, True, True], "11111", "16 + 8 + 4 + 2 + 1 = 31"),
    ],
)
def test_classic_xray_trace_numbers(
    isolated_stage8: tuple[TestClient, CatalogService, StorageService],
    target_num: int,
    answers: list[bool],
    expected_bin: str,
    expected_formula: str,
) -> None:
    client, _, _ = isolated_stage8
    res = client.post(
        "/api/games/classic/guess",
        json={"category_id": "animals", "answers": answers},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["guessed_number"] == target_num
    trace = body["xray_trace"]
    assert trace is not None
    assert trace["target_id"] == target_num
    assert trace["binary_representation"] == expected_bin
    assert trace["formula"] == expected_formula
    assert len(trace["cards"]) == 5
    expected_weights = [16, 8, 4, 2, 1]
    for idx, card in enumerate(trace["cards"]):
        assert card["card_index"] == idx + 1
        assert card["weight"] == expected_weights[idx]
        assert card["answer"] is answers[idx]
        assert card["contributed_value"] == (expected_weights[idx] if answers[idx] else 0)


def test_detective_xray_trace_with_unknown_and_rejection(
    isolated_stage8: tuple[TestClient, CatalogService, StorageService],
) -> None:
    client, catalog, _ = isolated_stage8
    animals = catalog.get_category("animals")
    target = animals.items[0]

    start_res = client.post(
        "/api/games/detective/start", json={"category_id": "animals"}
    )
    assert start_res.status_code == 200
    state = start_res.json()
    session_id = state["session_id"]

    # First question: answer "unknown" -> must preserve all 31 candidates
    state = client.post(
        f"/api/games/detective/{session_id}/answer",
        json={"answer": "unknown"},
    ).json()
    assert state["remaining_count"] == 31

    # Continue answering accurately until detective reaches a guess
    steps_guard = 0
    while state["status"] == "question" and steps_guard < 30:
        trait_key = state["question"]["trait_key"]
        ans = "yes" if target.traits[trait_key] else "no"
        state = client.post(
            f"/api/games/detective/{session_id}/answer",
            json={"answer": ans},
        ).json()
        steps_guard += 1

    assert state["status"] == "guess"
    guessed_name = state["guess_item"]["name"]

    # Reject the guess once to test rejected_guesses logging and continuation
    if guessed_name == target.name:
        # Rejecting the actual target leads to contradiction or alternate guess
        reject_res = client.post(
            f"/api/games/detective/{session_id}/confirm",
            json={"confirmed": False},
        )
        assert reject_res.status_code == 200
        reject_body = reject_res.json()
        assert reject_body["xray_trace"] is not None
        assert guessed_name in reject_body["xray_trace"]["rejected_guesses"]
        trace = reject_body["xray_trace"]
    else:
        reject_res = client.post(
            f"/api/games/detective/{session_id}/confirm",
            json={"confirmed": False},
        )
        state = reject_res.json()
        assert guessed_name in state["xray_trace"]["rejected_guesses"]
        while state["status"] == "question":
            trait_key = state["question"]["trait_key"]
            ans = "yes" if target.traits[trait_key] else "no"
            state = client.post(
                f"/api/games/detective/{session_id}/answer",
                json={"answer": ans},
            ).json()
        win_res = client.post(
            f"/api/games/detective/{session_id}/confirm",
            json={"confirmed": True},
        )
        assert win_res.status_code == 200
        trace = win_res.json()["xray_trace"]

    assert trace["initial_count"] == 31
    assert trace["total_questions"] == len(trace["steps"])
    assert len(trace["steps"]) >= 2

    first_step = trace["steps"][0]
    assert first_step["step_number"] == 1
    assert first_step["answer"] == "unknown"
    assert first_step["candidates_before"] == 31
    assert first_step["candidates_after"] == 31
    assert first_step["eliminated_count"] == 0
    assert 0.0 < first_step["information_gain"] <= 1.0

    for prev, curr in zip(trace["steps"], trace["steps"][1:]):
        assert curr["candidates_before"] == prev["candidates_after"]
        assert curr["candidates_after"] <= curr["candidates_before"]
        assert curr["eliminated_count"] == curr["candidates_before"] - curr["candidates_after"]


def test_leaderboard_sorting_current_user_and_guest_exclusion(
    isolated_stage8: tuple[TestClient, CatalogService, StorageService],
) -> None:
    client, _, _ = isolated_stage8

    def register(username: str, display_name: str, icon: str, color: str) -> dict[str, str]:
        reg = client.post(
            "/api/auth/register",
            json={
                "username": username,
                "display_name": display_name,
                "password": "password123",
            },
        ).json()
        token = reg["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        client.patch(
            "/api/auth/me",
            headers=headers,
            json={"badge_icon": icon, "accent_color": color},
        )
        return headers

    h_alpha = register("alpha_det", "Альфа", "crown", "amber")
    h_beta = register("beta_det", "Бета", "compass", "emerald")
    h_gamma = register("gamma_det", "Гамма", "search", "sky")
    h_guest = {"X-Guest-Id": "secret-guest-leaderboard"}

    # Guest wins 5 times (must NOT appear in leaderboard!)
    for idx in range(1, 6):
        client.post(
            "/api/stats/record",
            headers=h_guest,
            json={
                "category_id": "animals",
                "mode": "hints",
                "target_name": f"Obj{idx}",
                "item_id": idx,
                "won": True,
                "steps_count": 1,
            },
        )

    # Alpha: 4 games, 3 wins (75% win rate), repeated wins on same item -> highest XP via achievements/hints
    # Games: 3 fast hints wins on item 1 + 1 loss -> 3*65 + 10 + achievements + 1 discovery
    for won in (True, True, True, False):
        client.post(
            "/api/stats/record",
            headers=h_alpha,
            json={
                "category_id": "animals",
                "mode": "hints",
                "target_name": "Лев",
                "item_id": 1,
                "won": won,
                "steps_count": 1,
            },
        )
    # Also win daily for Alpha (+75 XP) -> total XP higher than Beta and Gamma
    daily_res = client.get("/api/daily/today", headers=h_alpha).json()
    assert not daily_res["completed"]
    client.post(
        "/api/stats/record",
        headers=h_alpha,
        json={
            "category_id": "cities",
            "mode": "detective",
            "target_name": "Москва",
            "item_id": 1,
            "won": True,
            "steps_count": 4,
        },
    )

    # Beta: 5 classic wins on DIFFERENT items -> highest casebook count (5), moderate XP
    for item_id in range(1, 6):
        client.post(
            "/api/stats/record",
            headers=h_beta,
            json={
                "category_id": "cities",
                "mode": "classic",
                "target_name": f"City{item_id}",
                "item_id": item_id,
                "won": True,
                "steps_count": 5,
            },
        )
    # Give Beta 2 losses so Beta's win_rate < Alpha's (5/7 = 71.4%)
    for _ in range(2):
        client.post(
            "/api/stats/record",
            headers=h_beta,
            json={
                "category_id": "cities",
                "mode": "classic",
                "target_name": "Москва",
                "won": False,
                "steps_count": 5,
            },
        )

    # Gamma: 3 classic wins on 1 item (100% win_rate, lowest XP & casebook=1)
    for _ in range(3):
        client.post(
            "/api/stats/record",
            headers=h_gamma,
            json={
                "category_id": "names",
                "mode": "classic",
                "target_name": "Иван",
                "item_id": 11,
                "won": True,
                "steps_count": 5,
            },
        )

    # 1) Sort by XP (authenticated as Gamma, limit=1 so Gamma is outside top-1 entries!)
    lb_xp = client.get("/api/leaderboard?sort_by=xp&limit=1", headers=h_gamma).json()
    assert lb_xp["total_detectives"] == 3
    assert len(lb_xp["entries"]) == 1
    assert lb_xp["entries"][0]["username"] == "alpha_det"
    assert lb_xp["entries"][0]["rank_position"] == 1
    assert lb_xp["entries"][0]["is_current_user"] is False
    assert lb_xp["current_user_entry"] is not None
    assert lb_xp["current_user_entry"]["username"] == "gamma_det"
    assert lb_xp["current_user_entry"]["is_current_user"] is True
    assert lb_xp["current_user_entry"]["rank_position"] == 3

    # 2) Sort by Casebook
    lb_cb = client.get("/api/leaderboard?sort_by=casebook", headers=h_beta).json()
    assert [e["username"] for e in lb_cb["entries"]] == ["beta_det", "alpha_det", "gamma_det"]
    assert lb_cb["entries"][0]["casebook_count"] == 5
    assert lb_cb["entries"][0]["is_current_user"] is True

    # 3) Sort by Win Rate (Gamma 100% > Alpha 80% > Beta 71.4%)
    lb_wr = client.get("/api/leaderboard?sort_by=win_rate").json()
    assert [e["username"] for e in lb_wr["entries"]] == ["gamma_det", "alpha_det", "beta_det"]
    assert lb_wr["entries"][0]["win_rate"] == 100.0
    assert lb_wr["current_user_entry"] is None
