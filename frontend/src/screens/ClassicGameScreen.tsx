import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Check,
  Loader2,
  Play,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import {
  ApiError,
  fetchCategoryItems,
  fetchClassicCards,
  submitClassicGuess,
} from '../api/client'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { ErrorRecoveryCard } from '../components/ErrorRecoveryCard'
import type {
  BinaryCard,
  CategoryItemSummary,
  CategorySummary,
  DetectiveMood,
  GameResultData,
} from '../types/game'
import { playCardFlip, playClick, playError, playSuccess } from '../utils/sound'
import { getCategoryAccent } from '../utils/theme'

interface ClassicGameScreenProps {
  category: CategorySummary
  onComplete: (result: GameResultData) => void
  onBackToModes: () => void
}

const STEP_COMMENTARY: Array<{ mood: DetectiveMood; message: string }> = [
  {
    mood: 'curious',
    message: 'Внимательно посмотрите на первую карточку. Есть ли на ней ваш объект?',
  },
  {
    mood: 'thinking',
    message: 'Первую зацепку записал! Теперь проверьте вторую карточку.',
  },
  {
    mood: 'thinking',
    message: 'Половина пути пройдена! Ищем ваш вариант на третьей карточке.',
  },
  {
    mood: 'confident',
    message: 'Почти все улики собраны! Осталось проверить четвёртую карточку.',
  },
  {
    mood: 'excited',
    message: 'Финальная карточка! После этого ответа я сразу назову загаданный объект.',
  },
]

