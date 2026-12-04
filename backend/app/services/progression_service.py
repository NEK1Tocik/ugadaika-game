from dataclasses import dataclass

from app.models.progression import ProgressionInfo


@dataclass(frozen=True)
class RankDefinition:
    """Detective bureau rank threshold and title."""

    level: int
    min_xp: int
    title: str


RANKS: tuple[RankDefinition, ...] = (
    RankDefinition(level=1, min_xp=0, title="Стажёр бюро"),
    RankDefinition(level=2, min_xp=150, title="Младший сыщик"),
    RankDefinition(level=3, min_xp=400, title="Следователь"),
    RankDefinition(level=4, min_xp=800, title="Старший детектив"),
    RankDefinition(level=5, min_xp=1400, title="Мастер дедукции"),
    RankDefinition(level=6, min_xp=2200, title="Легенда сыска"),
)

XP_CLASSIC_WIN = 25
XP_DETECTIVE_WIN = 40
XP_HINTS_WIN = 50
XP_HINTS_FAST_BONUS = 15
XP_LOSS = 10
XP_DAILY_WIN = 75
XP_ACHIEVEMENT_UNLOCK = 50
XP_NEW_CASEBOOK_DISCOVERY = 15


class ProgressionService:
    """Calculates deterministic XP totals and detective ranks."""

    def calculate_game_xp(self, mode: str, won: bool, steps_count: int) -> int:
        """Return XP earned for a single classic/detective/hints game row."""
        if not won:
            return XP_LOSS
        if mode == "classic":
            return XP_CLASSIC_WIN
        if mode == "detective":
            return XP_DETECTIVE_WIN
        if mode == "hints":
            bonus = XP_HINTS_FAST_BONUS if steps_count <= 2 else 0
            return XP_HINTS_WIN + bonus
        return XP_LOSS

    def calculate_daily_xp(self, won: bool) -> int:
        """Return XP earned for a daily case completion row."""
        return XP_DAILY_WIN if won else XP_LOSS

    def calculate_total_xp(
        self,
        history_rows: list[tuple[str, int, int]],
        daily_outcomes: list[int],
        unlocked_achievements_count: int,
        discovered_items_count: int,
    ) -> int:
        """Calculate deterministic total XP from stored owner history."""
        total = 0
        for mode, won, steps_count in history_rows:
            total += self.calculate_game_xp(mode=mode, won=bool(won), steps_count=steps_count)

        for won in daily_outcomes:
            total += self.calculate_daily_xp(won=bool(won))

        total += unlocked_achievements_count * XP_ACHIEVEMENT_UNLOCK
        total += discovered_items_count * XP_NEW_CASEBOOK_DISCOVERY
        return total

    def build_progression(self, total_xp: int) -> ProgressionInfo:
        """Convert total XP into a full ProgressionInfo rank breakdown."""
        safe_xp = max(0, total_xp)
        current_rank = RANKS[0]
        next_rank: RankDefinition | None = None

        for idx, rank in enumerate(RANKS):
            if safe_xp >= rank.min_xp:
                current_rank = rank
                next_rank = RANKS[idx + 1] if idx + 1 < len(RANKS) else None
            else:
                break

        if next_rank is None:
            return ProgressionInfo(
                total_xp=safe_xp,
                rank_level=current_rank.level,
                rank_title=current_rank.title,
                next_rank_title=None,
                current_rank_xp=current_rank.min_xp,
                next_rank_xp=None,
                progress_percent=100.0,
            )

        span = next_rank.min_xp - current_rank.min_xp
        earned_in_tier = safe_xp - current_rank.min_xp
        progress_percent = round(min(100.0, max(0.0, (earned_in_tier / span) * 100.0)), 1)

        return ProgressionInfo(
            total_xp=safe_xp,
            rank_level=current_rank.level,
            rank_title=current_rank.title,
            next_rank_title=next_rank.title,
            current_rank_xp=current_rank.min_xp,
            next_rank_xp=next_rank.min_xp,
            progress_percent=progress_percent,
        )
