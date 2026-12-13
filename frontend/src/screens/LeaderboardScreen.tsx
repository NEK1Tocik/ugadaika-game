import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Award,
  BookOpen,
  Flame,
  Medal,
  Percent,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import { fetchLeaderboard } from '../api/client'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { ErrorRecoveryCard } from '../components/ErrorRecoveryCard'
import { ProfileBadgeGlyph } from '../components/ProfileBadgeGlyph'
import { useAuth } from '../context/useAuth'
import type {
  LeaderboardEntry,
  LeaderboardResponse,
  LeaderboardSortBy,
} from '../types/game'
import { getProfileAccentConfig } from '../utils/profileTheme'
import { playClick } from '../utils/sound'

interface LeaderboardScreenProps {
  onBack: () => void
  onOpenRegister: () => void
}

const SORT_TABS: Array<{ id: LeaderboardSortBy; label: string }> = [
  { id: 'xp', label: 'По опыту (XP)' },
  { id: 'casebook', label: 'По Картотеке' },
  { id: 'win_rate', label: 'По точности' },
]

function primaryMetricText(entry: LeaderboardEntry, sortBy: LeaderboardSortBy): string {
  if (sortBy === 'casebook') return `${entry.casebook_count} / 93 дел`
  if (sortBy === 'win_rate') return `${entry.win_rate}% (${entry.wins}/${entry.games_played})`
  return `${entry.total_xp} XP`
}

