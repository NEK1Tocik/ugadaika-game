from fastapi import APIRouter

from app.models.stats import (
    AchievementsResponse,
    RecordGameRequest,
    RecordGameResponse,
    ResetStatsResponse,
    StatsSummary,
)
from app.services.container import storage_service

router = APIRouter(prefix="/api", tags=["stats"])


@router.post("/stats/record", response_model=RecordGameResponse)
def record_game_result(payload: RecordGameRequest) -> RecordGameResponse:
    """Record a finished game and return updated stats and newly unlocked achievements."""
    return storage_service.record_game(payload)


@router.get("/stats", response_model=StatsSummary)
def get_statistics() -> StatsSummary:
    """Return aggregated statistics across modes and categories."""
    return storage_service.get_stats()


@router.get("/achievements", response_model=AchievementsResponse)
def get_achievements() -> AchievementsResponse:
    """Return all achievements with unlock status and dates."""
    items = storage_service.get_achievements()
    unlocked_count = sum(1 for item in items if item.unlocked)
    return AchievementsResponse(
        unlocked_count=unlocked_count,
        total_count=len(items),
        achievements=items,
    )


@router.post("/stats/reset", response_model=ResetStatsResponse)
def reset_statistics() -> ResetStatsResponse:
    """Reset all stored statistics and unlocked achievements."""
    stats = storage_service.reset_all()
    return ResetStatsResponse(status="ok", stats=stats)
