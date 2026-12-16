import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  BarChart3,
  Flame,
  Loader2,
  Percent,
  Trophy,
  X,
} from 'lucide-react'
import { fetchStatistics } from '../api/client'
import type { StatsSummary } from '../types/game'
import { playClick } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

interface StatsModalProps {
  onClose: () => void
}

const MODE_BAR_COLORS: Record<string, string> = {
  classic: 'bg-[#2563EB]',
  detective: 'bg-[#F59E0B]',
  hints: 'bg-[#14B8A6]',
}

const CATEGORY_BAR_COLORS: Record<string, string> = {
  animals: 'bg-[#10B981]',
  cities: 'bg-[#0EA5E9]',
  names: 'bg-[#F43F5E]',
}

export function StatsModal({ onClose }: StatsModalProps) {
  useEscapeKey(onClose)
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchStatistics(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setStats(data)
          setIsLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error ? err.message : 'Не удалось загрузить статистику.',
        )
        setIsLoading(false)
      })
    return () => controller.abort()
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2430]/55 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2 }}
        onClick={(event) => event.stopPropagation()}
        className="tactile-card flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#0369A1] bg-[#0EA5E9] text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-xl font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Статистика сыщика
              </h3>
              <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                История всех расследований
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            aria-label="Закрыть статистику"
            className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#5A6275] dark:text-[#A6ADC2]">
              <Loader2 className="h-8 w-8 animate-spin text-[#0EA5E9]" />
              <p className="text-sm font-semibold">Подсчитываем раскрытые дела...</p>
            </div>
          )}

          {!isLoading && error && (
            <div className="rounded-2xl border-2 border-[#BE123C]/40 bg-rose-50 p-5 text-center dark:bg-rose-950/30">
              <AlertCircle className="mx-auto h-8 w-8 text-[#F43F5E]" />
              <p className="mt-2 text-sm font-semibold text-[#1E2430] dark:text-[#F8F5EE]">
                {error}
              </p>
            </div>
          )}

          {!isLoading && !error && stats && (
            <div className="space-y-6">
              {/* 4 ключевые плашки */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#E0F2FE] p-3.5 dark:border-[#353A4E] dark:bg-[#1E2D3E]">
                  <div className="flex items-center justify-between text-[#0369A1] dark:text-sky-300">
                    <span className="text-xs font-bold">Сыграно дел</span>
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <p className="font-heading mt-2 text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    {stats.total_played}
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#D1FAE5] p-3.5 dark:border-[#353A4E] dark:bg-[#1A332A]">
                  <div className="flex items-center justify-between text-[#047857] dark:text-emerald-300">
                    <span className="text-xs font-bold">Победы</span>
                    <Percent className="h-4 w-4" />
                  </div>
                  <p className="font-heading mt-2 text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    {stats.win_rate}%
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FEF3C7] p-3.5 dark:border-[#353A4E] dark:bg-[#362D1D]">
                  <div className="flex items-center justify-between text-[#B45309] dark:text-amber-300">
                    <span className="text-xs font-bold">Серия</span>
                    <Flame className="h-4 w-4" />
                  </div>
                  <p className="font-heading mt-2 text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    {stats.current_streak}
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFE4E6] p-3.5 dark:border-[#353A4E] dark:bg-[#3A2229]">
                  <div className="flex items-center justify-between text-[#BE123C] dark:text-rose-300">
                    <span className="text-xs font-bold">Лучшая серия</span>
                    <Trophy className="h-4 w-4" />
                  </div>
                  <p className="font-heading mt-2 text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    {stats.best_streak}
                  </p>
                </div>
              </div>

              {/* Разбивка по режимам */}
              <div>
                <h4 className="font-heading mb-3 text-sm font-extrabold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                  По игровым режимам
                </h4>
                <div className="space-y-3">
                  {stats.by_mode.map((item) => {
                    const barColor = MODE_BAR_COLORS[item.mode] ?? 'bg-[#FF6B4A]'
                    return (
                      <div
                        key={item.mode}
                        className="rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-3.5 dark:border-[#353A4E] dark:bg-[#1C1F2B]"
                      >
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="font-heading font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                            {item.title}
                          </span>
                          <span className="text-xs font-bold text-[#5A6275] dark:text-[#A6ADC2]">
                            Побед: {item.won} из {item.played} ({item.win_rate}%)
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-lg border-2 border-[#1E2430]/15 bg-white dark:border-[#3E445B] dark:bg-[#181A22]">
                          <div
                            className={`h-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${item.played > 0 ? Math.max(4, item.win_rate) : 0}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Разбивка по категориям */}
              <div>
                <h4 className="font-heading mb-3 text-sm font-extrabold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                  По категориям
                </h4>
                <div className="space-y-3">
                  {stats.by_category.map((cat) => {
                    const barColor =
                      CATEGORY_BAR_COLORS[cat.category_id] ?? 'bg-[#10B981]'
                    return (
                      <div
                        key={cat.category_id}
                        className="rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-3.5 dark:border-[#353A4E] dark:bg-[#1C1F2B]"
                      >
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="font-heading font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                            {cat.title}
                          </span>
                          <span className="text-xs font-bold text-[#5A6275] dark:text-[#A6ADC2]">
                            Побед: {cat.won} из {cat.played} ({cat.win_rate}%)
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-lg border-2 border-[#1E2430]/15 bg-white dark:border-[#3E445B] dark:bg-[#181A22]">
                          <div
                            className={`h-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${cat.played > 0 ? Math.max(4, cat.win_rate) : 0}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            className="tactile-btn-base tactile-btn-neutral font-heading rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            Закрыть
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
