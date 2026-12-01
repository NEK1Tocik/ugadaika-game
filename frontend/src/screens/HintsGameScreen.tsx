import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  Flag,
  Lightbulb,
  Loader2,
  Send,
} from 'lucide-react'
import {
  giveUpHintsGame,
  requestNextHint,
  startHintsGame,
  submitHintsGuess,
} from '../api/client'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type {
  CategorySummary,
  GameResultData,
  HintsStateResponse,
} from '../types/game'
import { playCardFlip, playError, playSuccess } from '../utils/sound'
import { getCategoryAccent } from '../utils/theme'

interface HintsGameScreenProps {
  category: CategorySummary
  onComplete: (result: GameResultData) => void
  onBackToModes: () => void
}

const CLUE_COLORS = [
  {
    badge: 'bg-[#0EA5E9] text-white border-[#0369A1]',
    label: 'text-[#0369A1] dark:text-sky-400',
  },
  {
    badge: 'bg-[#F59E0B] text-[#1E2430] border-[#B45309]',
    label: 'text-[#B45309] dark:text-amber-400',
  },
  {
    badge: 'bg-[#10B981] text-white border-[#047857]',
    label: 'text-[#047857] dark:text-emerald-400',
  },
  {
    badge: 'bg-[#FF6B4A] text-white border-[#C94326]',
    label: 'text-[#C94326] dark:text-[#FF6B4A]',
  },
]

