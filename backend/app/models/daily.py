from typing import Literal

from pydantic import BaseModel, Field

from app.models.catalog import CatalogItem
from app.models.game import DetectiveMood
from app.models.progression import ProgressionInfo
from app.models.stats import AchievementItem


class DailyGuessRequest(BaseModel):
    """Guess submission payload for POST /api/daily/today/guess."""

    guess: str = Field(min_length=1, max_length=120)


class DailyCompletionResult(BaseModel):
    """Details returned once the daily case has been solved or given up."""

    won: bool
    hints_used: int = Field(ge=1, le=4)
    attempts: int = Field(ge=0)
    completed_at: str
    item: CatalogItem
    xp_gained: int = Field(default=0, ge=0)
    ranked_up: bool = False
    is_new_discovery: bool = False
    progression: ProgressionInfo
    newly_unlocked_achievements: list[AchievementItem] = Field(default_factory=list)
    share_text: str


class DailyStatusResponse(BaseModel):
    """Current state of today's Daily Case for the active user or guest."""

    date_key: str
    case_number: int = Field(ge=1)
    category_id: str
    category_title: str
    completed: bool
    status: Literal["playing", "won", "lost"]
    hints_revealed: int = Field(ge=1, le=4)
    total_hints: int = 4
    hints: list[str]
    attempts: int = Field(ge=0)
    wrong_guesses: list[str]
    message: str
    mood: DetectiveMood
    daily_streak: int = Field(default=0, ge=0)
    completion: DailyCompletionResult | None = None
