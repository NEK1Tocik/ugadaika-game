"""Generate 93 custom vector SVG postcard/poster illustrations from JSON catalogs."""

from __future__ import annotations

import json
from pathlib import Path
from xml.sax.saxutils import escape

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT_DIR / "backend" / "app" / "data"
OUTPUT_DIR = ROOT_DIR / "frontend" / "public" / "illustrations"

FONT_STACK = "'Rubik', 'Onest', system-ui, -apple-system, sans-serif"


def _animal_tag(traits: dict[str, bool]) -> str:
    parts: list[str] = []
    if traits.get("lives_in_ocean"):
        parts.append("Океан")
    elif traits.get("lives_in_polar"):
        parts.append("Арктика / Полюс")
    elif traits.get("lives_in_africa"):
        parts.append("Африка")
    elif traits.get("is_domestic"):
        parts.append("Домашнее")
    elif traits.get("lives_in_russian_forest"):
        parts.append("Лес")
    else:
        parts.append("Дикая природа")

    if traits.get("can_fly"):
        parts.append("Летает")
    elif traits.get("is_bird"):
        parts.append("Птица")
    elif traits.get("is_mammal"):
        parts.append("Млекопитающее")
    elif traits.get("is_cold_blooded"):
        parts.append("Хладнокровное")

    return " · ".join(parts[:2])


def _render_animal_svg(item: dict) -> str:
    item_id = int(item["id"])
    emoji = escape(str(item["emoji"]))
    traits: dict[str, bool] = item["traits"]
    tag = escape(_animal_tag(traits))

    if traits.get("lives_in_ocean"):
        bg = "#D7F3FA"
        band_color = "#0EA5E9"
        accent = "#0369A1"
        scene = """
  <rect x="16" y="185" width="448" height="99" rx="14" fill="#38BDF8" opacity="0.35"/>
  <path d="M 16 196 Q 80 176 144 196 T 272 196 T 400 196 T 464 196 L 464 284 L 16 284 Z" fill="#0EA5E9" opacity="0.45"/>
  <path d="M 16 218 Q 95 200 175 218 T 335 218 T 464 218 L 464 284 L 16 284 Z" fill="#0284C7" opacity="0.45"/>
  <circle cx="88" cy="112" r="10" fill="#FFFFFF" opacity="0.7" stroke="#0369A1" stroke-width="2"/>
  <circle cx="112" cy="86" r="6" fill="#FFFFFF" opacity="0.7" stroke="#0369A1" stroke-width="2"/>
  <circle cx="388" cy="108" r="12" fill="#FFFFFF" opacity="0.7" stroke="#0369A1" stroke-width="2"/>
  <circle cx="364" cy="78" r="6" fill="#FFFFFF" opacity="0.7" stroke="#0369A1" stroke-width="2"/>
"""
    elif traits.get("lives_in_polar"):
        bg = "#E8F4FC"
        band_color = "#2563EB"
        accent = "#1E40AF"
        scene = """
  <polygon points="16,232 95,128 175,232" fill="#BAE6FD" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="315,232 395,116 464,232" fill="#93C5FD" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 16 226 Q 130 206 240 222 T 464 218 L 464 284 L 16 284 Z" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <circle cx="390" cy="64" r="22" fill="#FDE68A" stroke="#1E2430" stroke-width="2.5"/>
"""
    elif traits.get("can_fly"):
        bg = "#E0F2FE"
        band_color = "#0284C7"
        accent = "#0369A1"
        scene = """
  <circle cx="395" cy="68" r="28" fill="#FBBF24" stroke="#1E2430" stroke-width="2.5"/>
  <g fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5">
    <path d="M 48 112 Q 48 92 70 92 Q 80 76 102 82 Q 124 84 126 106 Q 140 108 138 122 L 46 122 Z"/>
    <path d="M 332 146 Q 332 130 352 130 Q 362 116 382 122 Q 398 124 400 142 L 330 142 Z"/>
  </g>
  <path d="M 16 238 Q 140 212 250 232 T 464 224 L 464 284 L 16 284 Z" fill="#A7F3D0" stroke="#1E2430" stroke-width="2.5"/>
"""
    elif traits.get("lives_in_africa"):
        bg = "#FEF3C7"
        band_color = "#D97706"
        accent = "#B45309"
        scene = """
  <circle cx="388" cy="78" r="34" fill="#FF6B4A" opacity="0.88" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 16 210 Q 120 176 240 202 T 464 196 L 464 284 L 16 284 Z" fill="#F59E0B" opacity="0.42"/>
  <path d="M 16 234 Q 150 215 290 234 T 464 228 L 464 284 L 16 284 Z" fill="#D97706" opacity="0.5"/>
  <line x1="78" y1="226" x2="78" y2="148" stroke="#1E2430" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="78" cy="144" rx="40" ry="12" fill="#10B981" stroke="#1E2430" stroke-width="2.5"/>
"""
    elif traits.get("is_domestic"):
        bg = "#FFF0DF"
        band_color = "#FF6B4A"
        accent = "#C94326"
        scene = """
  <rect x="40" y="138" width="96" height="92" rx="10" fill="#FDE68A" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="30,144 88,96 146,144" fill="#FF6B4A" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="74" y="176" width="28" height="54" rx="4" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="348" y="128" width="84" height="84" rx="12" fill="#E0F2FE" stroke="#1E2430" stroke-width="2.5"/>
  <line x1="390" y1="128" x2="390" y2="212" stroke="#1E2430" stroke-width="2.5"/>
  <line x1="348" y1="170" x2="432" y2="170" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="16" y="226" width="448" height="58" fill="#FDBA74" opacity="0.45"/>
"""
    else:
        bg = "#ECFDF5"
        band_color = "#10B981"
        accent = "#047857"
        scene = """
  <polygon points="44,232 82,134 120,232" fill="#34D399" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="94,232 128,154 162,232" fill="#10B981" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="330,232 374,128 418,232" fill="#34D399" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="384,232 420,152 456,232" fill="#059669" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 16 228 Q 140 212 260 228 T 464 224 L 464 284 L 16 284 Z" fill="#A7F3D0" stroke="#1E2430" stroke-width="2.5"/>
"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" width="480" height="300">
  <rect x="8" y="8" width="464" height="284" rx="22" fill="{bg}" stroke="#1E2430" stroke-width="4"/>
  <clipPath id="card-clip-{item_id}">
    <rect x="12" y="12" width="456" height="276" rx="18"/>
  </clipPath>
  <g clip-path="url(#card-clip-{item_id})">
    {scene}
  </g>
  <rect x="12" y="12" width="456" height="276" rx="18" fill="none" stroke="#1E2430" stroke-width="2.5"/>

  <!-- Штамп ДОСЬЕ -->
  <g transform="translate(24, 24) rotate(-3)">
    <rect x="0" y="0" width="132" height="32" rx="8" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
    <text x="66" y="21" text-anchor="middle" font-family="{FONT_STACK}" font-size="13" font-weight="800" fill="{accent}">ДОСЬЕ №{item_id:02d}</text>
  </g>

  <!-- Центральный медальон -->
  <circle cx="240" cy="146" r="70" fill="#1E2430" opacity="0.14"/>
  <circle cx="240" cy="140" r="70" fill="#FFFFFF" stroke="#1E2430" stroke-width="4"/>
  <circle cx="240" cy="140" r="59" fill="none" stroke="{band_color}" stroke-width="3" stroke-dasharray="6 5"/>
  <text x="240" y="162" text-anchor="middle" font-size="68">{emoji}</text>

  <!-- Нижний ярлык признака -->
  <rect x="115" y="242" width="250" height="34" rx="10" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <text x="240" y="264" text-anchor="middle" font-family="{FONT_STACK}" font-size="14" font-weight="700" fill="#1E2430">{tag}</text>
</svg>
"""