export function LeaderboardScreen({ onBack, onOpenRegister }: LeaderboardScreenProps) {
  const { user } = useAuth()
  const [sortBy, setSortBy] = useState<LeaderboardSortBy>('xp')
  const [data, setData] = useState<LeaderboardResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void fetchLeaderboard(sortBy, 20, controller.signal)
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
          setError(
            err instanceof Error ? err.message : 'Не удалось загрузить Зал славы.',
          )
          setIsLoading(false)
        }
      })
    return () => controller.abort()
  }, [sortBy, user?.id, reloadNonce])

  const handleSortChange = (nextSort: LeaderboardSortBy) => {
    if (nextSort === sortBy) return
    playClick()
    setIsLoading(true)
    setSortBy(nextSort)
  }

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    setReloadNonce((prev) => prev + 1)
  }

  const showPodium = data !== null && data.entries.length >= 3
  const podiumEntries = showPodium ? data.entries.slice(0, 3) : []
  // Arrange Top-3 podium visually as 2nd - 1st - 3rd on desktop
  const orderedPodium =
    podiumEntries.length === 3
      ? [podiumEntries[1], podiumEntries[0], podiumEntries[2]]
      : podiumEntries

  const currentOutsideList =
    data?.current_user_entry &&
    !data.entries.some((entry) => entry.user_id === data.current_user_entry?.user_id)
      ? data.current_user_entry
      : null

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
          className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          На главную
        </button>

        {data && (
          <div className="font-heading inline-flex items-center gap-2 rounded-xl border-2 border-[#1E2430] bg-[#FFFDF9] px-3.5 py-2 text-xs font-extrabold text-[#1E2430] shadow-[0_3px_0_rgba(30,36,48,0.12)] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#F8F5EE]">
            <Users className="h-4 w-4 text-[#0EA5E9]" />
            <span>Сыщиков в рейтинге: {data.total_detectives}</span>
          </div>
        )}
      </div>

      <div className="tactile-card overflow-hidden">
        <div className="h-2.5 w-full bg-[#F59E0B]" />
        <div className="space-y-6 p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-heading text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                Зал славы бюро
              </span>
              <h1 className="font-heading mt-0.5 text-2xl font-extrabold text-[#1E2430] sm:text-3xl dark:text-[#F8F5EE]">
                Таблица лидеров сыщиков
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              {SORT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSortChange(tab.id)}
                  className={`font-heading rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition ${
                    sortBy === tab.id
                      ? 'border-[#1E2430] bg-[#1E2430] text-white dark:border-[#F8F5EE] dark:bg-[#F8F5EE] dark:text-[#181A22]'
                      : 'border-[#1E2430]/20 bg-[#FFF8EE] text-[#1E2430] hover:border-[#1E2430] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#F8F5EE]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-16 animate-pulse rounded-2xl border-2 border-[#1E2430]/10 bg-[#FFF8EE] dark:border-[#353A4E] dark:bg-[#1C1F2B]"
                />
              ))}
            </div>
          ) : error || !data ? (
            <ErrorRecoveryCard
              detail={error ?? undefined}
              onRetry={handleRetry}
              onGoHome={onBack}
            />
          ) : data.entries.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-[#1E2430]/20 bg-[#FFF8EE] p-6 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
              <DetectiveAvatar
                mood="curious"
                size="md"
                headline="Зал славы ждёт первых героев!"
                message="Пока ни один сыщик не зарегистрировал личное досье. Создайте профиль и станьте первым номером в рейтинге Детективного бюро!"
              />
            </div>
          ) : (
            <>
              {showPodium && (
                <div className="grid items-end gap-4 md:grid-cols-3">
                  {orderedPodium.map((entry) => {
                    const accent = getProfileAccentConfig(entry.accent_color)
                    const isFirst = entry.rank_position === 1
                    const isSecond = entry.rank_position === 2
                    const medalStyle = isFirst
                      ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E] dark:border-[#F59E0B] dark:bg-[#3A3122] dark:text-[#FBBF24]'
                      : isSecond
                        ? 'border-[#64748B] bg-[#F1F5F9] text-[#334155] dark:border-slate-400 dark:bg-[#2A303D] dark:text-slate-200'
                        : 'border-[#C2410C] bg-[#FFEDD5] text-[#9A3412] dark:border-orange-500 dark:bg-[#36261E] dark:text-orange-300'

                    return (
                      <div
                        key={entry.user_id}
                        className={`rounded-2xl border-2 p-4 text-center transition ${
                          isFirst ? 'md:-mt-3 md:pb-6' : ''
                        } ${
                          entry.is_current_user
                            ? 'border-[#FF6B4A] bg-[#FFF1EE] shadow-[0_5px_0_rgba(255,107,74,0.28)] dark:border-[#FF6B4A] dark:bg-[#322222]'
                            : 'border-[#1E2430] bg-[#FFF8EE] shadow-[0_5px_0_rgba(30,36,48,0.14)] dark:border-[#3E445B] dark:bg-[#1C1F2B]'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <span
                            className={`font-heading inline-flex items-center gap-1 rounded-lg border-2 px-2.5 py-0.5 text-xs font-extrabold ${medalStyle}`}
                          >
                            {isFirst ? (
                              <Trophy className="h-3.5 w-3.5" />
                            ) : (
                              <Medal className="h-3.5 w-3.5" />
                            )}
                            #{entry.rank_position} место
                          </span>
                          {entry.is_current_user && (
                            <span className="font-heading rounded-md bg-[#FF6B4A] px-2 py-0.5 text-[11px] font-extrabold text-white">
                              Вы
                            </span>
                          )}
                        </div>

                        <div
                          className={`mx-auto mt-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1E2430] shadow-[0_3px_0_rgba(30,36,48,0.2)] ${accent.bgClass} ${accent.textOnBgClass}`}
                        >
                          <ProfileBadgeGlyph
                            iconId={entry.badge_icon}
                            className="h-7 w-7 stroke-[2.3]"
                          />
                        </div>

                        <h3 className="font-heading mt-3 truncate text-lg font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                          {entry.display_name}
                        </h3>
                        <p className="text-xs font-semibold text-[#5A6275] dark:text-[#A6ADC2]">
                          {entry.rank_title}
                        </p>

                        <div className="mt-3 rounded-xl border-2 border-[#1E2430]/12 bg-white px-3 py-2 dark:border-[#353A4E] dark:bg-[#232634]">
                          <span className="font-heading text-base font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                            {primaryMetricText(entry, sortBy)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="space-y-2.5">
                {data.entries.map((entry) => {
                  const accent = getProfileAccentConfig(entry.accent_color)
                  return (
                    <div
                      key={entry.user_id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 ${
                        entry.is_current_user
                          ? 'border-[#FF6B4A] bg-[#FFF1EE] dark:border-[#FF6B4A] dark:bg-[#322222]'
                          : 'border-[#1E2430]/12 bg-[#FFF8EE] dark:border-[#353A4E] dark:bg-[#1C1F2B]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-heading flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E2430]/20 bg-white text-sm font-extrabold text-[#1E2430] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#F8F5EE]">
                          #{entry.rank_position}
                        </span>

                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E2430] ${accent.bgClass} ${accent.textOnBgClass}`}
                        >
                          <ProfileBadgeGlyph iconId={entry.badge_icon} className="h-5 w-5" />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-heading truncate text-sm font-extrabold text-[#1E2430] sm:text-base dark:text-[#F8F5EE]">
                              {entry.display_name}
                            </span>
                            {entry.is_current_user && (
                              <span className="font-heading rounded-md bg-[#FF6B4A] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                Вы
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                            @{entry.username} · {entry.rank_title}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                        <span className="font-heading inline-flex items-center gap-1 rounded-lg border border-[#1E2430]/15 bg-white px-2.5 py-1 text-[#1E2430] dark:border-[#353A4E] dark:bg-[#232634] dark:text-[#F8F5EE]">
                          <Award className="h-3.5 w-3.5 text-[#F43F5E]" />
                          {entry.total_xp} XP
                        </span>
                        <span className="font-heading inline-flex items-center gap-1 rounded-lg border border-[#1E2430]/15 bg-white px-2.5 py-1 text-[#047857] dark:border-[#353A4E] dark:bg-[#232634] dark:text-emerald-300">
                          <BookOpen className="h-3.5 w-3.5" />
                          {entry.casebook_count}/93
                        </span>
                        <span className="font-heading inline-flex items-center gap-1 rounded-lg border border-[#1E2430]/15 bg-white px-2.5 py-1 text-[#0369A1] dark:border-[#353A4E] dark:bg-[#232634] dark:text-sky-300">
                          <Percent className="h-3.5 w-3.5" />
                          {entry.win_rate}% ({entry.games_played})
                        </span>
                        {entry.daily_streak > 0 && (
                          <span className="font-heading inline-flex items-center gap-1 rounded-lg border border-[#B45309]/30 bg-[#FEF3C7] px-2.5 py-1 text-[#92400E] dark:border-[#F59E0B]/40 dark:bg-[#3A3122] dark:text-[#FBBF24]">
                            <Flame className="h-3.5 w-3.5" />
                            {entry.daily_streak}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {currentOutsideList && (
                <div className="rounded-2xl border-2 border-[#FF6B4A] bg-[#FFF1EE] p-4 dark:bg-[#322222]">
                  <p className="font-heading mb-2 text-xs font-extrabold tracking-wider text-[#C94326] uppercase dark:text-[#FF8A70]">
                    Ваша позиция вне топ-20
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                    <span>
                      #{currentOutsideList.rank_position} · {currentOutsideList.display_name} (
                      {currentOutsideList.rank_title})
                    </span>
                    <span className="font-heading">
                      {currentOutsideList.total_xp} XP · {currentOutsideList.casebook_count}/93 дел ·{' '}
                      {currentOutsideList.win_rate}%
                    </span>
                  </div>
                </div>
              )}
            </>
          )}

          {!user && (
            <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] p-5 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <DetectiveAvatar
                  mood="confident"
                  size="sm"
                  message="Гостевые партии не отображаются в Зале славы. Создайте личное досье — весь ваш прогресс перенесётся автоматически!"
                />
                <button
                  type="button"
                  onClick={() => {
                    playClick()
                    onOpenRegister()
                  }}
                  className="tactile-btn-base tactile-btn-primary font-heading inline-flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold"
                >
                  <UserPlus className="h-4 w-4" />
                  Создать досье и попасть в рейтинг
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
