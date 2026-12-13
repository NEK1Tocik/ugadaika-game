from typing import Literal

from pydantic import BaseModel, Field

from app.models.catalog import CatalogItem, CategoryItemSummary

DetectiveMood = Literal[
    "curious",
    "thinking",
    "excited",
    "confident",
    "surprised",
    "celebrating",
    "confused",
]

DetectiveAnswerChoice = Literal["yes", "no", "unknown"]
DetectiveStatus = Literal["question", "guess", "won", "contradiction"]
HintsStatus = Literal["playing", "won", "lost"]


class BinaryCard(BaseModel):
    """Single binary card in Classic mode."""

    card_index: int = Field(ge=0, le=4)
    weight: int
    title: str
    items: list[CategoryItemSummary]


class ClassicCardsResponse(BaseModel):
    """Response payload for GET /api/games/classic/{category_id}/cards."""

    category_id: str
    category_title: str
    cards: list[BinaryCard]


class ClassicGuessRequest(BaseModel):
    """Request payload for POST /api/games/classic/guess."""

    category_id: str = Field(min_length=1)
    answers: list[bool] = Field(min_length=5, max_length=5)


class ClassicXRayCard(BaseModel):
    """Single card contribution in Classic mode X-Ray trace."""

    card_index: int = Field(ge=1, le=5)
    weight: int
    answer: bool
    contributed_value: int


class ClassicXRayTrace(BaseModel):
    """Binary decomposition trace for Classic mode."""

    target_id: int = Field(ge=1)
    binary_representation: str
    formula: str
    cards: list[ClassicXRayCard]


class ClassicGuessResponse(BaseModel):
    """Response payload for POST /api/games/classic/guess."""

    guessed_number: int = Field(ge=1)
    item: CatalogItem
    detective_mood: DetectiveMood
    detective_message: str
    xray_trace: ClassicXRayTrace | None = None


class DetectiveStartRequest(BaseModel):
    """Request payload for POST /api/games/detective/start."""

    category_id: str = Field(min_length=1)


class DetectiveQuestion(BaseModel):
    """Question presented by the detective."""

    trait_key: str
    text: str


class DetectiveAnswerRequest(BaseModel):
    """Request payload for POST /api/games/detective/{session_id}/answer."""

    answer: DetectiveAnswerChoice


class DetectiveConfirmRequest(BaseModel):
    """Request payload for POST /api/games/detective/{session_id}/confirm."""

    confirmed: bool


class DetectiveXRayStep(BaseModel):
    """Single decision step in Detective mode X-Ray trace."""

    step_number: int = Field(ge=1)
    trait_key: str
    question_text: str
    answer: DetectiveAnswerChoice
    candidates_before: int = Field(ge=0)
    candidates_after: int = Field(ge=0)
    eliminated_count: int = Field(ge=0)
    information_gain: float = Field(ge=0.0)


class DetectiveXRayTrace(BaseModel):
    """Full decision log trace for Detective mode."""

    initial_count: int = Field(ge=1)
    total_questions: int = Field(ge=0)
    steps: list[DetectiveXRayStep]
    rejected_guesses: list[str] = Field(default_factory=list)


class DetectiveStateResponse(BaseModel):
    """Response payload representing the current state of a Detective game."""

    session_id: str
    category_id: str
    status: DetectiveStatus
    question_number: int = Field(ge=0)
    remaining_count: int = Field(ge=0)
    total_count: int = Field(ge=1)
    detective_mood: DetectiveMood
    detective_message: str
    question: DetectiveQuestion | None = None
    guess_item: CatalogItem | None = None
    xray_trace: DetectiveXRayTrace | None = None


class HintsStartRequest(BaseModel):
    """Request payload for POST /api/games/hints/start."""

    category_id: str = Field(min_length=1)


class HintsGuessRequest(BaseModel):
    """Request payload for POST /api/games/hints/{session_id}/guess."""

    guess: str = Field(min_length=1)


class HintsStateResponse(BaseModel):
    """Response payload representing the current state of a Hints game."""

    session_id: str
    category_id: str
    status: HintsStatus
    hints_revealed: list[str]
    total_hints: int = Field(ge=1)
    attempts_count: int = Field(ge=0)
    detective_mood: DetectiveMood
    detective_message: str
    is_correct: bool | None = None
    revealed_item: CatalogItem | None = None
