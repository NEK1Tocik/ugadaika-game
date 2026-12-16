import { type FormEvent, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Award,
  BarChart3,
  Check,
  LogOut,
  Percent,
  Save,
  X,
} from 'lucide-react'
import { fetchAchievements, fetchStatistics } from '../api/client'
import { useAuth } from '../context/useAuth'
import type {
  AchievementsResponse,
  BadgeIcon,
  ProfileAccentColor,
  StatsSummary,
} from '../types/game'
import {
  BADGE_ICON_OPTIONS,
  PROFILE_ACCENT_OPTIONS,
  getProfileAccentConfig,
} from '../utils/profileTheme'
import { playClick, playError, playSuccess } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'
import { ProfileBadgeGlyph } from './ProfileBadgeGlyph'
import { RankProgressBar } from './RankProgressBar'

interface ProfileModalProps {
  onClose: () => void
}

function formatJoinDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export function ProfileModal({ onClose }: ProfileModalProps) {
  const { user, updateProfile, logout } = useAuth()
  useEscapeKey(onClose)

  const [displayName, setDisplayName] = useState(user?.display_name ?? '')
  const [badgeIcon, setBadgeIcon] = useState<BadgeIcon>(
    user?.badge_icon ?? 'search',
  )
  const [accentColor, setAccentColor] = useState<ProfileAccentColor>(
    user?.accent_color ?? 'coral',
  )

  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [achievements, setAchievements] = useState<AchievementsResponse | null>(
    null,
  )

  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      fetchStatistics(controller.signal),
      fetchAchievements(controller.signal),
    ])
      .then(([statsRes, achRes]) => {
        if (!controller.signal.aborted) {
          setStats(statsRes)
          setAchievements(achRes)
        }
      })
      .catch(() => {
        // Keep modal usable even if stats summary fails temporarily
      })
    return () => controller.abort()
  }, [])

  if (!user) return null

  const activeAccent = getProfileAccentConfig(accentColor)

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    if (isSaving) return

    const trimmed = displayName.trim()
    if (trimmed.length < 2 || trimmed.length > 32) {
      playError()
      setSaveError('Имя сыщика должно быть длиной от 2 до 32 символов.')
      return
    }

    setSaveError(null)
    setSaveSuccess(false)
    setIsSaving(true)

    try {
      await updateProfile({
        display_name: trimmed,
        badge_icon: badgeIcon,
        accent_color: accentColor,
      })
      playSuccess()
      setSaveSuccess(true)
    } catch (err) {
      playError()
      setSaveError(
        err instanceof Error ? err.message : 'Не удалось сохранить изменения.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = () => {
    playClick()
    logout()
    onClose()
  }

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
        className="tactile-card flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden"
      >
        {/* Цветная шапка удостоверения */}
        <div
          className={`flex items-center justify-between gap-3 border-b-2 border-[#1E2430] px-6 py-4 dark:border-[#353A4E] ${activeAccent.bgClass} ${activeAccent.textOnBgClass}`}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1E2430] bg-white text-[#1E2430] shadow-[0_3px_0_rgba(30,36,48,0.2)]">
              <ProfileBadgeGlyph iconId={badgeIcon} className="h-7 w-7 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <span className="font-heading block text-xs font-extrabold tracking-wider uppercase opacity-90">
                Удостоверение сыщика
              </span>
              <h3 className="font-heading truncate text-xl font-extrabold leading-tight sm:text-2xl">
                {displayName.trim() || user.display_name}
              </h3>
              <p className="truncate text-xs font-semibold opacity-90">
                @{user.username} · В бюро с {formatJoinDate(user.created_at)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            aria-label="Закрыть удостоверение"
            className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6">
          {stats?.progression && (
            <RankProgressBar progression={stats.progression} compact />
          )}

          {/* Компактная сводка достижений и статистики */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-3 text-center dark:border-[#353A4E] dark:bg-[#1C1F2B]">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#0369A1] dark:text-sky-300">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Дела</span>
              </div>
              <p className="font-heading mt-1 text-xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                {stats ? stats.total_played : '—'}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-3 text-center dark:border-[#353A4E] dark:bg-[#1C1F2B]">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#047857] dark:text-emerald-300">
                <Percent className="h-3.5 w-3.5" />
                <span>Победы</span>
              </div>
              <p className="font-heading mt-1 text-xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                {stats ? `${stats.win_rate}%` : '—'}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-3 text-center dark:border-[#353A4E] dark:bg-[#1C1F2B]">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#B45309] dark:text-amber-300">
                <Award className="h-3.5 w-3.5" />
                <span>Награды</span>
              </div>
              <p className="font-heading mt-1 text-xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                {achievements
                  ? `${achievements.unlocked_count}/${achievements.total_count}`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Блок кастомизации */}
          <form onSubmit={(event) => void handleSave(event)} className="space-y-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="font-heading mb-1.5 block text-xs font-bold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]"
              >
                Отображаемое имя
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value)
                  setSaveSuccess(false)
                }}
                disabled={isSaving}
                className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] px-4 py-2.5 text-sm font-medium text-[#1E2430] outline-none transition focus:border-[#FF6B4A] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE]"
              />
            </div>

            <div>
              <span className="font-heading mb-2 block text-xs font-bold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                Эмблема сыщика
              </span>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {BADGE_ICON_OPTIONS.map((option) => {
                  const Icon = option.Icon
                  const selected = badgeIcon === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        playClick()
                        setBadgeIcon(option.id)
                        setSaveSuccess(false)
                      }}
                      title={option.label}
                      className={`tactile-btn-base flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-[11px] font-bold ${
                        selected ? 'tactile-btn-amber' : 'tactile-btn-neutral'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="font-heading mb-2 block text-xs font-bold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                Акцентный цвет удостоверения
              </span>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {PROFILE_ACCENT_OPTIONS.map((option) => {
                  const selected = accentColor === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        playClick()
                        setAccentColor(option.id)
                        setSaveSuccess(false)
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-xs font-bold transition ${
                        selected
                          ? 'border-[#1E2430] bg-[#FFF3DC] text-[#1E2430] ring-2 ring-[#FF6B4A] dark:border-[#F8F5EE] dark:bg-[#2F3448] dark:text-[#F8F5EE]'
                          : 'border-[#1E2430]/15 bg-[#FFF8EE] text-[#5A6275] hover:border-[#1E2430]/40 dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#A6ADC2]'
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border border-[#1E2430]/30 ${option.swatchClass}`}
                      />
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {saveError && (
              <div className="flex items-start gap-2 rounded-xl border-2 border-[#BE123C]/40 bg-rose-100 px-3.5 py-2.5 text-xs font-bold text-[#9F1239] dark:bg-rose-950/60 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="flex items-center gap-2 rounded-xl border-2 border-[#047857]/40 bg-[#D1FAE5] px-3.5 py-2.5 text-xs font-bold text-[#065F46] dark:bg-emerald-950/50 dark:text-emerald-200">
                <Check className="h-4 w-4 shrink-0" />
                <span>Изменения сохранены в удостоверении!</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#1E2430]/10 pt-4 dark:border-[#353A4E]">
              <button
                type="button"
                onClick={handleLogout}
                className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                Выйти из аккаунта
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold sm:text-sm"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Сохраняем...' : 'Сохранить изменения'}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  )
}
