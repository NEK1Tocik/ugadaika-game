from fastapi import APIRouter, Depends

from app.models.stats import (
    AchievementsResponse,
    RecordGameRequest,
    RecordGameResponse,
    ResetStatsResponse,
    StatsSummary,
)
from app.routes.deps import OwnerIdentity, get_owner_identity
from app.services.container import daily_service, storage_service

router = APIRouter(prefix="/api", tags=["stats"])


@router.post("/stats/record", response_model=RecordGameResponse)
def record_game_result(
    payload: RecordGameRequest,
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> RecordGameResponse:
    """Record a finished game for the current owner and return newly unlocked achievements."""
    return storage_service.record_game(
        payload,
        user_id=owner.user_id,
        guest_id=owner.guest_id,
    )


@router.get("/stats", response_model=StatsSummary)
def get_statistics(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> StatsSummary:
    """Return aggregated statistics for the current user or guest."""
    return storage_service.get_stats(
        user_id=owner.user_id,
        guest_id=owner.guest_id,
    )


@router.get("/achievements", response_model=AchievementsResponse)
def get_achievements(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> AchievementsResponse:
    """Return all achievements with unlock status and dates for the current owner."""
    items = storage_service.get_achievements(
        user_id=owner.user_id,
        guest_id=owner.guest_id,
    )
    unlocked_count = sum(1 for item in items if item.unlocked)
    return AchievementsResponse(
        unlocked_count=unlocked_count,
        total_count=len(items),
        achievements=items,
    )


@router.post("/stats/reset", response_model=ResetStatsResponse)
def reset_statistics(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> ResetStatsResponse:
    """Reset stored statistics and achievements ONLY for the current owner."""
    stats = storage_service.reset_all(
        user_id=owner.user_id,
        guest_id=owner.guest_id,
    )
    daily_service.reset_cached_progress(
        user_id=owner.user_id,
        guest_id=owner.guest_id,
    )
    return ResetStatsResponse(status="ok", stats=stats)
