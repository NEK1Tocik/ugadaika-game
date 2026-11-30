import json
from pathlib import Path

from app.models.catalog import (
    CategoryCatalog,
    CategoryItemSummary,
    CategorySummary,
    ModeRuleInfo,
)


class CategoryNotFoundError(KeyError):
    """Raised when a requested category ID does not exist."""


DEFAULT_DATA_DIR = Path(__file__).resolve().parent.parent / "data"

GAME_MODES: list[ModeRuleInfo] = [
    ModeRuleInfo(
        id="classic",
        title="Классический",
        subtitle="5 бинарных карточек",
        description="Загадайте любой объект из списка и отвечайте «Да» или «Нет» на 5 числовых карточек.",
        rules=[
            "Выберите категорию и запомните номер любого объекта (от 1 до 31).",
            "Просмотрите 5 карточек с весами 16, 8, 4, 2 и 1.",
            "На каждой карточке отметьте, есть ли на ней ваш загаданный объект.",
            "Детектив сложит веса выбранных карточек и безошибочно назовёт объект.",
        ],
    ),
    ModeRuleInfo(
        id="detective",
        title="Детектив",
        subtitle="Умный расследователь",
        description="Детектив задаёт оптимальные вопросы, реагирует на ваши ответы и сужает круг подозреваемых.",
        rules=[
            "Загадайте объект из выбранной категории (его даже не нужно выбирать в интерфейсе).",
            "Отвечайте на вопросы детектива: «Да», «Нет» или «Не знаю».",
            "Ответ «Не знаю» пропускает вопрос, не исключая подходящие варианты.",
            "Когда детектив сделает догадку, подтвердите её или отправьте его искать дальше.",
        ],
    ),
    ModeRuleInfo(
        id="hints",
        title="Угадай по подсказкам",
        subtitle="Обратная игра",
        description="Теперь объект загадывает сам детектив — попробуйте отгадать его за минимум подсказок.",
        rules=[
            "Детектив случайным образом загадывает объект из выбранной категории.",
            "Сначала открывается первая общая подсказка.",
            "Вводите свой вариант ответа или открывайте следующие подсказки (всего до 4).",
            "Если зайдёте в тупик, всегда можно сдаться и узнать правильный ответ и факт.",
        ],
    ),
]


class CatalogService:
    """Loads, validates, and caches category catalogs from JSON files."""

    def __init__(self, data_dir: Path | None = None) -> None:
        self._data_dir = data_dir or DEFAULT_DATA_DIR
        self._cache: dict[str, CategoryCatalog] = {}
        self.reload()

    def reload(self) -> None:
        """Scan data directory for *.json files, validate, and rebuild cache."""
        loaded: dict[str, CategoryCatalog] = {}
        if not self._data_dir.exists():
            self._cache = {}
            return

        for json_path in sorted(self._data_dir.glob("*.json")):
            raw = json.loads(json_path.read_text(encoding="utf-8"))
            catalog = CategoryCatalog.model_validate(raw)
            if catalog.id in loaded:
                raise ValueError(f"Duplicate category id '{catalog.id}' in {json_path.name}.")
            loaded[catalog.id] = catalog

        self._cache = loaded

    def list_categories(self) -> list[CategoryCatalog]:
        """Return all cached category catalogs sorted by id."""
        preferred_order = {"animals": 0, "cities": 1, "names": 2}
        return sorted(
            self._cache.values(),
            key=lambda cat: (preferred_order.get(cat.id, 99), cat.title),
        )

    def list_category_summaries(self) -> list[CategorySummary]:
        """Return lightweight metadata summaries for all categories."""
        return [
            CategorySummary(
                id=cat.id,
                title=cat.title,
                description=cat.description,
                icon=cat.icon,
                accent_color=cat.accent_color,
                items_count=len(cat.items),
            )
            for cat in self.list_categories()
        ]

    def get_category(self, category_id: str) -> CategoryCatalog:
        """Return full catalog by category_id or raise CategoryNotFoundError."""
        if category_id not in self._cache:
            raise CategoryNotFoundError(f"Категория '{category_id}' не найдена.")
        return self._cache[category_id]

    def get_category_items(self, category_id: str) -> list[CategoryItemSummary]:
        """Return ordered lightweight items for a given category."""
        catalog = self.get_category(category_id)
        return [
            CategoryItemSummary(id=item.id, name=item.name, emoji=item.emoji)
            for item in sorted(catalog.items, key=lambda x: x.id)
        ]

    def get_modes_info(self) -> list[ModeRuleInfo]:
        """Return static rule descriptions for the 3 game modes."""
        return GAME_MODES
