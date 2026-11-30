from fastapi import APIRouter

from app.models.game import (
    HintsGuessRequest,
    HintsStartRequest,
    HintsStateResponse,
)
from app.services.container import hints_engine

router = APIRouter(prefix="/api/games/hints", tags=["hints"])


@router.post("/start", response_model=HintsStateResponse)
def start_hints_game(payload: HintsStartRequest) -> HintsStateResponse:
    """Start a new Hints mode session."""
    return hints_engine.start_session(payload.category_id)


@router.post("/{session_id}/guess", response_model=HintsStateResponse)
def submit_hints_guess(
    session_id: str, payload: HintsGuessRequest
) -> HintsStateResponse:
    """Check the player's text guess."""
    return hints_engine.submit_guess(session_id, payload.guess)


@router.post("/{session_id}/next-hint", response_model=HintsStateResponse)
def reveal_next_hint(session_id: str) -> HintsStateResponse:
    """Reveal the next available hint."""
    return hints_engine.next_hint(session_id)


@router.post("/{session_id}/give-up", response_model=HintsStateResponse)
def give_up_hints_game(session_id: str) -> HintsStateResponse:
    """Forfeit the session and reveal the hidden item."""
    return hints_engine.give_up(session_id)
