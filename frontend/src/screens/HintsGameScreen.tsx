import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  Flag,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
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
import { getAccentTheme } from '../utils/theme'

interface HintsGameScreenProps {
  category: CategorySummary
  onComplete: (result: GameResultData) => void
  onBackToModes: () => void
}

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

  const accent = getAccentTheme(category.accent_color)

  const initSession = useCallback(async () => {
    return startHintsGame(category.id)
  }, [category.id])

  useEffect(() => {
    let cancelled = false
    void initSession()
      .then((state) => {
        if (!cancelled) {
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
      setValidationError('Введите ваш вариант ответа перед проверкой.')
      return
    }

    setValidationError(null)
    setApiError(null)
    setIsBusy(true)

    try {
      const nextState = await submitHintsGuess(gameState.session_id, trimmed)
      if (nextState.status === 'won' && nextState.revealed_item) {
        onComplete({
          mode: 'hints',
          category,
          item: nextState.revealed_item,
          outcome: 'won',
          detectiveMood: nextState.detective_mood,
          detectiveMessage: nextState.detective_message,
          statLabel: `Угадано с ${nextState.attempts_count}-й попытки (подсказок: ${nextState.hints_revealed.length})`,
        })
        return
      }
      setGameState(nextState)
      setGuessInput('')
    } catch (err) {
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
      setGameState(nextState)
    } catch (err) {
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
        onComplete({
          mode: 'hints',
          category,
          item: lostState.revealed_item,
          outcome: 'lost',
          detectiveMood: lostState.detective_mood,
          detectiveMessage: lostState.detective_message,
          statLabel: `Раскрыто после сдачи (попыток: ${lostState.attempts_count})`,
        })
        return
      }
      setGameState(lostState)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Не удалось завершить партию.')
    } finally {
      setIsBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        <p className="text-sm font-medium">Детектив загадывает объект...</p>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <p className="mt-3 text-sm font-medium text-rose-800 dark:text-rose-200">
          {apiError ?? 'Не удалось запустить игру.'}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => void handleRetryStart()}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Повторить
          </button>
          <button
            type="button"
            onClick={onBackToModes}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToModes}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          К режимам
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${accent.badge}`}>
            {category.title}
          </span>
          <span className="rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Подсказок: {gameState.hints_revealed.length} / {gameState.total_hints}
          </span>
          <span className="rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Попыток: {gameState.attempts_count}
          </span>
        </div>
      </div>

      {/* Детектив */}
      <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
        <DetectiveAvatar
          mood={gameState.detective_mood}
          size="sm"
          message={gameState.detective_message}
        />
      </div>

      {/* Карточки подсказок */}
      <div className="space-y-3">
        <AnimatePresence>
          {gameState.hints_revealed.map((hint, index) => (
            <motion.div
              key={`${index}-${hint}`}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="flex items-start gap-3.5 rounded-2xl border border-amber-200/80 bg-white/95 p-4 shadow-sm dark:border-amber-500/25 dark:bg-slate-900/90"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                <Lightbulb className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-[11px] font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                  Подсказка №{index + 1}
                </span>
                <p className="mt-0.5 text-sm leading-relaxed font-medium text-slate-800 sm:text-base dark:text-slate-100">
                  {hint}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Форма ввода ответа и кнопки действий */}
      <div className="mt-6 rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-lg backdrop-blur-md sm:p-6 dark:border-slate-800 dark:bg-slate-900/95">
        <form onSubmit={(event) => void handleGuessSubmit(event)} className="space-y-3">
          <label
            htmlFor="hints-guess-input"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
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
              className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-base font-bold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Проверить
            </button>
          </div>
        </form>

        {(validationError || apiError) && (
          <p className="mt-2.5 text-sm font-medium text-rose-600 dark:text-rose-400">
            {validationError ?? apiError}
          </p>
        )}

        {gameState.is_correct === false && !validationError && !apiError && (
          <p className="mt-2.5 text-sm font-medium text-amber-600 dark:text-amber-400">
            Попытка №{gameState.attempts_count} не совпала. Попробуйте уточнить название или
            откройте ещё подсказку!
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={isBusy || allHintsOpened}
            onClick={() => void handleNextHint()}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
          >
            <Sparkles className="h-4 w-4" />
            {allHintsOpened ? 'Все 4 подсказки открыты' : 'Следующая подсказка'}
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleGiveUp()}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <Flag className="h-4 w-4" />
            Сдаться
          </button>
        </div>
      </div>
    </motion.div>
  )
}
