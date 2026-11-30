from app.engines.hints_engine import HintsEngine
from app.services.catalog_service import CatalogService


def test_hints_guess_normalization_yo_and_case() -> None:
    service = CatalogService()
    engine = HintsEngine(service)

    # Item 4 in names.json is "Артём" (also has alias "артем", "тёма")
    state = engine.start_session("names", item_id=4)
    assert state.status == "playing"
    assert len(state.hints_revealed) == 1
    assert state.total_hints == 4

    wrong = engine.submit_guess(state.session_id, "Иван")
    assert wrong.status == "playing"
    assert wrong.is_correct is False
    assert wrong.attempts_count == 1
    assert wrong.revealed_item is None

    # Test lowercase + extra spaces + е instead of ё
    won = engine.submit_guess(state.session_id, "  артем  ")
    assert won.status == "won"
    assert won.is_correct is True
    assert won.attempts_count == 2
    assert won.detective_mood == "celebrating"
    assert won.revealed_item is not None
    assert won.revealed_item.name == "Артём"


def test_hints_next_hint_progression_and_cap() -> None:
    service = CatalogService()
    engine = HintsEngine(service)

    state = engine.start_session("animals", item_id=1)
    assert len(state.hints_revealed) == 1

    state = engine.next_hint(state.session_id)
    assert len(state.hints_revealed) == 2

    state = engine.next_hint(state.session_id)
    assert len(state.hints_revealed) == 3

    state = engine.next_hint(state.session_id)
    assert len(state.hints_revealed) == 4

    # Asking beyond 4 does not overflow
    state = engine.next_hint(state.session_id)
    assert len(state.hints_revealed) == 4


def test_hints_give_up_reveals_item_and_fact() -> None:
    service = CatalogService()
    engine = HintsEngine(service)

    state = engine.start_session("cities", item_id=1)
    lost = engine.give_up(state.session_id)

    assert lost.status == "lost"
    assert lost.revealed_item is not None
    assert lost.revealed_item.name == "Москва"
    assert lost.revealed_item.interesting_fact
