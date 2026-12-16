import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Award,
  Binary,
  Check,
  Eye,
  Flame,
  Loader2,
  Lock,
  MapPin,
  PawPrint,
  Search,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import { fetchAchievements } from '../api/client'
import type { AchievementsResponse } from '../types/game'
import { playClick } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

interface AchievementsModalProps {
  onClose: () => void
}

const TROPHY_ICONS: Record<string, LucideIcon> = {
  Award,
  Binary,
  Search,
  Eye,
  PawPrint,
  MapPin,
  User,
  Flame,
}

function formatUnlockDate(iso: string | null): string {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export function AchievementsModal({ onClose }: AchievementsModalProps) {
  useEscapeKey(onClose)
  const [data, setData] = useState<AchievementsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchAchievements(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res)
          setIsLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error ? err.message : 'Не удалось загрузить достижения.',
        )
        setIsLoading(false)
      })
    return () => controller.abort()
  }, [])

  const progressPct =
    data && data.total_count > 0
      ? Math.round((data.unlocked_count / data.total_count) * 100)
      : 0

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
        className="tactile-card flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E2430]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-xl font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Достижения
              </h3>
              <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                {data
                  ? `${data.unlocked_count} / ${data.total_count} наград открыто`
                  : 'Витрина трофеев сыщика'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            aria-label="Закрыть достижения"
            className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#5A6275] dark:text-[#A6ADC2]">
              <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" />
              <p className="text-sm font-semibold">Открываем витрину трофеев...</p>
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

          {!isLoading && !error && data && (
            <div className="space-y-5">
              {/* Шкала общего прогресса */}
              <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] p-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="font-heading text-[#1E2430] dark:text-[#F8F5EE]">
                    Коллекция наград
                  </span>
                  <span className="font-heading text-[#B45309] dark:text-[#FBBF24]">
                    {data.unlocked_count} / {data.total_count} ({progressPct}%)
                  </span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-lg border-2 border-[#1E2430]/15 bg-white dark:border-[#3E445B] dark:bg-[#181A22]">
                  <div
                    className="h-full bg-gradient-to-r from-[#F59E0B] to-[#10B981] transition-all duration-500"
                    style={{ width: `${data.unlocked_count > 0 ? Math.max(6, progressPct) : 0}%` }}
                  />
                </div>
              </div>

              {/* Сетка трофеев */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {data.achievements.map((item) => {
                  const Icon = TROPHY_ICONS[item.icon] ?? Award
                  return (
                    <div
                      key={item.id}
                      className={`relative flex items-start gap-3.5 rounded-2xl border-2 p-4 transition ${
                        item.unlocked
                          ? 'border-[#B45309] bg-[#FEF3C7]/75 shadow-[0_4px_0_rgba(180,83,9,0.16)] dark:border-[#F59E0B]/60 dark:bg-[#322A1B]'
                          : 'border-[#1E2430]/12 bg-[#FFF8EE]/70 opacity-70 dark:border-[#353A4E] dark:bg-[#1C1F2B]/70'
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 ${
                          item.unlocked
                            ? 'border-[#B45309] bg-[#F59E0B] text-[#1E2430]'
                            : 'border-[#1E2430]/20 bg-white text-[#5A6275] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#A6ADC2]'
                        }`}
                      >
                        {item.unlocked ? (
                          <Icon className="h-6 w-6" />
                        ) : (
                          <Lock className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <h4 className="font-heading text-sm font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                            {item.title}
                          </h4>
                          {item.unlocked && (
                            <span className="font-heading inline-flex -rotate-1 items-center gap-1 rounded-md border border-[#047857] bg-[#10B981] px-2 py-0.5 text-[10px] font-extrabold text-white uppercase">
                              <Check className="h-3 w-3 stroke-[3]" />
                              Получено
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                          {item.description}
                        </p>

                        {item.unlocked && item.unlocked_at && (
                          <p className="mt-1.5 text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                            Открыто: {formatUnlockDate(item.unlocked_at)}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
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
