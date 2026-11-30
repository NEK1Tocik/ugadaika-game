import pytest

from app.engines.classic_engine import ClassicEngine, ClassicEngineError
from app.services.catalog_service import CatalogService


@pytest.mark.parametrize("category_id", ["animals", "cities", "names"])
def test_classic_cards_and_all_31_numbers(category_id: str) -> None:
    service = CatalogService()
    engine = ClassicEngine(service)

    cards_response = engine.get_cards(category_id)
    assert len(cards_response.cards) == 5
    assert [card.weight for card in cards_response.cards] == [16, 8, 4, 2, 1]

    for target_id in range(1, 32):
        answers = [
            any(item.id == target_id for item in card.items)
            for card in cards_response.cards
        ]
        result = engine.guess(category_id, answers)
        assert result.guessed_number == target_id
        assert result.item.id == target_id
        assert result.detective_mood == "celebrating"


def test_classic_all_no_answers_raises_error() -> None:
    service = CatalogService()
    engine = ClassicEngine(service)

    with pytest.raises(ClassicEngineError, match="равен 0"):
        engine.guess("animals", [False, False, False, False, False])


def test_classic_invalid_answers_length_raises_error() -> None:
    service = CatalogService()
    engine = ClassicEngine(service)

    with pytest.raises(ClassicEngineError, match="ровно 5"):
        engine.guess("animals", [True, False])
