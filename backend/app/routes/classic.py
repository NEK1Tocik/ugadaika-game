from fastapi import APIRouter

from app.models.game import (
    ClassicCardsResponse,
    ClassicGuessRequest,
    ClassicGuessResponse,
)
from app.services.container import classic_engine

router = APIRouter(prefix="/api/games/classic", tags=["classic"])


@router.get("/{category_id}/cards", response_model=ClassicCardsResponse)
def get_classic_cards(category_id: str) -> ClassicCardsResponse:
    """Return 5 binary cards for the selected category."""
    return classic_engine.get_cards(category_id)


@router.post("/guess", response_model=ClassicGuessResponse)
def guess_classic_item(payload: ClassicGuessRequest) -> ClassicGuessResponse:
    """Resolve the hidden item from 5 boolean card answers."""
    return classic_engine.guess(payload.category_id, payload.answers)