def _city_silhouette(traits: dict[str, bool]) -> tuple[str, str, str]:
    if traits.get("on_coast"):
        sky = "#E0F2FE"
        accent = "#0284C7"
        art = """
  <circle cx="110" cy="108" r="24" fill="#FBBF24" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="344,198 354,94 374,94 384,198" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="350" y="82" width="28" height="14" rx="4" fill="#FF6B4A" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="378,89 456,64 456,114" fill="#FDE68A" opacity="0.55"/>
  <rect x="150" y="138" width="42" height="60" fill="#93C5FD" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="196" y="114" width="48" height="84" fill="#60A5FA" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="248" y="146" width="38" height="52" fill="#BAE6FD" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 24 198 Q 92 182 160 198 T 296 198 T 456 198 L 456 232 L 24 232 Z" fill="#0EA5E9" opacity="0.55"/>
  <path d="M 24 210 Q 100 198 180 210 T 340 210 T 456 210" fill="none" stroke="#1E2430" stroke-width="2.5"/>
"""
    elif traits.get("in_asia") or traits.get("in_japan"):
        sky = "#FFF1E6"
        accent = "#EA580C"
        art = """
  <circle cx="240" cy="128" r="52" fill="#FF6B4A" opacity="0.26" stroke="#FF6B4A" stroke-width="2.5"/>
  <rect x="116" y="140" width="52" height="72" fill="#FDBA74" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 104 142 Q 142 118 180 142 Z" fill="#EA580C" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="218" y="96" width="44" height="116" fill="#93C5FD" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="232,96 240,62 248,96" fill="#F59E0B" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="304" y="132" width="60" height="80" fill="#FED7AA" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 292 134 Q 334 112 376 134 Z" fill="#EA580C" stroke="#1E2430" stroke-width="2.5"/>
  <line x1="24" y1="212" x2="456" y2="212" stroke="#1E2430" stroke-width="3"/>
"""
    elif traits.get("in_europe") or traits.get("in_russia"):
        sky = "#EEF2FF"
        accent = "#2563EB"
        art = """
  <rect x="92" y="144" width="54" height="68" fill="#BFDBFE" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="92,144 119,108 146,144" fill="#2563EB" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="202" y="122" width="76" height="90" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <path d="M 210 122 A 30 30 0 0 1 270 122 Z" fill="#F59E0B" stroke="#1E2430" stroke-width="2.5"/>
  <line x1="240" y1="92" x2="240" y2="70" stroke="#1E2430" stroke-width="3"/>
  <rect x="314" y="136" width="52" height="76" fill="#93C5FD" stroke="#1E2430" stroke-width="2.5"/>
  <polygon points="314,136 340,94 366,136" fill="#1D4ED8" stroke="#1E2430" stroke-width="2.5"/>
  <line x1="24" y1="212" x2="456" y2="212" stroke="#1E2430" stroke-width="3"/>
"""
    else:
        sky = "#FEF9C3"
        accent = "#0EA5E9"
        art = """
  <rect x="96" y="124" width="48" height="88" fill="#BAE6FD" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="156" y="88" width="54" height="124" fill="#60A5FA" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="224" y="108" width="60" height="104" fill="#93C5FD" stroke="#1E2430" stroke-width="2.5"/>
  <rect x="298" y="136" width="54" height="76" fill="#FDE68A" stroke="#1E2430" stroke-width="2.5"/>
  <line x1="24" y1="212" x2="456" y2="212" stroke="#1E2430" stroke-width="3"/>
"""
    return sky, accent, art


