import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  answerDetectiveQuestion,
  confirmDetectiveGuess,
  fetchCategoryItems,
  startDetectiveGame,
} from '../api/client'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type {
  CategoryItemSummary,
  CategorySummary,
  DetectiveAnswerChoice,
  DetectiveStateResponse,
  GameResultData,
} from '../types/game'
import { getAccentTheme } from '../utils/theme'

interface DetectiveGameScreenProps {
  category: CategorySummary
  onComplete: (result: GameResultData) => void
  onBackToModes: () => void
  onChangeCategory: () => void
}

export function DetectiveGameScreen({
  category,
  onComplete,
  onBackToModes,
  onChangeCategory,
}: DetectiveGameScreenProps) {
  const [gameState, setGameState] = useState<DetectiveStateResponse | null>(null)
  const [items, setItems] = useState<CategoryItemSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [cheatSheetOpen, setCheatSheetOpen] = useState(false)
  const [cheatQuery, setCheatQuery] = useState('')

  const accent = getAccentTheme(category.accent_color)

  const initSession = useCallback(async () => {
    const [sessionState, itemsRes] = await Promise.all([
      startDetectiveGame(category.id),
      fetchCategoryItems(category.id),
    ])
    return { sessionState, items: itemsRes.items }
  }, [category.id])

  useEffect(() => {
    let cancelled = false
    void initSession()
      .then((data) => {
        if (!cancelled) {
          setGameState(data.sessionState)
          setItems(data.items)
          setIsLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Ошибка запуска детектива.')
          setIsLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [initSession])

  const handleRestart = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await initSession()
      setGameState(data.sessionState)
      setItems(data.items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось начать заново.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAnswer = useCallback(
    async (answer: DetectiveAnswerChoice) => {
      if (!gameState || isBusy || gameState.status !== 'question') return
      setIsBusy(true)
      setError(null)
      try {
        const nextState = await answerDetectiveQuestion(gameState.session_id, answer)
        setGameState(nextState)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка при отправке ответа.')
      } finally {
        setIsBusy(false)
      }
    },
    [gameState, isBusy],
  )

  const handleConfirm = async (confirmed: boolean) => {
    if (!gameState || isBusy || gameState.status !== 'guess') return
    setIsBusy(true)
    setError(null)
    try {
      const nextState = await confirmDetectiveGuess(gameState.session_id, confirmed)
      if (nextState.status === 'won' && nextState.guess_item) {
        onComplete({
          mode: 'detective',
          category,
          item: nextState.guess_item,
          outcome: 'won',
          detectiveMood: nextState.detective_mood,
          detectiveMessage: nextState.detective_message,
          statLabel: `Раскрыто за ${nextState.question_number} вопр.`,
        })
        return
      }
      setGameState(nextState)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка подтверждения догадки.')
    } finally {
      setIsBusy(false)
    }
  }

  // Горячие клавиши 1/2/3 для ответов Да / Нет / Не знаю
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      if (!gameState || gameState.status !== 'question' || isBusy) return
      if (event.key === '1') void handleAnswer('yes')
      if (event.key === '2') void handleAnswer('no')
      if (event.key === '3') void handleAnswer('unknown')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [gameState, isBusy, handleAnswer])

  const filteredCheatItems = useMemo(() => {
    const q = cheatQuery.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || String(item.id).includes(q),
    )
  }, [items, cheatQuery])

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        <p className="text-sm font-medium">Детектив открывает досье...</p>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <p className="mt-3 text-sm font-medium text-rose-800 dark:text-rose-200">
          {error ?? 'Не удалось запустить игру.'}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => void handleRestart()}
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

  const confidencePercent =
    gameState.total_count > 1
      ? Math.round(
          ((gameState.total_count - gameState.remaining_count) /
            (gameState.total_count - 1)) *
            100,
        )
      : 100

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-6"
    >
      {/* Верхняя панель управления */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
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
          <button
            type="button"
            onClick={() => setCheatSheetOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
            Шпаргалка: кого можно загадать?
            {cheatSheetOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Сворачиваемая шпаргалка */}
      <AnimatePresence>
        {cheatSheetOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-5 overflow-hidden"
          >
            <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Доступные объекты в категории «{category.title}» ({items.length})
                </span>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={cheatQuery}
                    onChange={(event) => setCheatQuery(event.target.value)}
                    placeholder="Фильтр..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-4 md:grid-cols-5">
                {filteredCheatItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800/70"
                  >
                    <span>{item.emoji}</span>
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Индикаторы уверенности и оставшихся вариантов */}
      <div className="mb-5 rounded-2xl border border-slate-200/80 bg-white/85 px-5 py-3.5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span className="text-slate-600 dark:text-slate-300">
            Осталось вариантов:{' '}
            <strong className="text-indigo-600 dark:text-indigo-400">
              {gameState.remaining_count}
            </strong>{' '}
            из {gameState.total_count}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            Уверенность детектива: {Math.min(100, Math.max(0, confidencePercent))}%
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-indigo-500 to-emerald-500"
            animate={{ width: `${Math.min(100, Math.max(4, confidencePercent))}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>

      {/* Основная сцена детектива */}
      <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-md sm:p-8 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/30">
        <DetectiveAvatar
          mood={gameState.detective_mood}
          size="md"
          message={gameState.detective_message}
        />

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Состояние: Вопрос */}
        {gameState.status === 'question' && gameState.question && (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${gameState.question_number}-${gameState.question.trait_key}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mt-7 border-t border-slate-100 pt-6 dark:border-slate-800"
            >
              <div className="mb-2 flex items-center justify-between text-xs font-bold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
                <span>Вопрос №{gameState.question_number}</span>
                <span className="hidden text-slate-400 sm:inline">
                  Клавиши: 1 — Да · 2 — Нет · 3 — Не знаю
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
                {gameState.question.text}
              </h2>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleAnswer('yes')}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-4 text-base font-bold text-white shadow-md shadow-emerald-500/20 transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Check className="h-5 w-5" />
                  Да
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleAnswer('no')}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-4 text-base font-bold text-white shadow-md shadow-rose-500/20 transition hover:bg-rose-500 disabled:opacity-60"
                >
                  <X className="h-5 w-5" />
                  Нет
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleAnswer('unknown')}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-base font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <HelpCircle className="h-5 w-5 text-amber-500" />
                  Не знаю
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {/* Состояние: Догадка */}
        {gameState.status === 'guess' && gameState.guess_item && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-7 border-t border-slate-100 pt-6 dark:border-slate-800"
          >
            <div className="flex flex-col items-center rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-6 text-center dark:border-indigo-500/30 dark:bg-indigo-500/10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Версия детектива
              </span>
              <span className="mt-4 text-6xl leading-none" role="img" aria-label={gameState.guess_item.name}>
                {gameState.guess_item.emoji}
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
                {gameState.guess_item.name}
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-300">
                {gameState.guess_item.description}
              </p>
              <p className="mt-4 text-sm font-bold text-indigo-700 dark:text-indigo-300">
                Я угадал?
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleConfirm(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-bold text-white shadow-md shadow-emerald-500/20 transition hover:bg-emerald-500 disabled:opacity-60"
              >
                <Check className="h-5 w-5" />
                Да, в точку!
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleConfirm(false)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-base font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <X className="h-5 w-5 text-rose-500" />
                Нет, не то
              </button>
            </div>
          </motion.div>
        )}

        {/* Состояние: Противоречие */}
        {gameState.status === 'contradiction' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 pt-6 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={() => void handleRestart()}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-500"
            >
              <RotateCcw className="h-4 w-4" />
              Начать партию заново
            </button>
            <button
              type="button"
              onClick={onChangeCategory}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Сменить категорию
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}