export function HintsGameScreen({
  category,
  onComplete,
  onBackToModes,
}: HintsGameScreenProps) {
  const [gameState, setGameState] = useState<HintsStateResponse | null>(null)
  const [guessInput, setGuessInput] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const startedAtRef = useRef<number | null>(null)

  const accent = getCategoryAccent(category.id, category.accent_color)

  const initSession = useCallback(async () => {
    return startHintsGame(category.id)
  }, [category.id])

  useEffect(() => {
    let cancelled = false
    void initSession()
      .then((state) => {
        if (!cancelled) {
          startedAtRef.current = performance.now()
          setGameState(state)
          setIsLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setApiError(
            err instanceof Error ? err.message : 'Ошибка старта игры по подсказкам.',
          )
          setIsLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [initSession])

  const handleRetryStart = async () => {
    setIsLoading(true)
    setApiError(null)
    try {
      const state = await initSession()
      setGameState(state)
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Ошибка старта игры по подсказкам.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleGuessSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!gameState || isBusy) return

    const trimmed = guessInput.trim()
    if (!trimmed) {
      playError()
      setValidationError('Введите ваш вариант ответа перед проверкой.')
      return
    }

    setValidationError(null)
    setApiError(null)
    setIsBusy(true)

    try {
      const nextState = await submitHintsGuess(gameState.session_id, trimmed)
      if (nextState.status === 'won' && nextState.revealed_item) {
        playSuccess()
        const durationSeconds =
          startedAtRef.current !== null
            ? Number(((performance.now() - startedAtRef.current) / 1000).toFixed(1))
            : 0
        onComplete({
          mode: 'hints',
          category,
          item: nextState.revealed_item,
          outcome: 'won',
          detectiveMood: nextState.detective_mood,
          detectiveMessage: nextState.detective_message,
          statLabel: `Угадано с ${nextState.attempts_count}-й попытки (подсказок: ${nextState.hints_revealed.length})`,
          stepsCount: nextState.hints_revealed.length,
          sessionId: nextState.session_id,
          durationSeconds,
        })
        return
      }
      playError()
      setGameState(nextState)
      setGuessInput('')
    } catch (err) {
      playError()
      setApiError(err instanceof Error ? err.message : 'Ошибка проверки ответа.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleNextHint = async () => {
    if (!gameState || isBusy) return
    setApiError(null)
    setIsBusy(true)
    try {
      const nextState = await requestNextHint(gameState.session_id)
      playCardFlip()
      setGameState(nextState)
    } catch (err) {
      playError()
      setApiError(err instanceof Error ? err.message : 'Не удалось открыть подсказку.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleGiveUp = async () => {
    if (!gameState || isBusy) return
    setApiError(null)
    setIsBusy(true)
    try {
      const lostState = await giveUpHintsGame(gameState.session_id)
      if (lostState.revealed_item) {
        const durationSeconds =
          startedAtRef.current !== null
            ? Number(((performance.now() - startedAtRef.current) / 1000).toFixed(1))
            : 0
        onComplete({
          mode: 'hints',
          category,
          item: lostState.revealed_item,
          outcome: 'lost',
          detectiveMood: lostState.detective_mood,
          detectiveMessage: lostState.detective_message,
          statLabel: `Раскрыто после сдачи (попыток: ${lostState.attempts_count})`,
          stepsCount: lostState.hints_revealed.length,
          sessionId: lostState.session_id,
          durationSeconds,
        })
        return
      }
      setGameState(lostState)
    } catch (err) {
      playError()
      setApiError(err instanceof Error ? err.message : 'Не удалось завершить партию.')
    } finally {
      setIsBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-[#5A6275] dark:text-[#A6ADC2]">
        <Loader2 className="h-8 w-8 animate-spin text-[#14B8A6]" />
        <p className="text-sm font-semibold">Детектив подбирает загадку...</p>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="tactile-card mx-auto my-12 max-w-md p-6 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-[#F43F5E]" />
        <p className="mt-3 text-sm font-semibold text-[#1E2430] dark:text-[#F8F5EE]">
          {apiError ?? 'Не удалось запустить игру.'}
        </p>
        <div className="mt-4 flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRetryStart()}
            className="tactile-btn-base tactile-btn-primary font-heading rounded-xl px-4 py-2 text-sm font-bold"
          >
            Повторить
          </button>
          <button
            type="button"
            onClick={onBackToModes}
            className="tactile-btn-base tactile-btn-neutral font-heading rounded-xl px-4 py-2 text-sm font-bold"
          >
            Назад
          </button>
        </div>
      </div>
    )
  }

  const allHintsOpened = gameState.hints_revealed.length >= gameState.total_hints

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToModes}
          className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          К режимам
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`font-heading rounded-lg px-3 py-1 text-xs font-bold ${accent.badge}`}>
            {category.title}
          </span>
          <span className="font-heading rounded-lg border-2 border-[#0F766E]/30 bg-teal-100 px-3 py-1 text-xs font-bold text-[#0F766E] dark:border-teal-500/40 dark:bg-teal-900/40 dark:text-teal-300">
            Улик: {gameState.hints_revealed.length} / {gameState.total_hints}
          </span>
          <span className="font-heading rounded-lg border-2 border-[#1E2430]/15 bg-white px-3 py-1 text-xs font-bold text-[#1E2430] dark:border-[#353A4E] dark:bg-[#232634] dark:text-[#F8F5EE]">
            Попыток: {gameState.attempts_count}
          </span>
        </div>
      </div>

      {/* Детектив с комиксным облачком */}
      <div className="mb-6">
        <DetectiveAvatar
          mood={gameState.detective_mood}
          size="sm"
          message={gameState.detective_message}
        />
      </div>

      {/* Пронумерованные яркие карточки-улики */}
      <div className="space-y-3">
        <AnimatePresence>
          {gameState.hints_revealed.map((hint, index) => {
            const clueStyle = CLUE_COLORS[index % CLUE_COLORS.length]
            return (
              <motion.div
                key={`${index}-${hint}`}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22 }}
                className="tactile-card flex items-start gap-4 p-4"
              >
                <div
                  className={`font-heading flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 text-base font-extrabold ${clueStyle.badge}`}
                >
                  {index + 1}
                </div>
                <div>
                  <span
                    className={`font-heading block text-xs font-extrabold tracking-wider uppercase ${clueStyle.label}`}
                  >
                    Улика №{index + 1}
                  </span>
                  <p className="mt-1 text-sm leading-relaxed font-medium text-[#1E2430] sm:text-base dark:text-[#F8F5EE]">
                    {hint}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {/* Форма ввода ответа и кнопки действий */}
      <div className="tactile-card mt-6 overflow-hidden">
        <div className="h-2.5 w-full bg-[#14B8A6]" />
        <div className="p-5 sm:p-6">
          <form onSubmit={(event) => void handleGuessSubmit(event)} className="space-y-3">
            <label
              htmlFor="hints-guess-input"
              className="font-heading block text-sm font-bold text-[#1E2430] dark:text-[#F8F5EE]"
            >
              Ваш вариант ответа
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="hints-guess-input"
                type="text"
                value={guessInput}
                onChange={(event) => {
                  setGuessInput(event.target.value)
                  if (validationError) setValidationError(null)
                }}
                placeholder="Например: Лев, Санкт-Петербург или Александр..."
                autoFocus
                disabled={isBusy}
                className="flex-1 rounded-2xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] px-4 py-3.5 text-base font-medium text-[#1E2430] outline-none transition focus:border-[#14B8A6] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE] dark:focus:border-[#14B8A6]"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-extrabold"
              >
                <Send className="h-4 w-4" />
                Проверить
              </button>
            </div>
          </form>

          {(validationError || apiError) && (
            <p className="mt-2.5 text-sm font-bold text-[#F43F5E]">
              {validationError ?? apiError}
            </p>
          )}

          {gameState.is_correct === false && !validationError && !apiError && (
            <p className="mt-2.5 text-sm font-semibold text-[#B45309] dark:text-[#FBBF24]">
              Попытка №{gameState.attempts_count} не совпала. Попробуйте другой вариант или
              откройте следующую улику!
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#1E2430]/10 pt-4 dark:border-[#353A4E]">
            <button
              type="button"
              disabled={isBusy || allHintsOpened}
              onClick={() => void handleNextHint()}
              className="tactile-btn-base tactile-btn-amber font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold"
            >
              <Lightbulb className="h-4 w-4" />
              {allHintsOpened ? 'Все 4 улики открыты' : 'Следующая подсказка'}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleGiveUp()}
              className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
            >
              <Flag className="h-4 w-4" />
              Сдаться
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
