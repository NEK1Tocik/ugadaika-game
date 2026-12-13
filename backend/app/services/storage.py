import sqlite3
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from app.models.progression import (
    CasebookCategory,
    CasebookItem,
    CasebookResponse,
    LeaderboardEntry,
    LeaderboardResponse,
    LeaderboardSortBy,
    ProgressionInfo,
)
from app.models.stats import (
    AchievementItem,
    CategoryStatsItem,
    ModeStatsItem,
    RecordGameRequest,
    RecordGameResponse,
    StatsSummary,
)
from app.services.catalog_service import CatalogService
from app.services.progression_service import ProgressionService

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "ugadaika.db"
DEFAULT_GUEST_ID = "default-guest"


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


def _resolve_owner(
    user_id: int | None, guest_id: str | None
) -> tuple[int | None, str | None]:
    if user_id is not None:
        return user_id, None
    cleaned_guest = (guest_id or "").strip() or DEFAULT_GUEST_ID
    return None, cleaned_guest


class StorageService:
    """SQLite-backed persistence for users, game history, statistics, and achievements."""

    def __init__(
        self,
        catalog_service: CatalogService,
        db_path: Path | None = None,
        progression_service: ProgressionService | None = None,
    ) -> None:
        self._catalog_service = catalog_service
        self._progression_service = progression_service or ProgressionService()
        self._db_path = db_path or DEFAULT_DB_PATH
        self._db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    @property
    def db_path(self) -> Path:
        return self._db_path

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self.connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    display_name TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    badge_icon TEXT NOT NULL DEFAULT 'search',
                    accent_color TEXT NOT NULL DEFAULT 'coral',
                    created_at TEXT NOT NULL
                )
                """
            )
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
                    created_at TEXT NOT NULL,
                    user_id INTEGER DEFAULT NULL,
                    guest_id TEXT DEFAULT NULL
                )
                """
            )
            self._migrate_game_history(conn)

            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS user_achievements (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    achievement_id TEXT NOT NULL,
                    unlocked_at TEXT NOT NULL,
                    user_id INTEGER DEFAULT NULL,
                    guest_id TEXT DEFAULT NULL
                )
                """
            )
            self._migrate_user_achievements(conn)

            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_user_ach_user
                ON user_achievements(user_id, achievement_id)
                WHERE user_id IS NOT NULL
                """
            )
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_user_ach_guest
                ON user_achievements(guest_id, achievement_id)
                WHERE user_id IS NULL AND guest_id IS NOT NULL
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS discovered_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    category_id TEXT NOT NULL,
                    item_id INTEGER NOT NULL,
                    times_solved INTEGER NOT NULL DEFAULT 1,
                    discovered_at TEXT NOT NULL,
                    user_id INTEGER DEFAULT NULL,
                    guest_id TEXT DEFAULT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_discovered_user
                ON discovered_items(user_id, category_id, item_id)
                WHERE user_id IS NOT NULL
                """
            )
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_discovered_guest
                ON discovered_items(guest_id, category_id, item_id)
                WHERE user_id IS NULL AND guest_id IS NOT NULL
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS daily_completions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date_key TEXT NOT NULL,
                    category_id TEXT NOT NULL,
                    item_id INTEGER NOT NULL,
                    won INTEGER NOT NULL,
                    hints_used INTEGER NOT NULL,
                    attempts INTEGER NOT NULL,
                    completed_at TEXT NOT NULL,
                    user_id INTEGER DEFAULT NULL,
                    guest_id TEXT DEFAULT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_user
                ON daily_completions(user_id, date_key)
                WHERE user_id IS NOT NULL
                """
            )
            conn.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_guest
                ON daily_completions(guest_id, date_key)
                WHERE user_id IS NULL AND guest_id IS NOT NULL
                """
            )
            self._backfill_discovered_items(conn)
            conn.commit()

    @staticmethod
    def _table_columns(conn: sqlite3.Connection, table_name: str) -> set[str]:
        rows = conn.execute(f"PRAGMA table_info({table_name})").fetchall()
        return {str(row["name"]) for row in rows}

    def _migrate_game_history(self, conn: sqlite3.Connection) -> None:
        cols = self._table_columns(conn, "game_history")
        if "user_id" not in cols:
            conn.execute("ALTER TABLE game_history ADD COLUMN user_id INTEGER DEFAULT NULL")
        if "guest_id" not in cols:
            conn.execute("ALTER TABLE game_history ADD COLUMN guest_id TEXT DEFAULT NULL")
        conn.execute(
            """
            UPDATE game_history
            SET guest_id = ?
            WHERE user_id IS NULL AND guest_id IS NULL
            """,
            (DEFAULT_GUEST_ID,),
        )

    def _migrate_user_achievements(self, conn: sqlite3.Connection) -> None:
        cols = self._table_columns(conn, "user_achievements")
        if "user_id" in cols and "guest_id" in cols:
            conn.execute(
                """
                UPDATE user_achievements
                SET guest_id = ?
                WHERE user_id IS NULL AND guest_id IS NULL
                """,
                (DEFAULT_GUEST_ID,),
            )
            return

        # Rebuild Stage 4 single-PK user_achievements table into multi-owner table safely.
        conn.execute("ALTER TABLE user_achievements RENAME TO user_achievements_old")
        conn.execute(
            """
            CREATE TABLE user_achievements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                achievement_id TEXT NOT NULL,
                unlocked_at TEXT NOT NULL,
                user_id INTEGER DEFAULT NULL,
                guest_id TEXT DEFAULT NULL
            )
            """
        )
        conn.execute(
            """
            INSERT INTO user_achievements (achievement_id, unlocked_at, user_id, guest_id)
            SELECT achievement_id, unlocked_at, NULL, ?
            FROM user_achievements_old
            """,
            (DEFAULT_GUEST_ID,),
        )
        conn.execute("DROP TABLE user_achievements_old")

    def _resolve_catalog_item_id(
        self, category_id: str, target_name: str, item_id: int | None
    ) -> int | None:
        try:
            catalog = self._catalog_service.get_category(category_id)
        except Exception:
            return None

        if item_id is not None:
            for item in catalog.items:
                if item.id == item_id:
                    return item.id

        normalized_target = target_name.strip().lower()
        for item in catalog.items:
            if item.name.strip().lower() == normalized_target:
                return item.id
        return None

    def _backfill_discovered_items(self, conn: sqlite3.Connection) -> None:
        """Populate discovered_items from existing wins when an owner has no casebook rows yet."""
        existing_owners_rows = conn.execute(
            """
            SELECT DISTINCT user_id, guest_id
            FROM discovered_items
            """
        ).fetchall()
        owners_with_casebook = {
            (
                int(r["user_id"]) if r["user_id"] is not None else None,
                str(r["guest_id"]) if r["guest_id"] is not None else None,
            )
            for r in existing_owners_rows
        }

        won_rows = conn.execute(
            """
            SELECT category_id, target_name, created_at, user_id, guest_id
            FROM game_history
            WHERE won = 1
            ORDER BY id ASC
            """
        ).fetchall()

        aggregated: dict[tuple[int | None, str | None, str, int], tuple[int, str]] = {}
        for row in won_rows:
            owner_u = int(row["user_id"]) if row["user_id"] is not None else None
            owner_g = None if owner_u is not None else (str(row["guest_id"]) if row["guest_id"] else DEFAULT_GUEST_ID)
            if (owner_u, owner_g) in owners_with_casebook:
                continue

            resolved_id = self._resolve_catalog_item_id(
                str(row["category_id"]), str(row["target_name"]), None
            )
            if resolved_id is None:
                continue

            key = (owner_u, owner_g, str(row["category_id"]), resolved_id)
            if key in aggregated:
                cnt, earliest = aggregated[key]
                aggregated[key] = (cnt + 1, earliest)
            else:
                aggregated[key] = (1, str(row["created_at"]))

        for (owner_u, owner_g, cat_id, item_id), (times_solved, discovered_at) in aggregated.items():
            conn.execute(
                """
                INSERT OR IGNORE INTO discovered_items (
                    category_id, item_id, times_solved, discovered_at, user_id, guest_id
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (cat_id, item_id, times_solved, discovered_at, owner_u, owner_g),
            )

    def _unlock_discovered_item(
        self,
        conn: sqlite3.Connection,
        category_id: str,
        target_name: str,
        item_id: int | None,
        discovered_at: str,
        user_id: int | None,
        guest_id: str | None,
    ) -> bool:
        resolved_id = self._resolve_catalog_item_id(category_id, target_name, item_id)
        if resolved_id is None:
            return False

        where_clause, owner_params = self._owner_filter(user_id, guest_id)
        existing = conn.execute(
            f"""
            SELECT id
            FROM discovered_items
            WHERE {where_clause} AND category_id = ? AND item_id = ?
            """,
            (*owner_params, category_id, resolved_id),
        ).fetchone()

        if existing is not None:
            conn.execute(
                "UPDATE discovered_items SET times_solved = times_solved + 1 WHERE id = ?",
                (int(existing["id"]),),
            )
            return False

        conn.execute(
            """
            INSERT INTO discovered_items (
                category_id, item_id, times_solved, discovered_at, user_id, guest_id
            )
            VALUES (?, ?, 1, ?, ?, ?)
            """,
            (category_id, resolved_id, discovered_at, user_id, guest_id),
        )
        return True

    def _get_progression_conn(
        self,
        conn: sqlite3.Connection,
        user_id: int | None,
        guest_id: str | None,
    ) -> ProgressionInfo:
        where_clause, params = self._owner_filter(user_id, guest_id)
        history_rows = conn.execute(
            f"SELECT mode, won, steps_count FROM game_history WHERE {where_clause}",
            params,
        ).fetchall()
        daily_rows = conn.execute(
            f"SELECT won FROM daily_completions WHERE {where_clause}",
            params,
        ).fetchall()
        ach_row = conn.execute(
            f"SELECT COUNT(*) AS cnt FROM user_achievements WHERE {where_clause}",
            params,
        ).fetchone()
        disc_row = conn.execute(
            f"SELECT COUNT(*) AS cnt FROM discovered_items WHERE {where_clause}",
            params,
        ).fetchone()

        total_xp = self._progression_service.calculate_total_xp(
            history_rows=[
                (str(r["mode"]), int(r["won"]), int(r["steps_count"]))
                for r in history_rows
            ],
            daily_outcomes=[int(r["won"]) for r in daily_rows],
            unlocked_achievements_count=int(ach_row["cnt"]) if ach_row else 0,
            discovered_items_count=int(disc_row["cnt"]) if disc_row else 0,
        )
        return self._progression_service.build_progression(total_xp)

    def record_game(
        self,
        payload: RecordGameRequest,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> RecordGameResponse:
        """Persist a completed game for an owner and evaluate achievements, casebook & XP."""
        self._catalog_service.get_category(payload.category_id)
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)

        now = _utc_now_iso()
        with self.connect() as conn:
            before_prog = self._get_progression_conn(conn, owner_user_id, owner_guest_id)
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
                    created_at,
                    user_id,
                    guest_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
                    owner_user_id,
                    owner_guest_id,
                ),
            )
            recorded_id = int(cursor.lastrowid or 0)
            is_new_discovery = False
            if payload.won:
                is_new_discovery = self._unlock_discovered_item(
                    conn=conn,
                    category_id=payload.category_id,
                    target_name=payload.target_name,
                    item_id=payload.item_id,
                    discovered_at=now,
                    user_id=owner_user_id,
                    guest_id=owner_guest_id,
                )
            newly_unlocked = self._evaluate_and_unlock(
                conn, now, owner_user_id, owner_guest_id
            )
            after_prog = self._get_progression_conn(conn, owner_user_id, owner_guest_id)
            conn.commit()

        stats = self.get_stats(user_id=owner_user_id, guest_id=owner_guest_id)
        xp_gained = max(0, after_prog.total_xp - before_prog.total_xp)
        ranked_up = after_prog.rank_level > before_prog.rank_level
        return RecordGameResponse(
            recorded_id=recorded_id,
            stats=stats,
            newly_unlocked_achievements=newly_unlocked,
            xp_gained=xp_gained,
            ranked_up=ranked_up,
            is_new_discovery=is_new_discovery,
        )

    def get_stats(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> StatsSummary:
        """Compute global, per-mode, and per-category statistics for the owner."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        where_clause, params = self._owner_filter(owner_user_id, owner_guest_id)

        with self.connect() as conn:
            rows = conn.execute(
                f"""
                SELECT category_id, mode, won
                FROM game_history
                WHERE {where_clause}
                ORDER BY id ASC
                """,
                params,
            ).fetchall()
            progression = self._get_progression_conn(conn, owner_user_id, owner_guest_id)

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
            progression=progression,
        )

    def get_casebook(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> CasebookResponse:
        """Return all categories and items with spoiler fields hidden for undiscovered items."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        where_clause, params = self._owner_filter(owner_user_id, owner_guest_id)

        with self.connect() as conn:
            rows = conn.execute(
                f"""
                SELECT category_id, item_id, times_solved, discovered_at
                FROM discovered_items
                WHERE {where_clause}
                """,
                params,
            ).fetchall()

        discovered_map: dict[tuple[str, int], tuple[int, str]] = {
            (str(r["category_id"]), int(r["item_id"])): (
                int(r["times_solved"]),
                str(r["discovered_at"]),
            )
            for r in rows
        }

        categories_out: list[CasebookCategory] = []
        total_discovered = 0
        total_items = 0

        for catalog in self._catalog_service.list_categories():
            cat_items: list[CasebookItem] = []
            cat_discovered = 0
            for item in catalog.items:
                entry = discovered_map.get((catalog.id, item.id))
                if entry is not None:
                    cat_discovered += 1
                    cat_items.append(
                        CasebookItem(
                            id=item.id,
                            category_id=catalog.id,
                            discovered=True,
                            times_solved=entry[0],
                            discovered_at=entry[1],
                            name=item.name,
                            description=item.description,
                            interesting_fact=item.interesting_fact,
                            emoji=item.emoji,
                            image_url=item.image_url,
                        )
                    )
                else:
                    cat_items.append(
                        CasebookItem(
                            id=item.id,
                            category_id=catalog.id,
                            discovered=False,
                        )
                    )

            total_discovered += cat_discovered
            total_items += len(catalog.items)
            categories_out.append(
                CasebookCategory(
                    id=catalog.id,
                    title=catalog.title,
                    icon=catalog.icon,
                    accent_color=catalog.accent_color,
                    discovered_count=cat_discovered,
                    total_count=len(catalog.items),
                    items=cat_items,
                )
            )

        progress = round((total_discovered / total_items) * 100.0, 1) if total_items > 0 else 0.0
        return CasebookResponse(
            discovered_count=total_discovered,
            total_count=total_items,
            progress_percent=progress,
            categories=categories_out,
        )

    def get_daily_completion(
        self,
        date_key: str,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> dict[str, object] | None:
        """Return stored daily completion row for (owner, date_key), if any."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        where_clause, params = self._owner_filter(owner_user_id, owner_guest_id)
        with self.connect() as conn:
            row = conn.execute(
                f"""
                SELECT date_key, category_id, item_id, won, hints_used, attempts, completed_at
                FROM daily_completions
                WHERE {where_clause} AND date_key = ?
                """,
                (*params, date_key),
            ).fetchone()
        if row is None:
            return None
        return {
            "date_key": str(row["date_key"]),
            "category_id": str(row["category_id"]),
            "item_id": int(row["item_id"]),
            "won": bool(int(row["won"])),
            "hints_used": int(row["hints_used"]),
            "attempts": int(row["attempts"]),
            "completed_at": str(row["completed_at"]),
        }

    def get_daily_streak(
        self,
        today_key: str,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> int:
        """Compute consecutive winning days up to today (or yesterday if today isn't solved yet)."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        where_clause, params = self._owner_filter(owner_user_id, owner_guest_id)
        with self.connect() as conn:
            rows = conn.execute(
                f"""
                SELECT date_key
                FROM daily_completions
                WHERE {where_clause} AND won = 1
                """,
                params,
            ).fetchall()

        won_dates: set[date] = set()
        for r in rows:
            try:
                won_dates.add(date.fromisoformat(str(r["date_key"])))
            except ValueError:
                continue

        if not won_dates:
            return 0

        today_date = date.fromisoformat(today_key)
        cursor = today_date if today_date in won_dates else (today_date - timedelta(days=1))
        streak = 0
        while cursor in won_dates:
            streak += 1
            cursor -= timedelta(days=1)
        return streak

    def record_daily_completion(
        self,
        date_key: str,
        category_id: str,
        item_id: int,
        target_name: str,
        won: bool,
        hints_used: int,
        attempts: int,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> tuple[str, bool, list[AchievementItem], ProgressionInfo, int, bool]:
        """Persist daily case completion and update casebook, achievements, and XP."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        now = _utc_now_iso()

        with self.connect() as conn:
            before_prog = self._get_progression_conn(conn, owner_user_id, owner_guest_id)
            conn.execute(
                """
                INSERT INTO daily_completions (
                    date_key, category_id, item_id, won, hints_used, attempts,
                    completed_at, user_id, guest_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    date_key,
                    category_id,
                    item_id,
                    1 if won else 0,
                    hints_used,
                    attempts,
                    now,
                    owner_user_id,
                    owner_guest_id,
                ),
            )
            is_new_discovery = False
            if won:
                is_new_discovery = self._unlock_discovered_item(
                    conn=conn,
                    category_id=category_id,
                    target_name=target_name,
                    item_id=item_id,
                    discovered_at=now,
                    user_id=owner_user_id,
                    guest_id=owner_guest_id,
                )
            newly_unlocked = self._evaluate_and_unlock(
                conn, now, owner_user_id, owner_guest_id
            )
            after_prog = self._get_progression_conn(conn, owner_user_id, owner_guest_id)
            conn.commit()

        xp_gained = max(0, after_prog.total_xp - before_prog.total_xp)
        ranked_up = after_prog.rank_level > before_prog.rank_level
        return (
            now,
            is_new_discovery,
            newly_unlocked,
            after_prog,
            xp_gained,
            ranked_up,
        )

    def get_achievements(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> list[AchievementItem]:
        """Return all defined achievements merged with owner unlock timestamps."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        where_clause, params = self._owner_filter(owner_user_id, owner_guest_id)

        with self.connect() as conn:
            rows = conn.execute(
                f"""
                SELECT achievement_id, unlocked_at
                FROM user_achievements
                WHERE {where_clause}
                """,
                params,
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

    def reset_all(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> StatsSummary:
        """Clear recorded game history and achievements ONLY for the specified owner."""
        owner_user_id, owner_guest_id = _resolve_owner(user_id, guest_id)
        where_clause, params = self._owner_filter(owner_user_id, owner_guest_id)

        with self.connect() as conn:
            conn.execute(f"DELETE FROM game_history WHERE {where_clause}", params)
            conn.execute(f"DELETE FROM user_achievements WHERE {where_clause}", params)
            conn.execute(f"DELETE FROM discovered_items WHERE {where_clause}", params)
            conn.execute(f"DELETE FROM daily_completions WHERE {where_clause}", params)
            conn.commit()
        return self.get_stats(user_id=owner_user_id, guest_id=owner_guest_id)

    def migrate_guest_to_user(
        self, conn: sqlite3.Connection, user_id: int, guest_id: str
    ) -> int:
        """Move guest games and achievements to the newly registered user without duplicates."""
        cleaned_guest = guest_id.strip()
        if not cleaned_guest:
            return 0

        count_row = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM game_history
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        ).fetchone()
        migrated_games = int(count_row["cnt"]) if count_row else 0

        conn.execute(
            """
            UPDATE game_history
            SET user_id = ?, guest_id = NULL
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (user_id, cleaned_guest),
        )

        guest_achievements = conn.execute(
            """
            SELECT achievement_id, unlocked_at
            FROM user_achievements
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        ).fetchall()

        for row in guest_achievements:
            conn.execute(
                """
                INSERT OR IGNORE INTO user_achievements (
                    achievement_id, unlocked_at, user_id, guest_id
                )
                VALUES (?, ?, ?, NULL)
                """,
                (str(row["achievement_id"]), str(row["unlocked_at"]), user_id),
            )

        conn.execute(
            """
            DELETE FROM user_achievements
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        )

        guest_discovered = conn.execute(
            """
            SELECT category_id, item_id, times_solved, discovered_at
            FROM discovered_items
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        ).fetchall()

        for row in guest_discovered:
            cat_id = str(row["category_id"])
            item_id = int(row["item_id"])
            times = int(row["times_solved"])
            disc_at = str(row["discovered_at"])
            existing = conn.execute(
                """
                SELECT id, times_solved, discovered_at
                FROM discovered_items
                WHERE user_id = ? AND category_id = ? AND item_id = ?
                """,
                (user_id, cat_id, item_id),
            ).fetchone()
            if existing is not None:
                earliest = min(str(existing["discovered_at"]), disc_at)
                conn.execute(
                    """
                    UPDATE discovered_items
                    SET times_solved = times_solved + ?, discovered_at = ?
                    WHERE id = ?
                    """,
                    (times, earliest, int(existing["id"])),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO discovered_items (
                        category_id, item_id, times_solved, discovered_at, user_id, guest_id
                    )
                    VALUES (?, ?, ?, ?, ?, NULL)
                    """,
                    (cat_id, item_id, times, disc_at, user_id),
                )

        conn.execute(
            """
            DELETE FROM discovered_items
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        )

        guest_dailies = conn.execute(
            """
            SELECT date_key, category_id, item_id, won, hints_used, attempts, completed_at
            FROM daily_completions
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        ).fetchall()

        for row in guest_dailies:
            conn.execute(
                """
                INSERT OR IGNORE INTO daily_completions (
                    date_key, category_id, item_id, won, hints_used, attempts,
                    completed_at, user_id, guest_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
                """,
                (
                    str(row["date_key"]),
                    str(row["category_id"]),
                    int(row["item_id"]),
                    int(row["won"]),
                    int(row["hints_used"]),
                    int(row["attempts"]),
                    str(row["completed_at"]),
                    user_id,
                ),
            )

        conn.execute(
            """
            DELETE FROM daily_completions
            WHERE user_id IS NULL AND guest_id = ?
            """,
            (cleaned_guest,),
        )

        return migrated_games

    def _evaluate_and_unlock(
        self,
        conn: sqlite3.Connection,
        unlocked_at: str,
        user_id: int | None,
        guest_id: str | None,
    ) -> list[AchievementItem]:
        where_clause, params = self._owner_filter(user_id, guest_id)

        history_rows = conn.execute(
            f"""
            SELECT category_id, mode, won, steps_count
            FROM game_history
            WHERE {where_clause}
            ORDER BY id ASC
            """,
            params,
        ).fetchall()
        existing_rows = conn.execute(
            f"""
            SELECT achievement_id
            FROM user_achievements
            WHERE {where_clause}
            """,
            params,
        ).fetchall()
        already_unlocked = {str(r["achievement_id"]) for r in existing_rows}

        daily_rows = conn.execute(
            f"""
            SELECT category_id, won
            FROM daily_completions
            WHERE {where_clause}
            """,
            params,
        ).fetchall()

        total_played = len(history_rows) + len(daily_rows)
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
        ) + sum(
            1
            for r in daily_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "animals"
        )
        cities_won = sum(
            1
            for r in history_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "cities"
        ) + sum(
            1
            for r in daily_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "cities"
        )
        names_won = sum(
            1
            for r in history_rows
            if int(r["won"]) == 1 and str(r["category_id"]) == "names"
        ) + sum(
            1
            for r in daily_rows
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
                    INSERT INTO user_achievements (
                        achievement_id, unlocked_at, user_id, guest_id
                    )
                    VALUES (?, ?, ?, ?)
                    """,
                    (defn.id, unlocked_at, user_id, guest_id),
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
    def _owner_filter(
        user_id: int | None, guest_id: str | None
    ) -> tuple[str, tuple[object, ...]]:
        if user_id is not None:
            return "user_id = ?", (user_id,)
        return "user_id IS NULL AND guest_id = ?", (guest_id or DEFAULT_GUEST_ID,)

    @staticmethod
    def _compute_daily_streak_from_keys(
        won_date_keys: list[str], today_key: str
    ) -> int:
        won_dates: set[date] = set()
        for raw_key in won_date_keys:
            try:
                won_dates.add(date.fromisoformat(raw_key))
            except ValueError:
                continue

        if not won_dates:
            return 0

        today_date = date.fromisoformat(today_key)
        cursor = today_date if today_date in won_dates else (today_date - timedelta(days=1))
        streak = 0
        while cursor in won_dates:
            streak += 1
            cursor -= timedelta(days=1)
        return streak

    def get_leaderboard(
        self,
        sort_by: LeaderboardSortBy = "xp",
        limit: int = 20,
        current_user_id: int | None = None,
        today_key: str | None = None,
    ) -> LeaderboardResponse:
        """Compute ranked leaderboard strictly across registered users (excluding guests)."""
        resolved_today = today_key or datetime.now().date().isoformat()
        with self.connect() as conn:
            user_rows = conn.execute(
                """
                SELECT id, username, display_name, badge_icon, accent_color
                FROM users
                ORDER BY id ASC
                """
            ).fetchall()

            if not user_rows:
                return LeaderboardResponse(
                    sort_by=sort_by,
                    total_detectives=0,
                    entries=[],
                    current_user_entry=None,
                )

            history_by_user: dict[int, list[tuple[str, int, int]]] = {}
            for row in conn.execute(
                """
                SELECT user_id, mode, won, steps_count
                FROM game_history
                WHERE user_id IS NOT NULL
                """
            ).fetchall():
                uid = int(row["user_id"])
                history_by_user.setdefault(uid, []).append(
                    (str(row["mode"]), int(row["won"]), int(row["steps_count"]))
                )

            daily_outcomes_by_user: dict[int, list[int]] = {}
            daily_won_dates_by_user: dict[int, list[str]] = {}
            for row in conn.execute(
                """
                SELECT user_id, date_key, won
                FROM daily_completions
                WHERE user_id IS NOT NULL
                """
            ).fetchall():
                uid = int(row["user_id"])
                won_val = int(row["won"])
                daily_outcomes_by_user.setdefault(uid, []).append(won_val)
                if won_val == 1:
                    daily_won_dates_by_user.setdefault(uid, []).append(str(row["date_key"]))

            ach_counts: dict[int, int] = {
                int(row["user_id"]): int(row["cnt"])
                for row in conn.execute(
                    """
                    SELECT user_id, COUNT(*) AS cnt
                    FROM user_achievements
                    WHERE user_id IS NOT NULL
                    GROUP BY user_id
                    """
                ).fetchall()
            }

            casebook_counts: dict[int, int] = {
                int(row["user_id"]): int(row["cnt"])
                for row in conn.execute(
                    """
                    SELECT user_id, COUNT(*) AS cnt
                    FROM discovered_items
                    WHERE user_id IS NOT NULL
                    GROUP BY user_id
                    """
                ).fetchall()
            }

        raw_items: list[dict[str, object]] = []
        for u in user_rows:
            uid = int(u["id"])
            h_rows = history_by_user.get(uid, [])
            d_outcomes = daily_outcomes_by_user.get(uid, [])
            d_dates = daily_won_dates_by_user.get(uid, [])
            ach_cnt = ach_counts.get(uid, 0)
            cb_cnt = casebook_counts.get(uid, 0)

            games_played = len(h_rows)
            wins = sum(w for _, w, _ in h_rows)
            win_rate = _calc_win_rate(wins, games_played)

            total_xp = self._progression_service.calculate_total_xp(
                history_rows=h_rows,
                daily_outcomes=d_outcomes,
                unlocked_achievements_count=ach_cnt,
                discovered_items_count=cb_cnt,
            )
            progression = self._progression_service.build_progression(total_xp)
            daily_streak = self._compute_daily_streak_from_keys(d_dates, resolved_today)

            raw_items.append(
                {
                    "user_id": uid,
                    "username": str(u["username"]),
                    "display_name": str(u["display_name"]),
                    "badge_icon": str(u["badge_icon"]),
                    "accent_color": str(u["accent_color"]),
                    "total_xp": progression.total_xp,
                    "rank_title": progression.rank_title,
                    "games_played": games_played,
                    "wins": wins,
                    "win_rate": win_rate,
                    "casebook_count": cb_cnt,
                    "daily_streak": daily_streak,
                    "is_current_user": current_user_id is not None and uid == current_user_id,
                }
            )

        if sort_by == "casebook":
            raw_items.sort(
                key=lambda item: (
                    int(item["casebook_count"]),  # type: ignore[arg-type]
                    int(item["total_xp"]),        # type: ignore[arg-type]
                    int(item["wins"]),            # type: ignore[arg-type]
                    -int(item["user_id"]),        # type: ignore[arg-type]
                ),
                reverse=True,
            )
        elif sort_by == "win_rate":
            has_qualified = any(int(item["games_played"]) >= 3 for item in raw_items)  # type: ignore[arg-type]
            raw_items.sort(
                key=lambda item: (
                    (1 if int(item["games_played"]) >= 3 else 0) if has_qualified else 0,  # type: ignore[arg-type]
                    float(item["win_rate"]),      # type: ignore[arg-type]
                    int(item["wins"]),            # type: ignore[arg-type]
                    int(item["total_xp"]),        # type: ignore[arg-type]
                    -int(item["user_id"]),        # type: ignore[arg-type]
                ),
                reverse=True,
            )
        else:
            raw_items.sort(
                key=lambda item: (
                    int(item["total_xp"]),        # type: ignore[arg-type]
                    int(item["casebook_count"]),  # type: ignore[arg-type]
                    int(item["wins"]),            # type: ignore[arg-type]
                    -int(item["user_id"]),        # type: ignore[arg-type]
                ),
                reverse=True,
            )

        ranked_entries: list[LeaderboardEntry] = []
        current_user_entry: LeaderboardEntry | None = None
        for idx, item in enumerate(raw_items, start=1):
            entry = LeaderboardEntry(
                rank_position=idx,
                user_id=int(item["user_id"]),           # type: ignore[arg-type]
                username=str(item["username"]),
                display_name=str(item["display_name"]),
                badge_icon=str(item["badge_icon"]),
                accent_color=str(item["accent_color"]),
                total_xp=int(item["total_xp"]),         # type: ignore[arg-type]
                rank_title=str(item["rank_title"]),
                games_played=int(item["games_played"]), # type: ignore[arg-type]
                wins=int(item["wins"]),                 # type: ignore[arg-type]
                win_rate=float(item["win_rate"]),       # type: ignore[arg-type]
                casebook_count=int(item["casebook_count"]),  # type: ignore[arg-type]
                daily_streak=int(item["daily_streak"]), # type: ignore[arg-type]
                is_current_user=bool(item["is_current_user"]),
            )
            ranked_entries.append(entry)
            if entry.is_current_user:
                current_user_entry = entry

        return LeaderboardResponse(
            sort_by=sort_by,
            total_detectives=len(ranked_entries),
            entries=ranked_entries[:limit],
            current_user_entry=current_user_entry,
        )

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
