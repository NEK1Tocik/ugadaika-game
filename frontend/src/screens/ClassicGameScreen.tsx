import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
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
import type {
  BinaryCard,
  CategoryItemSummary,
  CategorySummary,
  DetectiveMood,
  GameResultData,
} from '../types/game'
import { getAccentTheme } from '../utils/theme'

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
    message: 'Отлично, первую зацепку записал! Проверьте вторую карточку.',
  },
  {
    mood: 'thinking',
    message: 'Экватор пройден! Ищем ваш вариант на третьей карточке.',
  },
  {
    mood: 'confident',
    message: 'Почти все биты собраны! Осталось проверить четвёртую карточку.',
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

  const [step, setStep] = useState<number>(0) // 0 = pick item, 1..5 = binary cards
  const [answers, setAnswers] = useState<boolean[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [zeroError, setZeroError] = useState<string | null>(null)

  const accent = getAccentTheme(category.accent_color)

  const loadGameData = useCallback(async (signal?: AbortSignal) => {
    const [itemsRes, cardsRes] = await Promise.all([
      fetchCategoryItems(category.id, signal),
      fetchClassicCards(category.id, signal),
    ])
    return { items: itemsRes.items, cards: cardsRes.cards }
  }, [category.id])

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
    setStep(0)
    setAnswers([])
    setSearchQuery('')
    setZeroError(null)
  }

  const handleCardAnswer = async (present: boolean) => {
    if (isSubmitting) return
    const nextAnswers = [...answers, present]
    setSearchQuery('')

    if (step < cards.length) {
      setAnswers(nextAnswers)
      setStep((prev) => prev + 1)
      return
    }

    setIsSubmitting(true)
    setZeroError(null)
    try {
      const response = await submitClassicGuess(category.id, nextAnswers)
      onComplete({
        mode: 'classic',
        category,
        item: response.item,
        outcome: 'won',
        detectiveMood: response.detective_mood,
        detectiveMessage: response.detective_message,
        statLabel: `Угадано по 5 карточкам (№${response.guessed_number})`,
      })
    } catch (error) {
      if (error instanceof ApiError) {
        setZeroError(error.message)
      } else {
        setZeroError('Не удалось определить объект. Попробуйте ещё раз.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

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
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        <p className="text-sm font-medium">Готовим 5 бинарных карточек...</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <p className="mt-3 text-sm font-medium text-rose-800 dark:text-rose-200">
          {loadError}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => void handleRetryLoad()}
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6"
    >
      {/* Верхняя строка */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToModes}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          К выбору режима
        </button>

        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${accent.badge}`}>
            {category.title}
          </span>
          <span className="rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {step === 0 ? 'Подготовка' : `Карточка ${step} из ${cards.length}`}
          </span>
        </div>
      </div>

      {/* Прогресс-бар */}
      {step >= 1 && (
        <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
            initial={{ width: 0 }}
            animate={{ width: `${(step / cards.length) * 100}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      )}

      {/* Детектив */}
      <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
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
          className="rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-md dark:border-rose-500/30 dark:bg-slate-900"
        >
          <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Ни одна карточка не была выбрана
          </p>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Чтобы я смог вычислить объект с номером от 1 до 31, он должен встретиться хотя бы на
            одной из 5 карточек.
          </p>
          <button
            type="button"
            onClick={handleRestart}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-indigo-500"
          >
            <RotateCcw className="h-4 w-4" />
            Попробовать снова
          </button>
        </motion.div>
      )}

      {/* Шаг 0: Выбор объекта в уме */}
      {!zeroError && step === 0 && (
        <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-5 shadow-md backdrop-blur-md sm:p-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Загадайте любой объект из списка
            </h2>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.02] hover:from-indigo-500 hover:to-violet-500"
            >
              <Play className="h-4 w-4 fill-current" />
              Я загадал!
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-800/60"
              >
                <span className="text-lg leading-none">{item.emoji}</span>
                <span className="truncate font-medium text-slate-800 dark:text-slate-100">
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
            transition={{ duration: 0.25 }}
            className="rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-lg backdrop-blur-md sm:p-6 dark:border-slate-800 dark:bg-slate-900/95"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {currentCard.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Позиций на карточке: {currentCard.items.length}
                </p>
              </div>

              {/* Быстрый поиск по карточке */}
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Найти на карточке..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {filteredCardItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2.5 text-sm dark:border-slate-800 dark:bg-slate-800/70"
                >
                  <span className="text-lg leading-none">{item.emoji}</span>
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                    {item.name}
                  </span>
                </div>
              ))}
              {filteredCardItems.length === 0 && (
                <p className="col-span-full py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Объекта «{searchQuery}» на этой карточке нет.
                </p>
              )}
            </div>

            <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleCardAnswer(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-bold text-white shadow-md shadow-emerald-500/20 transition hover:bg-emerald-500 disabled:opacity-60"
              >
                <Check className="h-5 w-5" />
                Да, он есть здесь
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleCardAnswer(false)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-base font-bold text-slate-700 shadow-xs transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <X className="h-5 w-5 text-rose-500" />
                Нет, его здесь нет
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </motion.div>
  )
}
