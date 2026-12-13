from typing import Literal

from pydantic import BaseModel, Field


LeaderboardSortBy = Literal["xp", "casebook", "win_rate"]


class LeaderboardEntry(BaseModel):
    """Single ranked detective in the Bureau Leaderboard."""

    rank_position: int = Field(ge=1)
    user_id: int
    username: str
    display_name: str
    badge_icon: str
    accent_color: str
    total_xp: int = Field(ge=0)
    rank_title: str
    games_played: int = Field(ge=0)
    wins: int = Field(ge=0)
    win_rate: float = Field(ge=0.0, le=100.0)
    casebook_count: int = Field(ge=0)
    daily_streak: int = Field(ge=0)
    is_current_user: bool = False


class LeaderboardResponse(BaseModel):
    """Response payload for GET /api/leaderboard."""

    sort_by: LeaderboardSortBy
    total_detectives: int = Field(ge=0)
    entries: list[LeaderboardEntry]
    current_user_entry: LeaderboardEntry | None = None


class ProgressionInfo(BaseModel):
    """Detective XP progression and rank status."""

    total_xp: int = Field(ge=0)
    rank_level: int = Field(ge=1)
    rank_title: str
    next_rank_title: str | None = None
    current_rank_xp: int = Field(ge=0)
    next_rank_xp: int | None = None
    progress_percent: float = Field(ge=0.0, le=100.0)


class CasebookItem(BaseModel):
    """Single item card in the detective casebook (spoilers hidden until discovered)."""

    id: int = Field(ge=1)
    category_id: str
    discovered: bool
    times_solved: int = Field(default=0, ge=0)
    discovered_at: str | None = None
    name: str | None = None
    description: str | None = None
    interesting_fact: str | None = None
    emoji: str | None = None
    image_url: str | None = None


class CasebookCategory(BaseModel):
    """Category section in the casebook response."""

    id: str
    title: str
    icon: str
    accent_color: str
    discovered_count: int = Field(ge=0)
    total_count: int = Field(ge=0)
    items: list[CasebookItem]


class CasebookResponse(BaseModel):
    """Full casebook collection payload for GET /api/casebook."""

    discovered_count: int = Field(ge=0)
    total_count: int = Field(ge=0)
    progress_percent: float = Field(ge=0.0, le=100.0)
    categories: list[CasebookCategory]
