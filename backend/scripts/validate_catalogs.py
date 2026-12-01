"""Validate all category JSON catalogs and matching SVG illustrations."""

from __future__ import annotations

import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT_DIR / "backend" / "app" / "data"
ILLUSTRATIONS_DIR = ROOT_DIR / "frontend" / "public" / "illustrations"


def validate_all() -> tuple[bool, list[str]]:
    """Run all catalog and illustration integrity checks."""
    errors: list[str] = []
    json_files = sorted(DATA_DIR.glob("*.json"))

    if not json_files:
        return False, [f"Не найдены JSON-каталоги в {DATA_DIR}"]

    print(f"Проверка каталогов в {DATA_DIR}")
    print("-" * 60)

    for json_path in json_files:
        try:
            raw = json.loads(json_path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"[{json_path.name}] Ошибка чтения JSON: {exc}")
            continue

        cat_id = str(raw.get("id", "")).strip()
        title = str(raw.get("title", "")).strip()
        questions = raw.get("questions", {})
        items = raw.get("items", [])

        if not cat_id or not title:
            errors.append(f"[{json_path.name}] Отсутствует id или title категории.")
            continue

        if len(items) < 31:
            errors.append(
                f"[{cat_id}] Ожидается минимум 31 объект, найдено: {len(items)}"
            )

        seen_ids: set[int] = set()
        seen_vectors: dict[tuple[tuple[str, bool], ...], str] = {}
        question_keys = set(questions.keys())
        svg_ok = 0

        for item in items:
            item_id = item.get("id")
            name = str(item.get("name", "")).strip()

            if not isinstance(item_id, int) or item_id < 1:
                errors.append(f"[{cat_id}] Некорректный ID у объекта '{name}': {item_id}")
                continue

            if item_id in seen_ids:
                errors.append(f"[{cat_id}] Дублирующийся ID {item_id}")
            seen_ids.add(item_id)

            for field in ("name", "description", "interesting_fact", "emoji"):
                if not str(item.get(field, "")).strip():
                    errors.append(f"[{cat_id} #{item_id}] Пустое поле '{field}'")

            hints = item.get("hints", [])
            if len(hints) != 4 or any(not str(h).strip() for h in hints):
                errors.append(
                    f"[{cat_id} #{item_id} {name}] Должно быть ровно 4 непустые подсказки"
                )

            traits = item.get("traits", {})
            if set(traits.keys()) != question_keys:
                errors.append(
                    f"[{cat_id} #{item_id} {name}] Ключи traits не совпадают с questions"
                )
            else:
                vector = tuple(sorted((k, bool(v)) for k, v in traits.items()))
                if vector in seen_vectors:
                    errors.append(
                        f"[{cat_id}] Дубликат вектора traits: "
                        f"'{name}' совпадает с '{seen_vectors[vector]}'"
                    )
                else:
                    seen_vectors[vector] = name

            svg_path = ILLUSTRATIONS_DIR / cat_id / f"{item_id}.svg"
            if not svg_path.exists():
                errors.append(f"[{cat_id} #{item_id} {name}] Не найден SVG: {svg_path}")
            else:
                try:
                    ET.fromstring(svg_path.read_text(encoding="utf-8"))
                    svg_ok += 1
                except ET.ParseError as exc:
                    errors.append(
                        f"[{cat_id} #{item_id} {name}] Некорректный XML в SVG: {exc}"
                    )

        status_mark = "OK" if len(items) >= 31 and svg_ok == len(items) else "WARN"
        print(
            f"  [{status_mark}] {title} ({cat_id}): "
            f"объектов={len(items)}, уникальных векторов={len(seen_vectors)}, SVG={svg_ok}/{len(items)}"
        )

    print("-" * 60)
    return len(errors) == 0, errors


def main() -> int:
    ok, errors = validate_all()
    if ok:
        print("ИТОГ: Все каталоги и SVG-иллюстрации прошли проверку успешно.")
        return 0

    print("ОШИБКИ ВАЛИДАЦИИ:")
    for err in errors:
        print(f"  - {err}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
