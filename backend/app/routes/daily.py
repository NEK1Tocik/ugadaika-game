from fastapi import APIRouter, Depends

from app.models.daily import DailyGuessRequest, DailyStatusResponse
from app.routes.deps import OwnerIdentity, get_owner_identity
from app.services.container import daily_service

router = APIRouter(prefix="/api/daily", tags=["daily"])


@router.get("/today", response_model=DailyStatusResponse)
def get_daily_today(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> DailyStatusResponse:
    """Get today's Daily Case state for the active user or guest."""
    return daily_service.get_today_status(
        user_id=owner.user_id, guest_id=owner.guest_id
    )


@router.post("/today/guess", response_model=DailyStatusResponse)
def submit_daily_guess(
    payload: DailyGuessRequest,
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> DailyStatusResponse:
    """Submit a guess for today's Daily Case."""
    return daily_service.submit_guess(
        guess=payload.guess, user_id=owner.user_id, guest_id=owner.guest_id
    )


@router.post("/today/next-hint", response_model=DailyStatusResponse)
def reveal_daily_next_hint(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> DailyStatusResponse:
    """Reveal the next clue for today's Daily Case."""
    return daily_service.reveal_next_hint(
        user_id=owner.user_id, guest_id=owner.guest_id
    )


@router.post("/today/give-up", response_model=DailyStatusResponse)
def give_up_daily(
    owner: OwnerIdentity = Depends(get_owner_identity),
) -> DailyStatusResponse:
    """Give up on today's Daily Case and reveal the answer."""
    return daily_service.give_up(
        user_id=owner.user_id, guest_id=owner.guest_id
    )
