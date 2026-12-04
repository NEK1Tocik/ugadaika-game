from pydantic import BaseModel, Field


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
