from fastapi import APIRouter, Depends, Query

from app.models.progression import LeaderboardResponse, LeaderboardSortBy
from app.routes.deps import OwnerIdentity, get_owner_identity
from app.services.container import storage_service

router = APIRouter(prefix="/api", tags=["leaderboard"])


@router.get("/leaderboard", response_model=LeaderboardResponse)
def get_leaderboard(
    sort_by: LeaderboardSortBy = Query(default="xp"),
    limit: int = Query(default=20, ge=1, le=50),
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> LeaderboardResponse:
    """Return the Bureau Leaderboard of registered detectives."""
    return storage_service.get_leaderboard(
        sort_by=sort_by,
        limit=limit,
        current_user_id=owner.user_id,
    )
