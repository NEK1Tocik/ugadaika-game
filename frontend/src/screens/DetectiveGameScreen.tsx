import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import {
  ApiError,
  answerDetectiveQuestion,
  confirmDetectiveGuess,
  fetchCategoryItems,
  startDetectiveGame,
} from '../api/client'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { ErrorRecoveryCard } from '../components/ErrorRecoveryCard'
import { ItemPoster } from '../components/ItemPoster'
import type {
  CategoryItemSummary,
  CategorySummary,
  DetectiveAnswerChoice,
  DetectiveStateResponse,
  GameResultData,
} from '../types/game'
import { playClick, playError, playSuccess } from '../utils/sound'
import { getCategoryAccent } from '../utils/theme'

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
  const [sessionLost, setSessionLost] = useState(false)

  const [cheatSheetOpen, setCheatSheetOpen] = useState(false)
  const [cheatQuery, setCheatQuery] = useState('')
  const startedAtRef = useRef<number | null>(null)

  const accent = getCategoryAccent(category.id, category.accent_color)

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
          startedAtRef.current = performance.now()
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
    playClick()
    setIsLoading(true)
    setError(null)
    setSessionLost(false)
    try {
      const data = await initSession()
      startedAtRef.current = performance.now()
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
      playClick()
      setIsBusy(true)
      setError(null)
      try {
        const nextState = await answerDetectiveQuestion(gameState.session_id, answer)
        if (nextState.status === 'contradiction') {
          playError()
        } else if (nextState.status === 'guess') {
          playSuccess()
        }
        setGameState(nextState)
      } catch (err) {
        playError()
        if (err instanceof ApiError && (err.status === 404 || err.status === 0)) {
          setSessionLost(true)
        }
        setError(err instanceof Error ? err.message : 'Ошибка при отправке ответа.')
      } finally {
        setIsBusy(false)
      }
    },
    [gameState, isBusy],
  )

  const handleConfirm = useCallback(
    async (confirmed: boolean) => {
      if (!gameState || isBusy || gameState.status !== 'guess') return
      setIsBusy(true)
      setError(null)
      try {
        const nextState = await confirmDetectiveGuess(gameState.session_id, confirmed)
        if (nextState.status === 'won' && nextState.guess_item) {
          const durationSeconds =
            startedAtRef.current !== null
              ? Number(((performance.now() - startedAtRef.current) / 1000).toFixed(1))
              : 0
          onComplete({
            mode: 'detective',
            category,
            item: nextState.guess_item,
            outcome: 'won',
            detectiveMood: nextState.detective_mood,
            detectiveMessage: nextState.detective_message,
            statLabel: `Раскрыто за ${nextState.question_number} вопр.`,
            stepsCount: nextState.question_number,
            sessionId: nextState.session_id,
            durationSeconds,
            detectiveXRay: nextState.xray_trace ?? null,
          })
          return
        }
        if (nextState.status === 'contradiction') {
          playError()
        } else {
          playClick()
        }
        setGameState(nextState)
      } catch (err) {
        playError()
        if (err instanceof ApiError && (err.status === 404 || err.status === 0)) {
          setSessionLost(true)
        }
        setError(err instanceof Error ? err.message : 'Ошибка подтверждения догадки.')
      } finally {
        setIsBusy(false)
      }
    },
    [category, gameState, isBusy, onComplete],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      if (!gameState || isBusy || sessionLost) return

      if (gameState.status === 'question') {
        if (event.key === '1') {
          event.preventDefault()
          void handleAnswer('yes')
        } else if (event.key === '2') {
          event.preventDefault()
          void handleAnswer('no')
        } else if (event.key === '3') {
          event.preventDefault()
          void handleAnswer('unknown')
        }
      } else if (gameState.status === 'guess') {
        if (event.key === 'Enter') {
          event.preventDefault()
          void handleConfirm(true)
        } else if (event.key === 'Escape') {
          event.preventDefault()
          void handleConfirm(false)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [gameState, handleAnswer, handleConfirm, isBusy, sessionLost])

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
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-[#5A6275] dark:text-[#A6ADC2]">
        <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" />
        <p className="text-sm font-semibold">Детектив открывает досье...</p>
      </div>
    )
  }

  if (!gameState || sessionLost) {
    return (
      <ErrorRecoveryCard
        detail={error ?? undefined}
        onRestart={() => void handleRestart()}
        onGoHome={onBackToModes}
      />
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
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-6"
    >
      {/* Верхняя панель управления */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            playClick()
            onBackToModes()
          }}
          className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          К режимам
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`font-heading rounded-lg px-3 py-1 text-xs font-bold ${accent.badge}`}>
            {category.title}
          </span>
          <button
            type="button"
            onClick={() => {
              playClick()
              setCheatSheetOpen((prev) => !prev)
            }}
            className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#0EA5E9]" />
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
            <div className="tactile-card p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-xs font-bold text-[#5A6275] dark:text-[#A6ADC2]">
                  Объекты в категории «{category.title}» ({items.length})
                </span>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5A6275] dark:text-[#A6ADC2]" />
                  <input
                    type="text"
                    value={cheatQuery}
                    onChange={(event) => setCheatQuery(event.target.value)}
                    placeholder="Фильтр..."
                    className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] py-1.5 pr-2.5 pl-8 text-xs font-medium text-[#1E2430] outline-none focus:border-[#F59E0B] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE]"
                  />
                </div>
              </div>
              <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-5">
                {filteredCheatItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2 rounded-xl border-2 border-[#1E2430]/10 bg-[#FFF8EE] px-2.5 py-1.5 text-xs dark:border-[#353A4E] dark:bg-[#1C1F2B] ${accent.tileHover}`}
                  >
                    <span className="text-base leading-none">{item.emoji}</span>
                    <span className="truncate font-semibold text-[#1E2430] dark:text-[#F8F5EE]">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Счётчик подозреваемых и полоса уверенности детектива */}
      <div className="tactile-card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div className="font-heading flex h-12 min-w-12 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] px-3 text-xl font-extrabold text-[#1E2430]">
            {gameState.remaining_count}
          </div>
          <div>
            <p className="font-heading text-sm font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
              Осталось вариантов
            </p>
            <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
              из {gameState.total_count} возможных в категории
            </p>
          </div>
        </div>

        <div className="flex-1 sm:max-w-xs">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <span className="text-[#5A6275] dark:text-[#A6ADC2]">Уверенность сыщика</span>
            <span className="font-heading text-[#1E2430] dark:text-[#F8F5EE]">
              {Math.min(100, Math.max(0, confidencePercent))}%
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-lg border-2 border-[#1E2430]/20 bg-[#FFF8EE] dark:border-[#3E445B] dark:bg-[#181A22]">
            <motion.div
              className="h-full bg-gradient-to-r from-[#F59E0B] via-[#FF6B4A] to-[#10B981]"
              animate={{ width: `${Math.min(100, Math.max(6, confidencePercent))}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>
      </div>

      {/* Детектив с комиксным облачком */}
      <div className="mb-6">
        <DetectiveAvatar
          mood={gameState.detective_mood}
          size="md"
          message={gameState.detective_message}
        />
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border-2 border-[#BE123C] bg-rose-100 px-4 py-3 text-sm font-semibold text-[#9F1239] dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Карточка вопроса / догадки / противоречия */}
      <div className="tactile-card overflow-hidden">
        <div className="h-2.5 w-full bg-[#F59E0B]" />

        <div className="p-6 sm:p-8">
          {gameState.status === 'question' && gameState.question && (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${gameState.question_number}-${gameState.question.trait_key}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <div className="mb-2 flex items-center justify-between text-xs font-bold tracking-wider uppercase">
                  <span className="font-heading text-[#B45309] dark:text-[#FBBF24]">
                    Вопрос №{gameState.question_number}
                  </span>
                  <span className="hidden text-[#5A6275] sm:inline dark:text-[#A6ADC2]">
                    Клавиши: 1 — Да · 2 — Нет · 3 — Не знаю
                  </span>
                </div>

                <h2 className="font-heading text-2xl font-extrabold text-[#1E2430] sm:text-3xl dark:text-[#F8F5EE]">
                  {gameState.question.text}
                </h2>

                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleAnswer('yes')}
                    className="tactile-btn-base tactile-btn-emerald font-heading inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-4 text-base font-extrabold"
                  >
                    <Check className="h-5 w-5 stroke-[2.5]" />
                    <span>Да</span>
                    <kbd className="hidden rounded-md border border-white/40 bg-black/15 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                      1
                    </kbd>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleAnswer('no')}
                    className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-4 text-base font-extrabold"
                  >
                    <X className="h-5 w-5 stroke-[2.5]" />
                    <span>Нет</span>
                    <kbd className="hidden rounded-md border border-white/40 bg-black/15 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                      2
                    </kbd>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleAnswer('unknown')}
                    className="tactile-btn-base tactile-btn-amber font-heading inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-4 text-base font-extrabold"
                  >
                    <HelpCircle className="h-5 w-5" />
                    <span>Не знаю</span>
                    <kbd className="hidden rounded-md border border-[#1E2430]/25 bg-black/10 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                      3
                    </kbd>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {gameState.status === 'guess' && gameState.guess_item && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="flex flex-col items-center rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] p-6 text-center dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                <span className="font-heading -rotate-1 rounded-lg border-2 border-[#B45309] bg-[#F59E0B] px-3 py-0.5 text-xs font-extrabold text-[#1E2430] uppercase">
                  Версия детектива
                </span>
                <ItemPoster
                  item={gameState.guess_item}
                  className="mt-4 w-full max-w-[300px]"
                />
                <h2 className="font-heading mt-4 text-3xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                  {gameState.guess_item.name}
                </h2>
                <p className="mt-1.5 max-w-md text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                  {gameState.guess_item.description}
                </p>
                <p className="font-heading mt-4 text-base font-bold text-[#FF6B4A]">
                  Я угадал?
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleConfirm(true)}
                  className="tactile-btn-base tactile-btn-emerald font-heading inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-extrabold"
                >
                  <Check className="h-5 w-5 stroke-[2.5]" />
                  <span>Да, в точку!</span>
                  <kbd className="hidden rounded-md border border-white/40 bg-black/15 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                    Enter
                  </kbd>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleConfirm(false)}
                  className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-extrabold"
                >
                  <X className="h-5 w-5 stroke-[2.5]" />
                  <span>Нет, не то</span>
                  <kbd className="hidden rounded-md border border-white/40 bg-black/15 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                    Esc
                  </kbd>
                </button>
              </div>
            </motion.div>
          )}

          {gameState.status === 'contradiction' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center justify-center gap-3 py-2"
            >
              <button
                type="button"
                onClick={() => void handleRestart()}
                className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold"
              >
                <RotateCcw className="h-4 w-4" />
                Начать партию заново
              </button>
              <button
                type="button"
                onClick={onChangeCategory}
                className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold"
              >
                Сменить категорию
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
