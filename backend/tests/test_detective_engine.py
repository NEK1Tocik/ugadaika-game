import pytest

from app.engines.detective_engine import DetectiveEngine
from app.services.catalog_service import CatalogService


def _all_items_params() -> list[tuple[str, int, str]]:
    service = CatalogService()
    params: list[tuple[str, int, str]] = []
    for cat in service.list_categories():
        for item in cat.items:
            params.append((cat.id, item.id, item.name))
    return params


ALL_ITEMS = _all_items_params()


@pytest.mark.parametrize("category_id,item_id,item_name", ALL_ITEMS)
def test_detective_guesses_every_single_item(
    category_id: str, item_id: int, item_name: str
) -> None:
    service = CatalogService()
    engine = DetectiveEngine(service)
    catalog = service.get_category(category_id)
    target = next(item for item in catalog.items if item.id == item_id)

    state = engine.start_session(category_id)
    steps = 0
    while state.status == "question":
        assert state.question is not None
        answer = "yes" if target.traits[state.question.trait_key] else "no"
        state = engine.answer_question(state.session_id, answer)
        steps += 1
        assert steps <= len(catalog.questions)

    assert state.status == "guess", (
        f"Expected guess for {category_id}:{item_name}, got {state.status}"
    )
    assert state.guess_item is not None
    assert state.guess_item.id == item_id

    final_state = engine.confirm_guess(state.session_id, True)
    assert final_state.status == "won"
    assert final_state.detective_mood == "celebrating"
    assert final_state.guess_item is not None
    assert final_state.guess_item.id == item_id


def test_detective_unknown_answer_preserves_candidates() -> None:
    service = CatalogService()
    engine = DetectiveEngine(service)

    state = engine.start_session("animals")
    initial_remaining = state.remaining_count
    first_trait = state.question.trait_key if state.question else None

    next_state = engine.answer_question(state.session_id, "unknown")
    assert next_state.status == "question"
    assert next_state.remaining_count == initial_remaining
    assert next_state.question is not None
    assert next_state.question.trait_key != first_trait


def test_detective_reject_guess_continues_search() -> None:
    service = CatalogService()
    engine = DetectiveEngine(service)
    catalog = service.get_category("names")

    # Follow traits for "Александр" until a guess, then reject it!
    target = next(item for item in catalog.items if item.name == "Александр")
    state = engine.start_session("names")
    while state.status == "question":
        assert state.question is not None
        # Answer "unknown" on the very last distinguishing trait or answer all truthfully then reject
        ans = "yes" if target.traits[state.question.trait_key] else "no"
        state = engine.answer_question(state.session_id, ans)

    assert state.status == "guess"
    assert state.guess_item is not None

    # Rejecting when only 1 candidate remained leads to contradiction cleanly
    rejected_only = engine.confirm_guess(state.session_id, False)
    assert rejected_only.status == "contradiction"
    assert rejected_only.detective_mood == "confused"

    # Now test rejecting when multiple candidates remain (using "unknown" to keep >=2 candidates)
    state2 = engine.start_session("names")
    for _ in range(len(catalog.questions)):
        if state2.status != "question":
            break
        state2 = engine.answer_question(state2.session_id, "unknown")

    assert state2.status == "guess"
    assert state2.remaining_count == 31
    first_guess_id = state2.guess_item.id if state2.guess_item else None

    after_reject = engine.confirm_guess(state2.session_id, False)
    assert after_reject.status == "guess"
    assert after_reject.remaining_count == 30
    assert after_reject.detective_mood == "surprised"
    assert after_reject.guess_item is not None
    assert after_reject.guess_item.id != first_guess_id


def test_detective_contradiction_handling() -> None:
    service = CatalogService()
    engine = DetectiveEngine(service)
    catalog = service.get_category("cities")

    # Force contradiction by answering "yes" to mutually exclusive country traits if asked,
    # or systematically pick the opposite of the sole remaining candidate when 1 would remain:
    # Specifically, answer "yes" to every question; no city in cities.json has ALL traits True.
    state = engine.start_session("cities")
    while state.status == "question":
        state = engine.answer_question(state.session_id, "yes")

    if state.status == "guess":
        state = engine.confirm_guess(state.session_id, False)

    assert state.status == "contradiction"
    assert state.remaining_count == 0
    assert state.detective_mood == "confused"
    assert "противореч" in state.detective_message.lower() or "не осталось" in state.detective_message.lower()
