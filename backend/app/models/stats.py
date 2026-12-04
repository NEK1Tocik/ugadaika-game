from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field

from app.models.progression import ProgressionInfo


class RecordGameRequest(BaseModel):
    """Payload to record a completed game session."""

    session_id: str = Field(default_factory=lambda: str(uuid4()), min_length=1)
    category_id: str = Field(min_length=1)
    mode: Literal["classic", "detective", "hints"]
    target_name: str = Field(min_length=1)
    item_id: int | None = Field(default=None, ge=1)
    won: bool
    steps_count: int = Field(ge=0)
    duration_seconds: float = Field(default=0.0, ge=0.0)


class ModeStatsItem(BaseModel):
    """Aggregated statistics for a single game mode."""

    mode: str
    title: str
    played: int
    won: int
    win_rate: float


class CategoryStatsItem(BaseModel):
    """Aggregated statistics for a single category."""

    category_id: str
    title: str
    played: int
    won: int
    win_rate: float


class StatsSummary(BaseModel):
    """Overall game statistics summary."""

    total_played: int
    total_won: int
    win_rate: float
    current_streak: int
    best_streak: int
    by_mode: list[ModeStatsItem]
    by_category: list[CategoryStatsItem]
    progression: ProgressionInfo


class AchievementItem(BaseModel):
    """Single achievement definition with unlock status."""

    id: str
    title: str
    description: str
    icon: str
    unlocked: bool
    unlocked_at: str | None = None


class RecordGameResponse(BaseModel):
    """Response after recording a finished game."""

    recorded_id: int
    stats: StatsSummary
    newly_unlocked_achievements: list[AchievementItem]
    xp_gained: int = 0
    ranked_up: bool = False
    is_new_discovery: bool = False


class AchievementsResponse(BaseModel):
    """Response for GET /api/achievements."""

    unlocked_count: int
    total_count: int
    achievements: list[AchievementItem]


class ResetStatsResponse(BaseModel):
    """Response for POST /api/stats/reset."""

    status: str
    stats: StatsSummary