export function ClassicGameScreen({
  category,
  onComplete,
  onBackToModes,
}: ClassicGameScreenProps) {
  const [items, setItems] = useState<CategoryItemSummary[]>([])
  const [cards, setCards] = useState<BinaryCard[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [step, setStep] = useState<number>(0)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [zeroError, setZeroError] = useState<string | null>(null)
  const startedAtRef = useRef<number | null>(null)

  const accent = getCategoryAccent(category.id, category.accent_color)

  const loadGameData = useCallback(
    async (signal?: AbortSignal) => {
      const [itemsRes, cardsRes] = await Promise.all([
        fetchCategoryItems(category.id, signal),
        fetchClassicCards(category.id, signal),
      ])
      return { items: itemsRes.items, cards: cardsRes.cards }
    },
    [category.id],
  )

  useEffect(() => {
    const controller = new AbortController()
    void loadGameData(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setItems(data.items)
          setCards(data.cards)
          setIsLoading(false)
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoadError(
          error instanceof Error ? error.message : 'Ошибка загрузки карточек.',
        )
        setIsLoading(false)
      })
    return () => controller.abort()
  }, [loadGameData])

  const handleRetryLoad = async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const data = await loadGameData()
      setItems(data.items)
      setCards(data.cards)
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Ошибка загрузки карточек.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleRestart = () => {
    playClick()
    startedAtRef.current = performance.now()
    setStep(0)
    setAnswers([])
    setSearchQuery('')
    setZeroError(null)
  }

  const handleCardAnswer = useCallback(
    async (present: boolean) => {
      if (isSubmitting) return
      const nextAnswers = [...answers, present]
      setSearchQuery('')

      if (step < cards.length) {
        playCardFlip()
        setAnswers(nextAnswers)
        setStep((prev) => prev + 1)
        return
      }

      setIsSubmitting(true)
      setZeroError(null)
      try {
        const response = await submitClassicGuess(category.id, nextAnswers)
        playSuccess()
        const durationSeconds =
          startedAtRef.current !== null
            ? Number(((performance.now() - startedAtRef.current) / 1000).toFixed(1))
            : 0
        onComplete({
          mode: 'classic',
          category,
          item: response.item,
          outcome: 'won',
          detectiveMood: response.detective_mood,
          detectiveMessage: response.detective_message,
          statLabel: `Угадано за 5 карточек (№${response.guessed_number})`,
          stepsCount: cards.length,
          durationSeconds,
          classicXRay: response.xray_trace ?? null,
        })
      } catch (error) {
        playError()
        if (error instanceof ApiError) {
          setZeroError(error.message)
        } else {
          setZeroError('Не удалось определить объект. Попробуйте ещё раз.')
        }
      } finally {
        setIsSubmitting(false)
      }
    },
    [answers, cards.length, category, isSubmitting, onComplete, step],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      if (step < 1 || step > cards.length || zeroError || isSubmitting) return
      if (event.key === '1' || event.key === 'ArrowLeft') {
        event.preventDefault()
        void handleCardAnswer(true)
      } else if (event.key === '2' || event.key === 'ArrowRight') {
        event.preventDefault()
        void handleCardAnswer(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cards.length, handleCardAnswer, isSubmitting, step, zeroError])

  const currentCard = step >= 1 && step <= cards.length ? cards[step - 1] : null

  const filteredCardItems = useMemo(() => {
    if (!currentCard) return []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return currentCard.items
    return currentCard.items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || String(item.id).includes(q),
    )
  }, [currentCard, searchQuery])

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-[#5A6275] dark:text-[#A6ADC2]">
        <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
        <p className="text-sm font-semibold">Готовим 5 бинарных карточек...</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <ErrorRecoveryCard
        detail={loadError}
        onRetry={() => void handleRetryLoad()}
        onGoHome={onBackToModes}
      />
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6"
    >
      {/* Верхняя панель */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex items-center gap-2.5">
          <span className={`font-heading rounded-lg px-3 py-1 text-xs font-bold ${accent.badge}`}>
            {category.title}
          </span>
          <span className="font-heading rounded-lg border-2 border-[#1D4ED8]/30 bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8] dark:border-blue-500/40 dark:bg-blue-900/40 dark:text-blue-300">
            Классический
          </span>
        </div>
      </div>

      {/* Сегментированный прогресс-бар (5 ярких плиток) */}
      {step >= 1 && (
        <div className="mb-6 grid grid-cols-5 gap-2.5">
          {cards.map((card, index) => {
            const cardNum = index + 1
            const isDone = cardNum < step
            const isActive = cardNum === step

            return (
              <div
                key={card.card_index}
                className={`font-heading flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 text-xs font-extrabold transition-all sm:text-sm ${
                  isDone
                    ? 'border-[#047857] bg-[#10B981] text-white'
                    : isActive
                      ? 'scale-[1.03] border-[#C94326] bg-[#FF6B4A] text-white shadow-[0_4px_0_rgba(201,67,38,0.3)]'
                      : 'border-[#1E2430]/15 bg-white text-[#5A6275] dark:border-[#353A4E] dark:bg-[#232634] dark:text-[#A6ADC2]'
                }`}
              >
                {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                <span>Карточка {cardNum}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Детектив с комиксным облачком */}
      <div className="mb-6">
        {zeroError ? (
          <DetectiveAvatar mood="confused" size="sm" message={zeroError} />
        ) : step === 0 ? (
          <DetectiveAvatar
            mood="curious"
            size="sm"
            message={`Загадайте любой из этих ${items.length} объектов (просто запомните его в уме) и нажмите «Я загадал!».`}
          />
        ) : (
          <DetectiveAvatar
            mood={STEP_COMMENTARY[step - 1]?.mood ?? 'thinking'}
            size="sm"
            message={STEP_COMMENTARY[step - 1]?.message ?? 'Проверьте текущую карточку.'}
          />
        )}
      </div>

      {/* Ошибка нулевой суммы */}
      {zeroError && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="tactile-card p-6 text-center"
        >
          <p className="font-heading text-lg font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
            Ни одна карточка не была выбрана
          </p>
          <p className="mt-1.5 text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
            Чтобы я смог вычислить объект с номером от 1 до 31, он должен встретиться хотя бы на
            одной из 5 карточек.
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="tactile-btn-base tactile-btn-primary font-heading mt-5 inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
          >
            <RotateCcw className="h-4 w-4" />
            Попробовать снова
          </button>
        </motion.div>
      )}

      {/* Шаг 0: Сетка 31 объекта */}
      {!zeroError && step === 0 && (
        <div className="tactile-card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
              Выберите объект в уме
            </h2>
            <button
              type="button"
              onClick={() => {
                playCardFlip()
                startedAtRef.current = performance.now()
                setStep(1)
              }}
              className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold sm:text-base"
            >
              <Play className="h-4 w-4 fill-current" />
              Я загадал!
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {items.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-2.5 rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] px-3 py-2.5 transition hover:-translate-y-0.5 dark:border-[#353A4E] dark:bg-[#1C1F2B] ${accent.tileHover}`}
              >
                <span className="text-2xl leading-none">{item.emoji}</span>
                <span className="truncate text-sm font-semibold text-[#1E2430] dark:text-[#F8F5EE]">
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Шаги 1..5: Бинарные карточки */}
      {!zeroError && currentCard && (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentCard.card_index}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22 }}
            className="tactile-card overflow-hidden"
          >
            <div className="h-2.5 w-full bg-[#2563EB]" />

            <div className="p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    {currentCard.title}
                  </h2>
                  <p className="text-xs font-semibold text-[#5A6275] dark:text-[#A6ADC2]">
                    Вариантов на карточке: {currentCard.items.length}
                  </p>
                </div>

                {/* Поиск по текущей карточке */}
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5A6275] dark:text-[#A6ADC2]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Найти на карточке..."
                    className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] py-2 pr-3 pl-9 text-sm font-medium text-[#1E2430] outline-none transition focus:border-[#2563EB] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE] dark:focus:border-[#60A5FA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {filteredCardItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2.5 rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] px-3 py-2.5 transition hover:-translate-y-0.5 dark:border-[#353A4E] dark:bg-[#1C1F2B] ${accent.tileHover}`}
                  >
                    <span className="text-2xl leading-none">{item.emoji}</span>
                    <span className="truncate text-sm font-semibold text-[#1E2430] dark:text-[#F8F5EE]">
                      {item.name}
                    </span>
                  </div>
                ))}
                {filteredCardItems.length === 0 && (
                  <p className="col-span-full py-6 text-center text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                    Объекта «{searchQuery}» на этой карточке нет.
                  </p>
                )}
              </div>

              <div className="mt-6 grid gap-3 border-t-2 border-[#1E2430]/10 pt-5 sm:grid-cols-2 dark:border-[#353A4E]">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleCardAnswer(true)}
                  className="tactile-btn-base tactile-btn-emerald font-heading inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-extrabold"
                >
                  <Check className="h-5 w-5 stroke-[2.5]" />
                  <span>Да, он есть здесь</span>
                  <kbd className="hidden rounded-md border border-white/40 bg-black/15 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                    1 / ←
                  </kbd>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleCardAnswer(false)}
                  className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-extrabold"
                >
                  <X className="h-5 w-5 stroke-[2.5]" />
                  <span>Нет, его здесь нет</span>
                  <kbd className="hidden rounded-md border border-white/40 bg-black/15 px-1.5 py-0.5 text-[11px] font-bold sm:inline-flex">
                    2 / →
                  </kbd>
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </motion.div>
  )
}