def _render_city_svg(item: dict) -> str:
    item_id = int(item["id"])
    name = str(item["name"])
    emoji = escape(str(item["emoji"]))
    traits: dict[str, bool] = item["traits"]
    sky, accent, art = _city_silhouette(traits)

    name_size = 20 if len(name) <= 10 else 17 if len(name) <= 14 else 14
    escaped_name = escape(name.upper())

    capital_seal = ""
    if traits.get("is_capital"):
        capital_seal = f"""
  <g transform="translate(24, 24)">
    <rect x="0" y="0" width="118" height="32" rx="8" fill="#F59E0B" stroke="#1E2430" stroke-width="2.5"/>
    <polygon points="18,8 20.5,13.5 26.5,14 22,18 23.5,24 18,20.8 12.5,24 14,18 9.5,14 15.5,13.5" fill="#1E2430"/>
    <text x="71" y="21" text-anchor="middle" font-family="{FONT_STACK}" font-size="12" font-weight="800" fill="#1E2430">СТОЛИЦА</text>
  </g>
"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" width="480" height="300">
  <!-- Внешняя рамка почтовой марки / открытки -->
  <rect x="8" y="8" width="464" height="284" rx="20" fill="#FFFDF7" stroke="#1E2430" stroke-width="4"/>
  <rect x="18" y="18" width="444" height="264" rx="14" fill="{sky}" stroke="#1E2430" stroke-width="2.5" stroke-dasharray="8 6"/>

  <clipPath id="city-clip-{item_id}">
    <rect x="20" y="20" width="440" height="260" rx="12"/>
  </clipPath>
  <g clip-path="url(#city-clip-{item_id})">
    {art}
  </g>

  {capital_seal}

  <!-- Почтовый штемпель -->
  <g transform="translate(414, 60)">
    <path d="M -52 -6 Q -42 -12 -32 -6 T -12 -6" fill="none" stroke="{accent}" stroke-width="2" opacity="0.7"/>
    <path d="M -52 4 Q -42 -2 -32 4 T -12 4" fill="none" stroke="{accent}" stroke-width="2" opacity="0.7"/>
    <circle cx="0" cy="0" r="28" fill="#FFFFFF" fill-opacity="0.88" stroke="#1E2430" stroke-width="2.5"/>
    <circle cx="0" cy="0" r="22" fill="none" stroke="{accent}" stroke-width="1.8" stroke-dasharray="3 3"/>
    <text x="0" y="5" text-anchor="middle" font-family="{FONT_STACK}" font-size="13" font-weight="800" fill="#1E2430">№{item_id:02d}</text>
  </g>

  <!-- Эмблема города -->
  <circle cx="240" cy="148" r="40" fill="#FFFFFF" stroke="#1E2430" stroke-width="3.5"/>
  <text x="240" y="162" text-anchor="middle" font-size="40">{emoji}</text>

  <!-- Почтовая плашка названия -->
  <rect x="92" y="226" width="296" height="44" rx="12" fill="#FFFFFF" stroke="#1E2430" stroke-width="3"/>
  <text x="240" y="255" text-anchor="middle" font-family="{FONT_STACK}" font-size="{name_size}" font-weight="800" fill="#1E2430">{escaped_name}</text>
</svg>
"""


