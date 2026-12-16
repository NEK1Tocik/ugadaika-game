import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookOpen, CheckCircle2, Lock, X } from 'lucide-react'
import { fetchCasebook } from '../api/client'
import { ErrorRecoveryCard } from '../components/ErrorRecoveryCard'
import { ItemPoster } from '../components/ItemPoster'
import type { CasebookCategory, CasebookItem, CasebookResponse } from '../types/game'
import { playClick } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

interface CasebookScreenProps {
  onBack: () => void
}

interface SelectedDossier {
  item: CasebookItem
  categoryTitle: string
}

export function CasebookScreen({ onBack }: CasebookScreenProps) {
  const [data, setData] = useState<CasebookResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [onlyDiscovered, setOnlyDiscovered] = useState(false)
  const [selected, setSelected] = useState<SelectedDossier | null>(null)
  useEscapeKey(() => setSelected(null), Boolean(selected))

  const loadData = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetchCasebook(signal)
      if (!signal?.aborted) {
        setData(res)
        setError(null)
        setIsLoading(false)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Не удалось загрузить картотеку.')
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void fetchCasebook(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res)
          setError(null)
          setIsLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить картотеку.')
          setIsLoading(false)
        }
      })
    return () => controller.abort()
  }, [])

  const visibleEntries = useMemo(() => {
    if (!data) return []
    const cats: CasebookCategory[] =
      activeCategory === 'all'
        ? data.categories
        : data.categories.filter((cat) => cat.id === activeCategory)

    const entries: Array<{ item: CasebookItem; categoryTitle: string }> = []
    for (const cat of cats) {
      for (const item of cat.items) {
        if (onlyDiscovered && !item.discovered) continue
        entries.push({ item, categoryTitle: cat.title })
      }
    }
    return entries
  }, [data, activeCategory, onlyDiscovered])

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    void loadData()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            playClick()
            onBack()
          }}
          className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          На главную
        </button>

        {data && (
          <div className="font-heading inline-flex items-center gap-2 rounded-xl border-2 border-[#1E2430] bg-[#FFFDF9] px-3.5 py-2 text-xs font-extrabold text-[#1E2430] shadow-[0_3px_0_rgba(30,36,48,0.12)] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#F8F5EE]">
            <BookOpen className="h-4 w-4 text-[#10B981]" />
            <span>
              Раскрыто: {data.discovered_count} / {data.total_count} ({data.progress_percent}%)
            </span>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="tactile-card p-6 sm:p-8">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-[#EFE6D5] dark:bg-[#2B3040]" />
          <div className="mt-4 h-3 w-full animate-pulse rounded-lg bg-[#EFE6D5] dark:bg-[#2B3040]" />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-2xl border-2 border-[#1E2430]/10 bg-[#FFF8EE] dark:border-[#353A4E] dark:bg-[#1C1F2B]"
              />
            ))}
          </div>
        </div>
      ) : error || !data ? (
        <ErrorRecoveryCard detail={error ?? undefined} onRetry={handleRetry} onGoHome={onBack} />
      ) : (
        <div className="tactile-card overflow-hidden">
          <div className="h-2.5 w-full bg-[#10B981]" />
          <div className="space-y-5 p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-[#1E2430] sm:text-3xl dark:text-[#F8F5EE]">
                  Картотека дел
                </h2>
                <p className="mt-1 text-sm text-[#5A6275] dark:text-[#A6ADC2]">
                  Собирайте досье на все {data.total_count} объектов — победы в любом режиме открывают карточки и приносят XP.
                </p>
              </div>
            </div>

            <div className="h-3.5 w-full overflow-hidden rounded-lg border-2 border-[#1E2430] bg-[#EFE6D5] dark:border-[#353A4E] dark:bg-[#181A22]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${data.progress_percent}%` }}
                transition={{ duration: 0.6 }}
                className="h-full bg-[#10B981]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 pb-4 dark:border-[#353A4E]">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick()
                    setActiveCategory('all')
                  }}
                  className={`font-heading rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                    activeCategory === 'all'
                      ? 'border-[#1E2430] bg-[#1E2430] text-white dark:border-[#F8F5EE] dark:bg-[#F8F5EE] dark:text-[#181A22]'
                      : 'border-[#1E2430]/20 bg-[#FFF8EE] text-[#1E2430] hover:border-[#1E2430] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#F8F5EE]'
                  }`}
                >
                  Все ({data.discovered_count}/{data.total_count})
                </button>
                {data.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playClick()
                      setActiveCategory(cat.id)
                    }}
                    className={`font-heading rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                      activeCategory === cat.id
                        ? 'border-[#1E2430] bg-[#1E2430] text-white dark:border-[#F8F5EE] dark:bg-[#F8F5EE] dark:text-[#181A22]'
                        : 'border-[#1E2430]/20 bg-[#FFF8EE] text-[#1E2430] hover:border-[#1E2430] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#F8F5EE]'
                    }`}
                  >
                    {cat.title} ({cat.discovered_count}/{cat.total_count})
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  playClick()
                  setOnlyDiscovered((prev) => !prev)
                }}
                className={`font-heading inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${
                  onlyDiscovered
                    ? 'border-[#047857] bg-[#ECFDF5] text-[#047857] dark:border-emerald-500/60 dark:bg-[#182B27] dark:text-emerald-300'
                    : 'border-[#1E2430]/20 bg-[#FFF8EE] text-[#5A6275] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#A6ADC2]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {onlyDiscovered ? 'Показаны: только открытые' : 'Показать только открытые'}
              </button>
            </div>

            {visibleEntries.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#1E2430]/20 bg-[#FFF8EE] p-8 text-center dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                <p className="font-heading text-base font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                  В этой выборке пока нет открытых дел
                </p>
                <p className="mt-1 text-sm text-[#4B5563] dark:text-[#A1A8BA]">
                  Сыграйте раунд и отгадайте новый объект, чтобы добавить его в картотеку!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {visibleEntries.map(({ item, categoryTitle }) =>
                  item.discovered && item.name ? (
                    <button
                      key={`${item.category_id}-${item.id}`}
                      type="button"
                      onClick={() => {
                        playClick()
                        setSelected({ item, categoryTitle })
                      }}
                      className="tactile-card group flex flex-col overflow-hidden text-left transition-transform hover:-translate-y-0.5"
                    >
                      <div className="w-full overflow-hidden border-b-2 border-[#1E2430]/15 bg-[#FFF8EE] dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="block aspect-[16/10] w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex aspect-[16/10] items-center justify-center text-4xl">
                            {item.emoji}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <p className="font-heading line-clamp-2 text-sm font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                          {item.name}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-xs font-bold text-[#5A6275] dark:text-[#A6ADC2]">
                          <span>{categoryTitle}</span>
                          <span className="text-[#047857] dark:text-emerald-300">
                            ×{item.times_solved}
                          </span>
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div
                      key={`${item.category_id}-${item.id}`}
                      className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1E2430]/20 bg-[#EFE6D5]/60 p-4 text-center dark:border-[#353A4E] dark:bg-[#1C1F2B]/70"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] text-[#5A6275] dark:border-[#353A4E] dark:bg-[#232634] dark:text-[#A6ADC2]">
                        <Lock className="h-4 w-4" />
                      </div>
                      <span className="font-heading mt-2.5 text-xs font-extrabold tracking-wider text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                        Дело №{String(item.id).padStart(2, '0')}
                      </span>
                      <span className="mt-1 rounded-md border border-[#1E2430]/20 px-2 py-0.5 text-xs font-extrabold tracking-wider text-[#5A6275] uppercase dark:border-[#353A4E] dark:text-[#A6ADC2]">
                        СЕКРЕТНО
                      </span>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selected && selected.item.name && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2430]/55 p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(event) => event.stopPropagation()}
              className="tactile-card flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b-2 border-[#1E2430]/15 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                <span className="font-heading text-xs font-extrabold tracking-wider text-[#047857] uppercase dark:text-emerald-300">
                  Архивное досье · {selected.categoryTitle}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClick()
                    setSelected(null)
                  }}
                  aria-label="Закрыть досье"
                  className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto p-6">
                <ItemPoster
                  item={{
                    id: selected.item.id,
                    name: selected.item.name,
                    emoji: selected.item.emoji ?? '🕵️',
                    image_url: selected.item.image_url ?? '',
                  }}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    {selected.item.name}
                  </h3>
                  <span className="font-heading rounded-lg border-2 border-[#047857]/30 bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857] dark:border-emerald-500/40 dark:bg-[#182B27] dark:text-emerald-300">
                    Раскрыто раз: {selected.item.times_solved}
                  </span>
                </div>

                {selected.item.description && (
                  <p className="text-sm leading-relaxed text-[#5A6275] dark:text-[#A6ADC2]">
                    {selected.item.description}
                  </p>
                )}

                {selected.item.interesting_fact && (
                  <div className="rounded-2xl border-2 border-[#B45309]/25 bg-[#FEF3C7]/60 p-4 dark:border-[#F59E0B]/30 dark:bg-[#2F291E]">
                    <p className="font-heading text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                      Интересный факт
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#1E2430] dark:text-[#F8F5EE]">
                      {selected.item.interesting_fact}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
