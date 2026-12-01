import sqlite3
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from app.models.stats import (
    AchievementItem,
    CategoryStatsItem,
    ModeStatsItem,
    RecordGameRequest,
    RecordGameResponse,
    StatsSummary,
)
from app.services.catalog_service import CatalogService

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "ugadaika.db"


@dataclass(frozen=True)
class AchievementDef:
    id: str
    title: str
    description: str
    icon: str


ACHIEVEMENT_DEFINITIONS: tuple[AchievementDef, ...] = (
    AchievementDef(
        id="first_case",
        title="Первое дело",
        description="Сыграть первую партию в любом режиме.",
        icon="Award",
    ),
    AchievementDef(
        id="binary_master",
        title="Двоичный гений",
        description="Угадать объект в Классическом режиме.",
        icon="Binary",
    ),
    AchievementDef(
        id="true_detective",
        title="Настоящий детектив",
        description="Раскрыть дело в режиме Детектива.",
        icon="Search",
    ),
    AchievementDef(
        id="eagle_eye",
        title="Острый глаз",
        description="Угадать объект в режиме Подсказок с 1-й или 2-й подсказки.",
        icon="Eye",
    ),
    AchievementDef(
        id="zoologist",
        title="Главный зоолог",
        description="Успешно угадать 3 животных.",
        icon="PawPrint",
    ),
    AchievementDef(
        id="traveler",
        title="Кругосветка",
        description="Успешно угадать 3 города.",
        icon="MapPin",
    ),
    AchievementDef(
        id="names_expert",
        title="Филолог",
        description="Успешно угадать 3 имени.",
        icon="User",
    ),
    AchievementDef(
        id="win_streak_3",
        title="Серия сыщика",
        description="Одержать 3 победы подряд в любых режимах.",
        icon="Flame",
    ),
)

MODE_TITLES: dict[str, str] = {
    "classic": "Классический",
    "detective": "Детектив",
    "hints": "Угадай по подсказкам",
}


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _calc_win_rate(won: int, played: int) -> float:
    if played <= 0:
        return 0.0
    return round((won / played) * 100.0, 1)


