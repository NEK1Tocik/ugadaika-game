from app.models.catalog import CategoryItemSummary
from app.models.game import (
    BinaryCard,
    ClassicCardsResponse,
    ClassicGuessResponse,
    ClassicXRayCard,
    ClassicXRayTrace,
)
from app.services.catalog_service import CatalogService


class ClassicEngineError(ValueError):
    """Raised when Classic mode input cannot be resolved to a valid item."""


class ClassicEngine:
    """Binary-card guessing engine using bit weights 16, 8, 4, 2, 1."""

    WEIGHTS: tuple[int, ...] = (16, 8, 4, 2, 1)

    def __init__(self, catalog_service: CatalogService) -> None:
        self._catalog_service = catalog_service

    def get_cards(self, category_id: str) -> ClassicCardsResponse:
        """Generate 5 binary cards for the requested category."""
        catalog = self._catalog_service.get_category(category_id)
        sorted_items = sorted(catalog.items, key=lambda item: item.id)

        cards: list[BinaryCard] = []
        for card_index, weight in enumerate(self.WEIGHTS):
            card_items = [
                CategoryItemSummary(id=item.id, name=item.name, emoji=item.emoji)
                for item in sorted_items
                if (item.id & weight) != 0
            ]
            cards.append(
                BinaryCard(
                    card_index=card_index,
                    weight=weight,
                    title=f"Карточка №{card_index + 1}",
                    items=card_items,
                )
            )

        return ClassicCardsResponse(
            category_id=catalog.id,
            category_title=catalog.title,
            cards=cards,
        )

    def guess(self, category_id: str, answers: list[bool]) -> ClassicGuessResponse:
        """Resolve the hidden item from 5 boolean card responses."""
        if len(answers) != len(self.WEIGHTS):
            raise ClassicEngineError(
                f"Ожидается ровно {len(self.WEIGHTS)} ответов (получено {len(answers)})."
            )

        catalog = self._catalog_service.get_category(category_id)
        guessed_number = sum(
            weight for weight, included in zip(self.WEIGHTS, answers) if included
        )

        if guessed_number == 0:
            raise ClassicEngineError(
                "Вы ответили «Нет» на все 5 карточек — итоговый номер равен 0, "
                "а нумерация объектов начинается с 1."
            )

        item_by_id = {item.id: item for item in catalog.items}
        if guessed_number not in item_by_id:
            raise ClassicEngineError(
                f"Объект с номером {guessed_number} отсутствует в категории «{catalog.title}»."
            )

        item = item_by_id[guessed_number]
        cards_trace: list[ClassicXRayCard] = []
        terms: list[str] = []
        for idx, (weight, included) in enumerate(zip(self.WEIGHTS, answers), start=1):
            val = weight if included else 0
            cards_trace.append(
                ClassicXRayCard(
                    card_index=idx,
                    weight=weight,
                    answer=included,
                    contributed_value=val,
                )
            )
            terms.append(str(val))

        xray_trace = ClassicXRayTrace(
            target_id=guessed_number,
            binary_representation="".join("1" if inc else "0" for inc in answers),
            formula=f"{' + '.join(terms)} = {guessed_number}",
            cards=cards_trace,
        )
        return ClassicGuessResponse(
            guessed_number=guessed_number,
            item=item,
            detective_mood="celebrating",
            detective_message=(
                f"Элементарно! Сумма двоичных весов равна {guessed_number} — "
                f"вы загадали «{item.name}»!"
            ),
            xray_trace=xray_trace,
        )
