import { type FormEvent, useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarCheck,
  Check,
  Clock,
  Copy,
  Flag,
  Flame,
  HelpCircle,
  Lock,
  Send,
  Shield,
} from 'lucide-react'
import {
  fetchDailyToday,
  giveUpDaily,
  requestDailyNextHint,
  submitDailyGuess,
} from '../api/client'
import { ConfettiBurst } from '../components/ConfettiBurst'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { ErrorRecoveryCard } from '../components/ErrorRecoveryCard'
import { ItemPoster } from '../components/ItemPoster'
import type { AchievementItem, DailyStatusResponse } from '../types/game'
import {
  playCardFlip,
  playClick,
  playError,
  playFanfare,
  playSuccess,
} from '../utils/sound'

interface DailyCaseScreenProps {
  onBack: () => void
  onOpenCasebook: () => void
  onProgressUpdated: (achievements: AchievementItem[], rankedUp?: boolean) => void
}

function formatCountdownToMidnight(): string {
  const now = new Date()
  const nextMidnight = new Date(now)
  nextMidnight.setHours(24, 0, 0, 0)
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000))
  const hours = String(Math.floor(diffSec / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0')
  const seconds = String(diffSec % 60).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

export function DailyCaseScreen({
  onBack,
  onOpenCasebook,
  onProgressUpdated,
}: DailyCaseScreenProps) {
  const [daily, setDaily] = useState<DailyStatusResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [guessInput, setGuessInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [countdown, setCountdown] = useState(formatCountdownToMidnight)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(formatCountdownToMidnight())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const loadDaily = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetchDailyToday(signal)
      if (!signal?.aborted) {
        setDaily(res)
        setError(null)
        setIsLoading(false)
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Не удалось загрузить Дело дня.')
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void fetchDailyToday(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setDaily(res)
          setError(null)
          setIsLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить Дело дня.')
          setIsLoading(false)
        }
      })
    return () => controller.abort()
  }, [])

  const handleSubmitGuess = async (event: FormEvent) => {
    event.preventDefault()
    if (!daily || daily.completed || isSubmitting) return

    const trimmed = guessInput.trim()
    if (!trimmed) {
      playError()
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const updated = await submitDailyGuess(trimmed)
      setDaily(updated)
      setGuessInput('')
      if (updated.completed && updated.completion) {
        if (updated.completion.won) {
          playFanfare()
        } else {
          playError()
        }
        onProgressUpdated(
          updated.completion.newly_unlocked_achievements,
          updated.completion.ranked_up,
        )
      } else {
        playCardFlip()
      }
    } catch (err) {
      playError()
      setError(err instanceof Error ? err.message : 'Не удалось проверить ответ.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleNextHint = async () => {
    if (!daily || daily.completed || isSubmitting || daily.hints_revealed >= daily.total_hints) {
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const updated = await requestDailyNextHint()
      playCardFlip()
      setDaily(updated)
    } catch (err) {
      playError()
      setError(err instanceof Error ? err.message : 'Не удалось открыть улику.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGiveUp = async () => {
    if (!daily || daily.completed || isSubmitting) return
    setIsSubmitting(true)
    setError(null)
    try {
      const updated = await giveUpDaily()
      playError()
      setDaily(updated)
      if (updated.completion) {
        onProgressUpdated(
          updated.completion.newly_unlocked_achievements,
          updated.completion.ranked_up,
        )
      }
    } catch (err) {
      playError()
      setError(err instanceof Error ? err.message : 'Не удалось завершить дело.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopyShare = async () => {
    if (!daily?.completion) return
    try {
      await navigator.clipboard.writeText(daily.completion.share_text)
      playSuccess()
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      playError()
    }
  }

  const handleRetry = () => {
    setIsLoading(true)
    setError(null)
    void loadDaily()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 py-4"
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

        <div className="flex flex-wrap items-center gap-2">
          {daily && (
            <span className="font-heading inline-flex items-center gap-1.5 rounded-xl border-2 border-[#B45309]/40 bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E] dark:border-[#F59E0B]/50 dark:bg-[#3A3122] dark:text-[#FBBF24]">
              <Flame className="h-3.5 w-3.5" />
              Серия: {daily.daily_streak} дн.
            </span>
          )}
          <span className="font-heading inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E2430]/15 bg-[#FFFDF9] px-3 py-1.5 text-xs font-extrabold text-[#1E2430] dark:border-[#353A4E] dark:bg-[#232634] dark:text-[#F8F5EE]">
            <Clock className="h-3.5 w-3.5 text-[#0284C7]" />
            Следующее через {countdown}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="tactile-card p-6 sm:p-8">
          <div className="h-7 w-56 animate-pulse rounded-lg bg-[#EFE6D5] dark:bg-[#2B3040]" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border-2 border-[#1E2430]/10 bg-[#FFF8EE] dark:border-[#353A4E] dark:bg-[#1C1F2B]"
              />
            ))}
          </div>
        </div>
      ) : !daily ? (
        <ErrorRecoveryCard detail={error ?? undefined} onRetry={handleRetry} onGoHome={onBack} />
      ) : (
        <div className="tactile-card relative overflow-hidden">
          <ConfettiBurst active={Boolean(daily.completed && daily.completion?.won)} />
          <div className="h-2.5 w-full bg-[#F59E0B]" />

          <div className="space-y-6 p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#1E2430] bg-[#FEF3C7] text-[#B45309] dark:border-[#F59E0B]/50 dark:bg-[#3A3122] dark:text-[#FBBF24]">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-heading block text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                    Ежедневное расследование · {daily.date_key}
                  </span>
                  <h2 className="font-heading text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    Дело дня №{daily.case_number}
                  </h2>
                </div>
              </div>

              <span className="font-heading rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] px-3 py-1.5 text-xs font-extrabold text-[#1E2430] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#F8F5EE]">
                Категория: {daily.category_title}
              </span>
            </div>

            <DetectiveAvatar mood={daily.mood} size="md" message={daily.message} />

            {!daily.completed ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: daily.total_hints }).map((_, idx) => {
                    const hintText = daily.hints[idx]
                    const isUnlocked = typeof hintText === 'string'
                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border-2 p-4 ${
                          isUnlocked
                            ? 'border-[#1E2430]/20 bg-[#FFF8EE] dark:border-[#3E445B] dark:bg-[#1C1F2B]'
                            : 'border-dashed border-[#1E2430]/20 bg-[#EFE6D5]/55 dark:border-[#353A4E] dark:bg-[#181A22]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span className="font-heading uppercase text-[#B45309] dark:text-[#FBBF24]">
                            Улика #{idx + 1}
                          </span>
                          {!isUnlocked && <Lock className="h-3.5 w-3.5 text-[#64748B]" />}
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#1E2430] dark:text-[#F8F5EE]">
                          {isUnlocked ? hintText : 'Откроется после следующей подсказки или попытки'}
                        </p>
                      </div>
                    )
                  })}
                </div>

                {daily.wrong_guesses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#5A6275] dark:text-[#A6ADC2]">
                      Не подошло:
                    </span>
                    {daily.wrong_guesses.map((w) => (
                      <span
                        key={w}
                        className="rounded-lg border-2 border-[#F43F5E]/30 bg-[#FFF1F2] px-2.5 py-0.5 text-xs font-bold text-[#BE123C] dark:border-[#F43F5E]/40 dark:bg-[#3A2229] dark:text-rose-200"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border-2 border-[#F43F5E] bg-[#FFF1F2] px-4 py-2.5 text-sm font-semibold text-[#BE123C] dark:bg-[#3A2229] dark:text-rose-200">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmitGuess} className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="text"
                      value={guessInput}
                      onChange={(e) => setGuessInput(e.target.value)}
                      placeholder="Введите название объекта..."
                      disabled={isSubmitting}
                      autoFocus
                      className="flex-1 rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] px-4 py-3 text-base font-semibold text-[#1E2430] placeholder:text-[#5A6275]/75 focus:border-[#F59E0B] focus:outline-none dark:border-[#3E445B] dark:bg-[#1C1F2B] dark:text-[#F8F5EE] dark:placeholder:text-[#A6ADC2]/70"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting || !guessInput.trim()}
                      className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold"
                    >
                      <Send className="h-4 w-4" />
                      Проверить
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting || daily.hints_revealed >= daily.total_hints}
                      onClick={handleNextHint}
                      className="tactile-btn-base tactile-btn-amber font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
                    >
                      <HelpCircle className="h-4 w-4" />
                      Ещё улика ({daily.hints_revealed}/{daily.total_hints})
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleGiveUp}
                      className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
                    >
                      <Flag className="h-4 w-4" />
                      Вскрыть ответ
                    </button>
                  </div>
                </form>
              </>
            ) : (
              daily.completion && (
                <div className="space-y-5">
                  <div className="grid items-center gap-6 md:grid-cols-[260px_1fr]">
                    <ItemPoster item={daily.completion.item} />

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-heading rounded-lg px-2.5 py-1 text-xs font-extrabold uppercase ${
                            daily.completion.won
                              ? 'bg-[#ECFDF5] text-[#047857] dark:bg-[#182B27] dark:text-emerald-300'
                              : 'bg-[#FFF1F2] text-[#BE123C] dark:bg-[#3A2229] dark:text-rose-200'
                          }`}
                        >
                          {daily.completion.won ? 'Дело раскрыто' : 'Ответ вскрыт'}
                        </span>

                        {daily.completion.xp_gained > 0 && (
                          <span className="font-heading inline-flex items-center gap-1 rounded-lg border-2 border-[#B45309]/40 bg-[#FEF3C7] px-2.5 py-1 text-xs font-extrabold text-[#92400E] dark:border-[#F59E0B]/40 dark:bg-[#3A3122] dark:text-[#FBBF24]">
                            <Award className="h-3.5 w-3.5" />+{daily.completion.xp_gained} XP
                          </span>
                        )}

                        {daily.completion.is_new_discovery && (
                          <span className="font-heading inline-flex items-center gap-1 rounded-lg border-2 border-[#047857]/40 bg-[#ECFDF5] px-2.5 py-1 text-xs font-extrabold text-[#047857] dark:border-emerald-500/50 dark:bg-[#182B27] dark:text-emerald-300">
                            <BookOpen className="h-3.5 w-3.5" />
                            Новое дело в Картотеке!
                          </span>
                        )}

                        {daily.completion.ranked_up && (
                          <span className="font-heading inline-flex items-center gap-1 rounded-lg border-2 border-[#F43F5E]/40 bg-[#FFF1F2] px-2.5 py-1 text-xs font-extrabold text-[#BE123C] dark:border-[#F43F5E]/50 dark:bg-[#3A2229] dark:text-rose-200">
                            <Shield className="h-3.5 w-3.5" />
                            Повышение: {daily.completion.progression.rank_title}!
                          </span>
                        )}
                      </div>

                      <h3 className="font-heading text-3xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                        {daily.completion.item.name}
                      </h3>

                      <p className="text-sm leading-relaxed text-[#5A6275] dark:text-[#A6ADC2]">
                        {daily.completion.item.description}
                      </p>

                      <div className="rounded-2xl border-2 border-[#B45309]/25 bg-[#FEF3C7]/60 p-3.5 dark:border-[#F59E0B]/30 dark:bg-[#2F291E]">
                        <p className="font-heading text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                          Интересный факт
                        </p>
                        <p className="mt-1 text-sm text-[#1E2430] dark:text-[#F8F5EE]">
                          {daily.completion.item.interesting_fact}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] p-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <pre className="whitespace-pre-wrap font-mono text-xs font-semibold leading-relaxed text-[#1E2430] dark:text-[#F8F5EE]">
                        {daily.completion.share_text}
                      </pre>
                      <button
                        type="button"
                        onClick={handleCopyShare}
                        className="tactile-btn-base tactile-btn-amber font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? 'Скопировано!' : 'Скопировать результат'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 border-t-2 border-[#1E2430]/10 pt-4 dark:border-[#353A4E]">
                    <button
                      type="button"
                      onClick={() => {
                        playClick()
                        onOpenCasebook()
                      }}
                      className="tactile-btn-base tactile-btn-secondary font-heading inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold"
                    >
                      <BookOpen className="h-4 w-4" />
                      Открыть Картотеку
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playClick()
                        onBack()
                      }}
                      className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold"
                    >
                      На главную
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </motion.div>
  )
}
