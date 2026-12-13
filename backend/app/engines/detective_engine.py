import math
from dataclasses import dataclass, field
from uuid import uuid4

from app.models.catalog import CatalogItem
from app.models.game import (
    DetectiveAnswerChoice,
    DetectiveMood,
    DetectiveQuestion,
    DetectiveStateResponse,
    DetectiveStatus,
    DetectiveXRayStep,
    DetectiveXRayTrace,
)
from app.services.catalog_service import CatalogService


class SessionNotFoundError(KeyError):
    """Raised when a session ID does not exist."""


class InvalidSessionStateError(ValueError):
    """Raised when an action is invalid for the current session state."""


@dataclass
class DetectiveSession:
    """In-memory state of an active Detective game session."""

    session_id: str
    category_id: str
    total_count: int
    candidates: list[CatalogItem]
    asked_traits: set[str] = field(default_factory=set)
    rejected_ids: set[int] = field(default_factory=set)
    rejected_guesses: list[str] = field(default_factory=list)
    decision_log: list[DetectiveXRayStep] = field(default_factory=list)
    current_trait: str | None = None
    current_guess: CatalogItem | None = None
    question_number: int = 0
    status: DetectiveStatus = "question"


class DetectiveEngine:
    """Adaptive Akinator-style guessing engine using binary split information gain."""

    def __init__(self, catalog_service: CatalogService) -> None:
        self._catalog_service = catalog_service
        self._sessions: dict[str, DetectiveSession] = {}

    def start_session(self, category_id: str) -> DetectiveStateResponse:
        """Start a new detective session for the selected category."""
        catalog = self._catalog_service.get_category(category_id)
        session_id = str(uuid4())
        candidates = sorted(catalog.items, key=lambda item: item.id)

        session = DetectiveSession(
            session_id=session_id,
            category_id=catalog.id,
            total_count=len(candidates),
            candidates=candidates,
        )

        best_trait = self._select_best_trait(
            candidates=session.candidates,
            questions=catalog.questions,
            asked_traits=session.asked_traits,
        )

        if best_trait is None:
            session.status = "guess"
            session.current_guess = session.candidates[0]
            self._sessions[session_id] = session
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="confident",
                message=f"Я сразу готов назвать ответ: это «{session.current_guess.name}»?",
            )

        session.status = "question"
        session.current_trait = best_trait
        session.question_number = 1
        self._sessions[session_id] = session

        return self._build_response(
            session=session,
            questions=catalog.questions,
            mood="curious",
            message=(
                f"Начинаем расследование по категории «{catalog.title}»! "
                f"На старте у меня {session.total_count} вариантов."
            ),
        )

    def answer_question(
        self, session_id: str, answer: DetectiveAnswerChoice
    ) -> DetectiveStateResponse:
        """Process yes/no/unknown response for the current question."""
        session = self._get_session(session_id)
        if session.status != "question" or session.current_trait is None:
            raise InvalidSessionStateError(
                "Сейчас детектив не ожидает ответа на вопрос."
            )

        catalog = self._catalog_service.get_category(session.category_id)
        trait_key = session.current_trait
        candidates_before = len(session.candidates)
        info_gain = self._compute_information_gain(session.candidates, trait_key)
        session.asked_traits.add(trait_key)
        session.current_trait = None

        if answer == "yes":
            session.candidates = [
                item for item in session.candidates if item.traits[trait_key]
            ]
        elif answer == "no":
            session.candidates = [
                item for item in session.candidates if not item.traits[trait_key]
            ]
        # For "unknown", keep all remaining candidates intact.

        remaining = len(session.candidates)
        session.decision_log.append(
            DetectiveXRayStep(
                step_number=len(session.decision_log) + 1,
                trait_key=trait_key,
                question_text=catalog.questions[trait_key],
                answer=answer,
                candidates_before=candidates_before,
                candidates_after=remaining,
                eliminated_count=max(0, candidates_before - remaining),
                information_gain=info_gain,
            )
        )
        if remaining == 0:
            session.status = "contradiction"
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="confused",
                message=(
                    "Хм, похоже в ответах возникло противоречие — в каталоге не осталось "
                    "ни одного подходящего варианта. Начните новую партию, чтобы попробовать снова."
                ),
            )

        if remaining == 1:
            session.status = "guess"
            session.current_guess = session.candidates[0]
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="confident",
                message=(
                    f"Эврика! Все улики сходятся на одном варианте. "
                    f"Вы загадали «{session.current_guess.name}»?"
                ),
            )

        next_trait = self._select_best_trait(
            candidates=session.candidates,
            questions=catalog.questions,
            asked_traits=session.asked_traits,
        )

        if next_trait is None:
            session.status = "guess"
            session.current_guess = session.candidates[0]
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="thinking",
                message=(
                    f"Вопросы с точным разделением закончились, но у меня есть версия "
                    f"(подходит вариантов: {remaining}). Это «{session.current_guess.name}»?"
                ),
            )

        session.status = "question"
        session.current_trait = next_trait
        session.question_number += 1

        mood, message = self._question_feedback(
            remaining=remaining,
            total=session.total_count,
            last_answer=answer,
        )
        return self._build_response(
            session=session,
            questions=catalog.questions,
            mood=mood,
            message=message,
        )

    def confirm_guess(
        self, session_id: str, confirmed: bool
    ) -> DetectiveStateResponse:
        """Handle confirmation or rejection of the detective's current guess."""
        session = self._get_session(session_id)
        if session.status != "guess" or session.current_guess is None:
            raise InvalidSessionStateError(
                "Сейчас детектив не предлагает догадку для подтверждения."
            )

        catalog = self._catalog_service.get_category(session.category_id)
        guessed_item = session.current_guess

        if confirmed:
            session.status = "won"
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="celebrating",
                message=(
                    f"Дело раскрыто! Я так и знал, что это «{guessed_item.name}» "
                    f"(вопросов задано: {session.question_number})."
                ),
                include_xray=True,
            )

        # Reject current guess and continue searching among remaining candidates.
        session.rejected_ids.add(guessed_item.id)
        if guessed_item.name not in session.rejected_guesses:
            session.rejected_guesses.append(guessed_item.name)
        session.candidates = [
            item
            for item in session.candidates
            if item.id != guessed_item.id and item.id not in session.rejected_ids
        ]
        session.current_guess = None
        remaining = len(session.candidates)

        if remaining == 0:
            session.status = "contradiction"
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="confused",
                message=(
                    "Ого, не угадал, и других подходящих вариантов не осталось! "
                    "Возможно, на один из вопросов был дан неточный ответ."
                ),
            )

        if remaining == 1:
            session.status = "guess"
            session.current_guess = session.candidates[0]
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="surprised",
                message=(
                    f"Вот это поворот! Тогда остаётся последний кандидат — "
                    f"это «{session.current_guess.name}»?"
                ),
                include_xray=True,
            )

        next_trait = self._select_best_trait(
            candidates=session.candidates,
            questions=catalog.questions,
            asked_traits=session.asked_traits,
        )

        if next_trait is None:
            session.status = "guess"
            session.current_guess = session.candidates[0]
            return self._build_response(
                session=session,
                questions=catalog.questions,
                mood="surprised",
                message=(
                    f"Не попал! Попробую следующую версию из оставшихся {remaining}: "
                    f"это «{session.current_guess.name}»?"
                ),
                include_xray=True,
            )

        session.status = "question"
        session.current_trait = next_trait
        session.question_number += 1

        return self._build_response(
            session=session,
            questions=catalog.questions,
            mood="surprised",
            message=(
                f"Принято, исключаю «{guessed_item.name}» и продолжаю поиск! "
                f"Осталось вариантов: {remaining}."
            ),
            include_xray=True,
        )

    def get_session_state(self, session_id: str) -> DetectiveStateResponse:
        """Return current state of an active session (for inspection/tests)."""
        session = self._get_session(session_id)
        catalog = self._catalog_service.get_category(session.category_id)
        return self._build_response(
            session=session,
            questions=catalog.questions,
            mood="curious",
            message="Текущее состояние расследования.",
        )

    def _get_session(self, session_id: str) -> DetectiveSession:
        if session_id not in self._sessions:
            raise SessionNotFoundError(f"Сессия детектива '{session_id}' не найдена.")
        return self._sessions[session_id]

    @staticmethod
    def _select_best_trait(
        candidates: list[CatalogItem],
        questions: dict[str, str],
        asked_traits: set[str],
    ) -> str | None:
        """Select the unasked trait that splits candidates closest to 50/50."""
        total = len(candidates)
        if total <= 1:
            return None

        best_trait: str | None = None
        best_imbalance: int | None = None

        for trait_key in questions:
            if trait_key in asked_traits:
                continue
            yes_count = sum(1 for item in candidates if item.traits[trait_key])
            no_count = total - yes_count
            if yes_count == 0 or no_count == 0:
                continue
            imbalance = abs(yes_count - no_count)
            if best_imbalance is None or imbalance < best_imbalance:
                best_imbalance = imbalance
                best_trait = trait_key
                if imbalance <= 1:
                    break

        return best_trait

    @staticmethod
    def _compute_information_gain(
        candidates: list[CatalogItem], trait_key: str
    ) -> float:
        """Compute binary split entropy (bits) of asking trait_key over candidates."""
        total = len(candidates)
        if total <= 1:
            return 0.0
        yes_count = sum(1 for item in candidates if item.traits[trait_key])
        no_count = total - yes_count
        if yes_count == 0 or no_count == 0:
            return 0.0
        p_yes = yes_count / total
        p_no = no_count / total
        entropy = -(p_yes * math.log2(p_yes) + p_no * math.log2(p_no))
        return round(entropy, 2)

    @staticmethod
    def _question_feedback(
        remaining: int,
        total: int,
        last_answer: DetectiveAnswerChoice,
    ) -> tuple[DetectiveMood, str]:
        if last_answer == "unknown":
            return (
                "thinking",
                f"Ничего страшного, пропустим этот вопрос. В списке по-прежнему вариантов: {remaining}.",
            )
        if remaining <= 4:
            return (
                "excited",
                f"Круг подозреваемых сузился до {remaining}! Я совсем близко к разгадке!",
            )
        if remaining <= max(6, total // 3):
            return (
                "confident",
                f"Отличная зацепка! Круг подозреваемых сузился до {remaining}.",
            )
        return (
            "thinking",
            f"Записал в блокнот. Теперь рассматриваю вариантов: {remaining}.",
        )

    @staticmethod
    def _build_response(
        session: DetectiveSession,
        questions: dict[str, str],
        mood: DetectiveMood,
        message: str,
        include_xray: bool = False,
    ) -> DetectiveStateResponse:
        question = (
            DetectiveQuestion(
                trait_key=session.current_trait,
                text=questions[session.current_trait],
            )
            if session.status == "question" and session.current_trait is not None
            else None
        )
        guess_item = (
            session.current_guess
            if session.status in ("guess", "won")
            else None
        )
        should_attach_xray = include_xray or session.status in ("won", "contradiction")
        xray_trace = (
            DetectiveXRayTrace(
                initial_count=session.total_count,
                total_questions=len(session.decision_log),
                steps=list(session.decision_log),
                rejected_guesses=list(session.rejected_guesses),
            )
            if should_attach_xray
            else None
        )
        return DetectiveStateResponse(
            session_id=session.session_id,
            category_id=session.category_id,
            status=session.status,
            question_number=session.question_number,
            remaining_count=len(session.candidates),
            total_count=session.total_count,
            detective_mood=mood,
            detective_message=message,
            question=question,
            guess_item=guess_item,
            xray_trace=xray_trace,
        )