def _render_name_svg(item: dict) -> str:
    item_id = int(item["id"])
    name = str(item["name"])
    emoji = escape(str(item["emoji"]))
    traits: dict[str, bool] = item["traits"]
    initial = escape(name[0].upper())

    is_female = traits.get("is_female", False)
    if is_female:
        bg = "#FFE8EC"
        card_accent = "#F43F5E"
        crest_bg = "#FFF1F2"
        badge_text = "Женское имя"
    else:
        bg = "#E6F4FE"
        card_accent = "#2563EB"
        crest_bg = "#EFF6FF"
        badge_text = "Мужское имя"

    start_type = "Гласная" if traits.get("starts_with_vowel") else "Согласная"
    subtitle = escape(f"{badge_text} · {len(name)} букв · {start_type}")

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" width="480" height="300">
  <rect x="8" y="8" width="464" height="284" rx="22" fill="{bg}" stroke="#1E2430" stroke-width="4"/>

  <!-- Геометрический фоновый орнамент -->
  <circle cx="64" cy="64" r="48" fill="none" stroke="{card_accent}" stroke-width="2" opacity="0.22"/>
  <circle cx="416" cy="236" r="56" fill="none" stroke="{card_accent}" stroke-width="2" opacity="0.22"/>
  <rect x="22" y="22" width="436" height="256" rx="16" fill="none" stroke="#1E2430" stroke-width="2.5"/>

  <!-- Номер карточки -->
  <rect x="34" y="34" width="68" height="28" rx="8" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <text x="68" y="53" text-anchor="middle" font-family="{FONT_STACK}" font-size="13" font-weight="800" fill="{card_accent}">№{item_id:02d}</text>

  <!-- Символ имени справа сверху -->
  <circle cx="426" cy="52" r="22" fill="#FFFFFF" stroke="#1E2430" stroke-width="2.5"/>
  <text x="426" y="60" text-anchor="middle" font-size="22">{emoji}</text>

  <!-- Центральная монограмма -->
  <rect x="172" y="58" width="136" height="136" rx="34" fill="#1E2430" opacity="0.14" transform="translate(0, 6)"/>
  <rect x="172" y="58" width="136" height="136" rx="34" fill="{crest_bg}" stroke="#1E2430" stroke-width="4"/>
  <rect x="182" y="68" width="116" height="116" rx="26" fill="none" stroke="{card_accent}" stroke-width="3" stroke-dasharray="6 4"/>
  <text x="240" y="154" text-anchor="middle" font-family="{FONT_STACK}" font-size="82" font-weight="800" fill="{card_accent}">{initial}</text>

  <!-- Типографская плашка -->
  <rect x="68" y="218" width="344" height="44" rx="12" fill="#FFFFFF" stroke="#1E2430" stroke-width="3"/>
  <text x="240" y="245" text-anchor="middle" font-family="{FONT_STACK}" font-size="15" font-weight="700" fill="#1E2430">{subtitle}</text>
</svg>
"""


RENDERERS = {
    "animals": _render_animal_svg,
    "cities": _render_city_svg,
    "names": _render_name_svg,
}


def generate_all() -> int:
    """Generate SVG illustrations for all JSON catalogs and return total count."""
    total_generated = 0
    for json_path in sorted(DATA_DIR.glob("*.json")):
        catalog = json.loads(json_path.read_text(encoding="utf-8"))
        category_id = str(catalog["id"])
        renderer = RENDERERS.get(category_id, _render_animal_svg)

        category_out_dir = OUTPUT_DIR / category_id
        category_out_dir.mkdir(parents=True, exist_ok=True)

        for item in catalog["items"]:
            item_id = int(item["id"])
            svg_content = renderer(item)
            (category_out_dir / f"{item_id}.svg").write_text(
                svg_content, encoding="utf-8"
            )
            total_generated += 1

    return total_generated


if __name__ == "__main__":
    count = generate_all()
    print(f"Generated {count} SVG illustrations in {OUTPUT_DIR}")
