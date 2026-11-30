import random
import re
from dataclasses import dataclass
from uuid import uuid4

from app.engines.detective_engine import InvalidSessionStateError, SessionNotFoundError
from app.models.catalog import CatalogItem
from app.models.game import DetectiveMood, HintsStateResponse, HintsStatus
from app.services.catalog_service import CatalogService


def normalize_guess_text(text: str) -> str:
    """Normalize user guess text for tolerant Russian comparison."""
    cleaned = re.sub(r"\s+", " ", text.strip().lower())
    return cleaned.replace("ё", "е")


@dataclass
class HintsSession:
    """In-memory state of an active Hints game session."""

    session_id: str
    category_id: str
    target_item: CatalogItem
    hints_count: int = 1
    attempts_count: int = 0
    status: HintsStatus = "playing"


class HintsEngine:
    """Reverse guessing mode where the detective gives progressive hints."""

    def __init__(self, catalog_service: CatalogService) -> None:
        self._catalog_service = catalog_service
        self._sessions: dict[str, HintsSession] = {}

    def start_session(
        self, category_id: str, item_id: int | None = None
    ) -> HintsStateResponse:
        """Start a new Hints session by picking a random (or specified) item."""
        catalog = self._catalog_service.get_category(category_id)
        if item_id is not None:
            matched = [item for item in catalog.items if item.id == item_id]
            if not matched:
                raise InvalidSessionStateError(
                    f"Объект с id={item_id} не найден в категории '{category_id}'."
                )
            target = matched[0]
        else:
            target = random.choice(catalog.items)

        session_id = str(uuid4())
        session = HintsSession(
            session_id=session_id,
            category_id=catalog.id,
            target_item=target,
            hints_count=1,
        )
        self._sessions[session_id] = session

        return self._build_response(
            session=session,
            mood="curious",
            message=(
                f"Я загадал объект из категории «{catalog.title}»! "
                "Вот первая подсказка — попробуйте угадать."
            ),
        )

    def submit_guess(self, session_id: str, guess: str) -> HintsStateResponse:
        """Check the player's text guess against the hidden item name and aliases."""
        session = self._get_session(session_id)
        if session.status != "playing":
            raise InvalidSessionStateError("Эта партия уже завершена.")

        normalized_guess = normalize_guess_text(guess)
        if not normalized_guess:
            raise InvalidSessionStateError("Введите непустой вариант ответа.")

        session.attempts_count += 1
        target = session.target_item
        accepted_answers = {
            normalize_guess_text(target.name),
            *(normalize_guess_text(alias) for alias in target.aliases),
        }

        if normalized_guess in accepted_answers:
            session.status = "won"
            return self._build_response(
                session=session,
                mood="celebrating",
                message=(
                    f"Верно! Это «{target.name}»! Вы угадали с {session.attempts_count}-й "
                    f"попытки, использовав подсказок: {session.hints_count}."
                ),
                is_correct=True,
            )

        all_opened = session.hints_count >= len(target.hints)
        message = (
            "Пока мимо! Все 4 подсказки уже открыты — подумайте ещё или можете сдаться."
            if all_opened
            else "Пока мимо! Попробуйте другой вариант или откройте ещё одну подсказку."
        )
        return self._build_response(
            session=session,
            mood="thinking",
            message=message,
            is_correct=False,
        )

    def next_hint(self, session_id: str) -> HintsStateResponse:
        """Reveal the next hint in the current session."""
        session = self._get_session(session_id)
        if session.status != "playing":
            raise InvalidSessionStateError("Нельзя открыть подсказку: партия уже завершена.")

        total_hints = len(session.target_item.hints)
        if session.hints_count < total_hints:
            session.hints_count += 1
            return self._build_response(
                session=session,
                mood="excited",
                message=f"Открыта подсказка №{session.hints_count} из {total_hints}!",
            )

        return self._build_response(
            session=session,
            mood="surprised",
            message="Все доступные подсказки уже открыты! Самое время дать ответ.",
        )

    def give_up(self, session_id: str) -> HintsStateResponse:
        """End the session early and reveal the hidden item."""
        session = self._get_session(session_id)
        if session.status != "playing":
            raise InvalidSessionStateError("Эта партия уже завершена.")

        session.status = "lost"
        return self._build_response(
            session=session,
            mood="surprised",
            message=(
                f"Ничего страшного! Я загадал «{session.target_item.name}». "
                "Прочитайте интересный факт и попробуйте снова!"
            ),
            is_correct=False,
        )

    def _get_session(self, session_id: str) -> HintsSession:
        if session_id not in self._sessions:
            raise SessionNotFoundError(f"Сессия подсказок '{session_id}' не найдена.")
        return self._sessions[session_id]

    @staticmethod
    def _build_response(
        session: HintsSession,
        mood: DetectiveMood,
        message: str,
        is_correct: bool | None = None,
    ) -> HintsStateResponse:
        target = session.target_item
        revealed_item = target if session.status in ("won", "lost") else None
        return HintsStateResponse(
            session_id=session.session_id,
            category_id=session.category_id,
            status=session.status,
            hints_revealed=target.hints[: session.hints_count],
            total_hints=len(target.hints),
            attempts_count=session.attempts_count,
            detective_mood=mood,
            detective_message=message,
            is_correct=is_correct,
            revealed_item=revealed_item,
        )
