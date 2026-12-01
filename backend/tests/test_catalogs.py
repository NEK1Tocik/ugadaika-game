import xml.etree.ElementTree as ET
from pathlib import Path

from app.services.catalog_service import CatalogService

ILLUSTRATIONS_DIR = (
    Path(__file__).resolve().parent.parent.parent
    / "frontend"
    / "public"
    / "illustrations"
)


def test_all_three_categories_loaded() -> None:
    service = CatalogService()
    categories = service.list_categories()
    assert [cat.id for cat in categories] == ["animals", "cities", "names"]


def test_catalog_items_completeness_and_unique_trait_vectors() -> None:
    service = CatalogService()
    for catalog in service.list_categories():
        assert len(catalog.items) == 31, f"{catalog.id} must have exactly 31 items"
        assert [item.id for item in sorted(catalog.items, key=lambda x: x.id)] == list(
            range(1, 32)
        )

        question_keys = set(catalog.questions.keys())
        seen_vectors: dict[tuple[tuple[str, bool], ...], str] = {}

        for item in catalog.items:
            assert item.name.strip()
            assert item.description.strip()
            assert item.interesting_fact.strip()
            assert item.emoji.strip()
            assert item.image_url == f"/illustrations/{catalog.id}/{item.id}.svg"

            svg_file = ILLUSTRATIONS_DIR / catalog.id / f"{item.id}.svg"
            assert svg_file.exists(), f"Missing SVG file: {svg_file}"
            ET.fromstring(svg_file.read_text(encoding="utf-8"))

            assert len(item.hints) == 4
            assert all(h.strip() for h in item.hints)
            assert set(item.traits.keys()) == question_keys

            vector = tuple(sorted(item.traits.items()))
            assert vector not in seen_vectors, (
                f"Duplicate trait vector in '{catalog.id}': "
                f"'{item.name}' matches '{seen_vectors[vector]}'"
            )
            seen_vectors[vector] = item.name
