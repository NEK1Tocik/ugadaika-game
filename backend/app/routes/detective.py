from fastapi import APIRouter

from app.models.game import (
    DetectiveAnswerRequest,
    DetectiveConfirmRequest,
    DetectiveStartRequest,
    DetectiveStateResponse,
)
from app.services.container import detective_engine

router = APIRouter(prefix="/api/games/detective", tags=["detective"])


@router.post("/start", response_model=DetectiveStateResponse)
def start_detective_game(payload: DetectiveStartRequest) -> DetectiveStateResponse:
    """Start a new Detective mode session."""
    return detective_engine.start_session(payload.category_id)


@router.post("/{session_id}/answer", response_model=DetectiveStateResponse)
def answer_detective_question(
    session_id: str, payload: DetectiveAnswerRequest
) -> DetectiveStateResponse:
    """Submit an answer ('yes', 'no', or 'unknown') to the current question."""
    return detective_engine.answer_question(session_id, payload.answer)


@router.post("/{session_id}/confirm", response_model=DetectiveStateResponse)
def confirm_detective_guess(
    session_id: str, payload: DetectiveConfirmRequest
) -> DetectiveStateResponse:
    """Confirm or reject the detective's current guess."""
    return detective_engine.confirm_guess(session_id, payload.confirmed)
