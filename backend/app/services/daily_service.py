import hashlib
from dataclasses import dataclass, field
from datetime import date, datetime

from app.engines.detective_engine import InvalidSessionStateError
from app.engines.hints_engine import normalize_guess_text
from app.models.catalog import CatalogItem
from app.models.daily import DailyCompletionResult, DailyStatusResponse
from app.models.game import DetectiveMood
from app.services.catalog_service import CatalogService
from app.services.progression_service import ProgressionService
from app.services.storage import DEFAULT_GUEST_ID, StorageService

DAILY_EPOCH = date(2026, 1, 1)


@dataclass
class DailyProgressState:
    """In-memory active daily session progress for one owner on one date."""

    hints_revealed: int = 1
    attempts: int = 0
    wrong_guesses: list[str] = field(default_factory=list)
    last_message: str = "Секретное дело дня ждёт расследования! Прочтите первую улику."
    last_mood: DetectiveMood = "curious"


class DailyService:
    """Deterministic Daily Case engine and completion persistence coordinator."""

    def __init__(
        self,
        catalog_service: CatalogService,
        storage_service: StorageService,
        progression_service: ProgressionService | None = None,
    ) -> None:
        self._catalog_service = catalog_service
        self._storage_service = storage_service
        self._progression_service = progression_service or ProgressionService()
        self._active_states: dict[tuple[str, str], DailyProgressState] = {}

    @staticmethod
    def resolve_date_key(date_key: str | None = None) -> str:
        """Return YYYY-MM-DD date string (current local calendar date by default)."""
        if date_key:
            date.fromisoformat(date_key)
            return date_key
        return datetime.now().date().isoformat()

    @staticmethod
    def _owner_cache_key(user_id: int | None, guest_id: str | None) -> str:
        if user_id is not None:
            return f"u:{user_id}"
        return f"g:{(guest_id or '').strip() or DEFAULT_GUEST_ID}"

    def select_item_for_date(self, date_key: str) -> tuple[str, str, CatalogItem, int]:
        """Deterministically pick a category and item from the full 93-item pool."""
        target_date = date.fromisoformat(date_key)
        case_number = max(1, (target_date - DAILY_EPOCH).days + 1)

        pool: list[tuple[str, str, CatalogItem]] = []
        for catalog in self._catalog_service.list_categories():
            for item in sorted(catalog.items, key=lambda x: x.id):
                pool.append((catalog.id, catalog.title, item))

        if not pool:
            raise InvalidSessionStateError("Каталог объектов пуст.")

        digest = hashlib.sha256(f"{date_key}:ugadaika-daily".encode("utf-8")).digest()
        idx = int.from_bytes(digest[:8], "big") % len(pool)
        cat_id, cat_title, item = pool[idx]
        return cat_id, cat_title, item, case_number

    @staticmethod
    def build_share_text(
        case_number: int,
        category_title: str,
        won: bool,
        hints_used: int,
    ) -> str:
        """Build a spoiler-free share summary string."""
        if won:
            clamped = max(1, min(4, hints_used))
            blocks = "🟩" * clamped + "⬜" * (4 - clamped)
            result_line = f"{blocks} ({clamped}/4)"
        else:
            result_line = "🟥🟥🟥🟥 (не раскрыто)"

        return (
            f"🕵️ Угадай-ка • Дело дня #{case_number}\n"
            f"Категория: {category_title}\n"
            f"Результат: {result_line}"
        )

    def get_today_status(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
        date_key: str | None = None,
    ) -> DailyStatusResponse:
        """Return today's Daily Case status (playing or already completed)."""
        resolved_date = self.resolve_date_key(date_key)
        cat_id, cat_title, item, case_number = self.select_item_for_date(resolved_date)
        daily_streak = self._storage_service.get_daily_streak(
            today_key=resolved_date, user_id=user_id, guest_id=guest_id
        )

        stored = self._storage_service.get_daily_completion(
            date_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        if stored is not None:
            won = bool(stored["won"])
            hints_used = int(stored["hints_used"])
            attempts = int(stored["attempts"])
            completed_at = str(stored["completed_at"])
            stats = self._storage_service.get_stats(user_id=user_id, guest_id=guest_id)
            share_text = self.build_share_text(case_number, cat_title, won, hints_used)
            xp_earned = self._progression_service.calculate_daily_xp(won=won)
            message = (
                f"Дело дня #{case_number} раскрыто! Загаданный объект — «{item.name}»."
                if won
                else f"Дело дня #{case_number} закрыто. Правильный ответ — «{item.name}»."
            )
            return DailyStatusResponse(
                date_key=resolved_date,
                case_number=case_number,
                category_id=cat_id,
                category_title=cat_title,
                completed=True,
                status="won" if won else "lost",
                hints_revealed=hints_used,
                total_hints=len(item.hints),
                hints=item.hints[:hints_used],
                attempts=attempts,
                wrong_guesses=[],
                message=message,
                mood="celebrating" if won else "surprised",
                daily_streak=daily_streak,
                completion=DailyCompletionResult(
                    won=won,
                    hints_used=hints_used,
                    attempts=attempts,
                    completed_at=completed_at,
                    item=item,
                    xp_gained=xp_earned,
                    ranked_up=False,
                    is_new_discovery=False,
                    progression=stats.progression,
                    newly_unlocked_achievements=[],
                    share_text=share_text,
                ),
            )

        cache_key = (self._owner_cache_key(user_id, guest_id), resolved_date)
        state = self._active_states.setdefault(cache_key, DailyProgressState())
        return DailyStatusResponse(
            date_key=resolved_date,
            case_number=case_number,
            category_id=cat_id,
            category_title=cat_title,
            completed=False,
            status="playing",
            hints_revealed=state.hints_revealed,
            total_hints=len(item.hints),
            hints=item.hints[: state.hints_revealed],
            attempts=state.attempts,
            wrong_guesses=list(state.wrong_guesses),
            message=state.last_message,
            mood=state.last_mood,
            daily_streak=daily_streak,
            completion=None,
        )

    def submit_guess(
        self,
        guess: str,
        user_id: int | None = None,
        guest_id: str | None = None,
        date_key: str | None = None,
    ) -> DailyStatusResponse:
        """Check user's guess for today's Daily Case."""
        resolved_date = self.resolve_date_key(date_key)
        existing = self._storage_service.get_daily_completion(
            date_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        if existing is not None:
            raise InvalidSessionStateError("Сегодняшнее «Дело дня» уже завершено.")

        normalized_guess = normalize_guess_text(guess)
        if not normalized_guess:
            raise InvalidSessionStateError("Введите ваш вариант ответа.")

        cat_id, cat_title, item, case_number = self.select_item_for_date(resolved_date)
        cache_key = (self._owner_cache_key(user_id, guest_id), resolved_date)
        state = self._active_states.setdefault(cache_key, DailyProgressState())
        state.attempts += 1

        accepted = {normalize_guess_text(item.name)} | {
            normalize_guess_text(alias) for alias in item.aliases
        }
        if normalized_guess in accepted:
            return self._finalize_case(
                resolved_date=resolved_date,
                cache_key=cache_key,
                cat_id=cat_id,
                cat_title=cat_title,
                item=item,
                case_number=case_number,
                won=True,
                hints_used=state.hints_revealed,
                attempts=state.attempts,
                wrong_guesses=list(state.wrong_guesses),
                user_id=user_id,
                guest_id=guest_id,
            )

        trimmed = guess.strip()
        if trimmed and trimmed not in state.wrong_guesses:
            state.wrong_guesses.append(trimmed)

        if state.hints_revealed < len(item.hints):
            state.hints_revealed += 1
            state.last_mood = "thinking"
            state.last_message = (
                f"Мимо, «{trimmed}» не подходит! Я открыл улику №{state.hints_revealed} — попробуйте ещё раз."
            )
        else:
            state.last_mood = "surprised"
            state.last_message = (
                f"Нет, это не «{trimmed}». Все 4 улики открыты — подумайте ещё или вскройте ответ."
            )

        daily_streak = self._storage_service.get_daily_streak(
            today_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        return DailyStatusResponse(
            date_key=resolved_date,
            case_number=case_number,
            category_id=cat_id,
            category_title=cat_title,
            completed=False,
            status="playing",
            hints_revealed=state.hints_revealed,
            total_hints=len(item.hints),
            hints=item.hints[: state.hints_revealed],
            attempts=state.attempts,
            wrong_guesses=list(state.wrong_guesses),
            message=state.last_message,
            mood=state.last_mood,
            daily_streak=daily_streak,
            completion=None,
        )

    def reveal_next_hint(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
        date_key: str | None = None,
    ) -> DailyStatusResponse:
        """Reveal one more clue for today's Daily Case."""
        resolved_date = self.resolve_date_key(date_key)
        existing = self._storage_service.get_daily_completion(
            date_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        if existing is not None:
            raise InvalidSessionStateError("Сегодняшнее «Дело дня» уже завершено.")

        cat_id, cat_title, item, case_number = self.select_item_for_date(resolved_date)
        cache_key = (self._owner_cache_key(user_id, guest_id), resolved_date)
        state = self._active_states.setdefault(cache_key, DailyProgressState())

        if state.hints_revealed >= len(item.hints):
            raise InvalidSessionStateError("Все 4 улики уже открыты!")

        state.hints_revealed += 1
        state.last_mood = "thinking"
        state.last_message = f"Открыта улика №{state.hints_revealed} из {len(item.hints)}!"

        daily_streak = self._storage_service.get_daily_streak(
            today_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        return DailyStatusResponse(
            date_key=resolved_date,
            case_number=case_number,
            category_id=cat_id,
            category_title=cat_title,
            completed=False,
            status="playing",
            hints_revealed=state.hints_revealed,
            total_hints=len(item.hints),
            hints=item.hints[: state.hints_revealed],
            attempts=state.attempts,
            wrong_guesses=list(state.wrong_guesses),
            message=state.last_message,
            mood=state.last_mood,
            daily_streak=daily_streak,
            completion=None,
        )

    def give_up(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
        date_key: str | None = None,
    ) -> DailyStatusResponse:
        """Reveal the answer and close today's Daily Case as lost."""
        resolved_date = self.resolve_date_key(date_key)
        existing = self._storage_service.get_daily_completion(
            date_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        if existing is not None:
            raise InvalidSessionStateError("Сегодняшнее «Дело дня» уже завершено.")

        cat_id, cat_title, item, case_number = self.select_item_for_date(resolved_date)
        cache_key = (self._owner_cache_key(user_id, guest_id), resolved_date)
        state = self._active_states.setdefault(cache_key, DailyProgressState())

        return self._finalize_case(
            resolved_date=resolved_date,
            cache_key=cache_key,
            cat_id=cat_id,
            cat_title=cat_title,
            item=item,
            case_number=case_number,
            won=False,
            hints_used=len(item.hints),
            attempts=state.attempts,
            wrong_guesses=list(state.wrong_guesses),
            user_id=user_id,
            guest_id=guest_id,
        )

    def reset_cached_progress(
        self,
        user_id: int | None = None,
        guest_id: str | None = None,
    ) -> None:
        """Clear in-memory daily progress for an owner (e.g., on stats reset)."""
        owner_prefix = self._owner_cache_key(user_id, guest_id)
        stale_keys = [k for k in self._active_states if k[0] == owner_prefix]
        for k in stale_keys:
            self._active_states.pop(k, None)

    def _finalize_case(
        self,
        resolved_date: str,
        cache_key: tuple[str, str],
        cat_id: str,
        cat_title: str,
        item: CatalogItem,
        case_number: int,
        won: bool,
        hints_used: int,
        attempts: int,
        wrong_guesses: list[str],
        user_id: int | None,
        guest_id: str | None,
    ) -> DailyStatusResponse:
        (
            completed_at,
            is_new_discovery,
            newly_unlocked,
            progression,
            xp_gained,
            ranked_up,
        ) = self._storage_service.record_daily_completion(
            date_key=resolved_date,
            category_id=cat_id,
            item_id=item.id,
            target_name=item.name,
            won=won,
            hints_used=hints_used,
            attempts=attempts,
            user_id=user_id,
            guest_id=guest_id,
        )
        self._active_states.pop(cache_key, None)

        daily_streak = self._storage_service.get_daily_streak(
            today_key=resolved_date, user_id=user_id, guest_id=guest_id
        )
        share_text = self.build_share_text(case_number, cat_title, won, hints_used)
        message = (
            f"Блестяще! Вы раскрыли «Дело дня» #{case_number} — это «{item.name}»!"
            if won
            else f"Дело дня #{case_number} закрыто. Загаданный объект — «{item.name}»."
        )
        return DailyStatusResponse(
            date_key=resolved_date,
            case_number=case_number,
            category_id=cat_id,
            category_title=cat_title,
            completed=True,
            status="won" if won else "lost",
            hints_revealed=hints_used,
            total_hints=len(item.hints),
            hints=item.hints[:hints_used],
            attempts=attempts,
            wrong_guesses=wrong_guesses,
            message=message,
            mood="celebrating" if won else "surprised",
            daily_streak=daily_streak,
            completion=DailyCompletionResult(
                won=won,
                hints_used=hints_used,
                attempts=attempts,
                completed_at=completed_at,
                item=item,
                xp_gained=xp_gained,
                ranked_up=ranked_up,
                is_new_discovery=is_new_discovery,
                progression=progression,
                newly_unlocked_achievements=newly_unlocked,
                share_text=share_text,
            ),
        )