class StorageService:
    """SQLite-backed persistence for game history, statistics, and achievements."""

    def __init__(
        self,
        catalog_service: CatalogService,
        db_path: Path | None = None,
    ) -> None:
        self._catalog_service = catalog_service
        self._db_path = db_path or DEFAULT_DB_PATH
        self._db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS game_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    category_id TEXT NOT NULL,
                    mode TEXT NOT NULL,
                    target_name TEXT NOT NULL,
                    won INTEGER NOT NULL,
                    steps_count INTEGER NOT NULL,
                    duration_seconds REAL NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS user_achievements (
                    achievement_id TEXT PRIMARY KEY,
                    unlocked_at TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def record_game(self, payload: RecordGameRequest) -> RecordGameResponse:
        """Persist a completed game and evaluate newly unlocked achievements."""
        # Validate that category exists in catalogs.
        self._catalog_service.get_category(payload.category_id)

        now = _utc_now_iso()
        with self._connect() as conn:
            cursor = conn.execute(
                """
                INSERT INTO game_history (
                    session_id,
                    category_id,
                    mode,
                    target_name,
                    won,
                    steps_count,
                    duration_seconds,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    payload.session_id,
                    payload.category_id,
                    payload.mode,
                    payload.target_name,
                    1 if payload.won else 0,
                    payload.steps_count,
                    payload.duration_seconds,
                    now,
                ),
            )
            recorded_id = int(cursor.lastrowid or 0)
            newly_unlocked = self._evaluate_and_unlock(conn, now)
            conn.commit()

        stats = self.get_stats()
        return RecordGameResponse(
            recorded_id=recorded_id,
            stats=stats,
            newly_unlocked_achievements=newly_unlocked,
        )

    def get_stats(self) -> StatsSummary:
        """Compute global, per-mode, and per-category statistics."""
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT category_id, mode, won
                FROM game_history
                ORDER BY id ASC
                """
            ).fetchall()

        total_played = len(rows)
        total_won = sum(int(row["won"]) for row in rows)
        current_streak, best_streak = self._compute_streaks([int(r["won"]) for r in rows])

        mode_counts: dict[str, list[int]] = {
            mode_id: [0, 0] for mode_id in MODE_TITLES
        }
        categories = self._catalog_service.list_categories()
        cat_counts: dict[str, list[int]] = {cat.id: [0, 0] for cat in categories}
        cat_titles: dict[str, str] = {cat.id: cat.title for cat in categories}

        for row in rows:
            mode_id = str(row["mode"])
            cat_id = str(row["category_id"])
            won = int(row["won"])

            if mode_id not in mode_counts:
                mode_counts[mode_id] = [0, 0]
            mode_counts[mode_id][0] += 1
            mode_counts[mode_id][1] += won

            if cat_id not in cat_counts:
                cat_counts[cat_id] = [0, 0]
                cat_titles[cat_id] = cat_id
            cat_counts[cat_id][0] += 1
            cat_counts[cat_id][1] += won

        by_mode = [
            ModeStatsItem(
                mode=mode_id,
                title=MODE_TITLES.get(mode_id, mode_id),
                played=counts[0],
                won=counts[1],
                win_rate=_calc_win_rate(counts[1], counts[0]),
            )
            for mode_id, counts in mode_counts.items()
        ]

        by_category = [
            CategoryStatsItem(
                category_id=cat_id,
                title=cat_titles[cat_id],
                played=counts[0],
                won=counts[1],
                win_rate=_calc_win_rate(counts[1], counts[0]),
            )
            for cat_id, counts in cat_counts.items()
        ]

        return StatsSummary(
            total_played=total_played,
            total_won=total_won,
            win_rate=_calc_win_rate(total_won, total_played),
            current_streak=current_streak,
            best_streak=best_streak,
            by_mode=by_mode,
            by_category=by_category,
        )

    def get_achievements(self) -> list[AchievementItem]:
        """Return all defined achievements merged with user unlock timestamps."""
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT achievement_id, unlocked_at FROM user_achievements"
            ).fetchall()

        unlocked_map = {str(r["achievement_id"]): str(r["unlocked_at"]) for r in rows}
        return [
            AchievementItem(
                id=defn.id,
                title=defn.title,
                description=defn.description,
                icon=defn.icon,
                unlocked=defn.id in unlocked_map,
                unlocked_at=unlocked_map.get(defn.id),
            )
            for defn in ACHIEVEMENT_DEFINITIONS
        ]

    def reset_all(self) -> StatsSummary:
        """Clear all recorded game history and unlocked achievements."""
        with self._connect() as conn:
            conn.execute("DELETE FROM game_history")
            conn.execute("DELETE FROM user_achievements")
            conn.commit()
        return self.get_stats()

    def _evaluate_and_unlock(
        self, conn: sqlite3.Connection, unlocked_at: str
    ) -> list[AchievementItem]:
        history_rows = conn.execute(
            """
            SELECT category_id, mode, won, steps_count
            FROM game_history
            ORDER BY id ASC
            """
        ).fetchall()
        existing_rows = conn.execute(
            "SELECT achievement_id FROM user_achievements"
        ).fetchall()
        already_unlocked = {str(r["achievement_id"]) for r in existing_rows}

        total_played = len(history_rows)
        won_outcomes = [int(r["won"]) for r in history_rows]
        _, best_streak = self._compute_streaks(won_outcomes)

        won_classic = any(
            int(r["won"]) == 1 and str(r["mode"]) == "classic" for r in history_rows
        )
        won_detective = any(
            int(r["won"]) == 1 and str(r["mode"]) == "detective" for r in history_rows
        )
        won_eagle_eye = any(
            int(r["won"]) == 1
            and str(r["mode"]) == "hints"
            and int(r["steps_count"]) <= 2
            for r in history_rows
        )

        animals_won = sum(
            1
            for r in history_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "animals"
        )
        cities_won = sum(
            1
            for r in history_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "cities"
        )
        names_won = sum(
            1
            for r in history_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "names"
        )

        conditions: dict[str, bool] = {
            "first_case": total_played >= 1,
            "binary_master": won_classic,
            "true_detective": won_detective,
            "eagle_eye": won_eagle_eye,
            "zoologist": animals_won >= 3,
            "traveler": cities_won >= 3,
            "names_expert": names_won >= 3,
            "win_streak_3": best_streak >= 3,
        }

        newly_unlocked: list[AchievementItem] = []
        for defn in ACHIEVEMENT_DEFINITIONS:
            if defn.id in already_unlocked:
                continue
            if conditions.get(defn.id, False):
                conn.execute(
                    """
                    INSERT INTO user_achievements (achievement_id, unlocked_at)
                    VALUES (?, ?)
                    """,
                    (defn.id, unlocked_at),
                )
                newly_unlocked.append(
                    AchievementItem(
                        id=defn.id,
                        title=defn.title,
                        description=defn.description,
                        icon=defn.icon,
                        unlocked=True,
                        unlocked_at=unlocked_at,
                    )
                )

        return newly_unlocked

    @staticmethod
    def _compute_streaks(won_outcomes: list[int]) -> tuple[int, int]:
        current = 0
        best = 0
        for outcome in won_outcomes:
            if outcome == 1:
                current += 1
                if current > best:
                    best = current
            else:
                current = 0
        return current, best
