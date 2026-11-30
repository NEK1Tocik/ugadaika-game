from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_categories_and_items_endpoints() -> None:
    res = client.get("/api/categories")
    assert res.status_code == 200
    payload = res.json()
    assert len(payload["categories"]) == 3
    assert len(payload["modes"]) == 3
    assert all(cat["items_count"] == 31 for cat in payload["categories"])

    items_res = client.get("/api/categories/animals/items")
    assert items_res.status_code == 200
    items_payload = items_res.json()
    assert items_payload["category_id"] == "animals"
    assert len(items_payload["items"]) == 31

    missing_res = client.get("/api/categories/unknown_cat/items")
    assert missing_res.status_code == 404


def test_classic_api_flow() -> None:
    cards_res = client.get("/api/games/classic/cities/cards")
    assert cards_res.status_code == 200
    cards = cards_res.json()["cards"]
    assert len(cards) == 5

    # Guess item #5 (16=F, 8=F, 4=T, 2=F, 1=T)
    guess_res = client.post(
        "/api/games/classic/guess",
        json={"category_id": "cities", "answers": [False, False, True, False, True]},
    )
    assert guess_res.status_code == 200
    assert guess_res.json()["guessed_number"] == 5
    assert guess_res.json()["item"]["id"] == 5

    zero_res = client.post(
        "/api/games/classic/guess",
        json={"category_id": "cities", "answers": [False, False, False, False, False]},
    )
    assert zero_res.status_code == 400


def test_detective_api_flow() -> None:
    start_res = client.post("/api/games/detective/start", json={"category_id": "animals"})
    assert start_res.status_code == 200
    state = start_res.json()
    session_id = state["session_id"]

    # Answer "unknown" once, then answer consistently for whatever trait appears
    ans_res = client.post(
        f"/api/games/detective/{session_id}/answer",
        json={"answer": "unknown"},
    )
    assert ans_res.status_code == 200
    assert ans_res.json()["remaining_count"] == 31

    # Missing session returns 404
    missing = client.post(
        "/api/games/detective/nonexistent-id/answer",
        json={"answer": "yes"},
    )
    assert missing.status_code == 404


def test_hints_api_flow() -> None:
    start_res = client.post("/api/games/hints/start", json={"category_id": "names"})
    assert start_res.status_code == 200
    state = start_res.json()
    session_id = state["session_id"]
    assert len(state["hints_revealed"]) == 1

    hint_res = client.post(f"/api/games/hints/{session_id}/next-hint")
    assert hint_res.status_code == 200
    assert len(hint_res.json()["hints_revealed"]) == 2

    guess_res = client.post(
        f"/api/games/hints/{session_id}/guess",
        json={"guess": "НесуществующееИмя123"},
    )
    assert guess_res.status_code == 200
    assert guess_res.json()["is_correct"] is False

    give_up_res = client.post(f"/api/games/hints/{session_id}/give-up")
    assert give_up_res.status_code == 200
    assert give_up_res.json()["status"] == "lost"
    assert give_up_res.json()["revealed_item"]["interesting_fact"]
