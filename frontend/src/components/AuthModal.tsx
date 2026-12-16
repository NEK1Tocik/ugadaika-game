import { type FormEvent, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Eye,
  EyeOff,
  FolderPlus,
  KeyRound,
  LogIn,
  ShieldCheck,
  X,
} from 'lucide-react'
import { fetchStatistics } from '../api/client'
import { useAuth } from '../context/useAuth'
import { playClick, playError, playSuccess } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

interface AuthModalProps {
  initialTab?: 'login' | 'register'
  onClose: () => void
  onAuthenticated?: (migratedGamesCount: number) => void
}

export function AuthModal({
  initialTab = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const { login, register } = useAuth()
  useEscapeKey(onClose)
  const [tab, setTab] = useState<'login' | 'register'>(initialTab)

  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [guestGamesCount, setGuestGamesCount] = useState<number>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchStatistics(controller.signal)
      .then((stats) => {
        if (!controller.signal.aborted) {
          setGuestGamesCount(stats.total_played)
        }
      })
      .catch(() => {
        // Ignore silent preview error
      })
    return () => controller.abort()
  }, [])

  const handleSwitchTab = (nextTab: 'login' | 'register') => {
    playClick()
    setTab(nextTab)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    const cleanUsername = username.trim()
    const cleanDisplayName = displayName.trim()

    if (!cleanUsername) {
      playError()
      setError('Введите логин.')
      return
    }
    if (tab === 'register') {
      if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanUsername)) {
        playError()
        setError('Логин: 3–24 символа, только латиница, цифры и «_».')
        return
      }
      if (cleanDisplayName.length < 2 || cleanDisplayName.length > 32) {
        playError()
        setError('Имя сыщика должно быть длиной от 2 до 32 символов.')
        return
      }
      if (password.length < 6) {
        playError()
        setError('Пароль должен содержать минимум 6 символов.')
        return
      }
    } else if (!password) {
      playError()
      setError('Введите пароль.')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const response =
        tab === 'login'
          ? await login({ username: cleanUsername, password })
          : await register({
              username: cleanUsername,
              display_name: cleanDisplayName,
              password,
            })

      playSuccess()
      onAuthenticated?.(response.migrated_games_count)
      onClose()
    } catch (err) {
      playError()
      setError(
        err instanceof Error ? err.message : 'Не удалось выполнить запрос.',
      )
    } finally {
      setIsSubmitting(false)
    }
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
        className="tactile-card flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden"
      >
        {/* Шапка модалки */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#C94326] bg-[#FF6B4A] text-white">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Личное дело сыщика
              </h3>
              <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                Сохранение прогресса и наград
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            aria-label="Закрыть окно входа"
            className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {/* Две тактильные вкладки */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSwitchTab('login')}
              className={`tactile-btn-base font-heading inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-extrabold ${
                tab === 'login' ? 'tactile-btn-amber' : 'tactile-btn-neutral'
              }`}
            >
              <LogIn className="h-4 w-4" />
              Вход
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('register')}
              className={`tactile-btn-base font-heading inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-extrabold ${
                tab === 'register' ? 'tactile-btn-amber' : 'tactile-btn-neutral'
              }`}
            >
              <FolderPlus className="h-4 w-4" />
              Создать досье
            </button>
          </div>

          {/* Тёплая заметка о миграции гостя */}
          {tab === 'register' && guestGamesCount > 0 && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-[#047857]/40 bg-[#D1FAE5] p-3.5 text-xs font-semibold text-[#065F46] dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Ваш текущий прогресс гостя (сыграно дел: {guestGamesCount}) автоматически
                перенесётся в новое досье!
              </span>
            </div>
          )}

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="auth-username"
                className="font-heading mb-1.5 block text-xs font-bold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]"
              >
                Логин (латиница и цифры)
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="например: sherlock_01"
                disabled={isSubmitting}
                className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] px-4 py-2.5 text-sm font-medium text-[#1E2430] outline-none transition focus:border-[#FF6B4A] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE] dark:focus:border-[#FF6B4A]"
              />
            </div>

            {tab === 'register' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="font-heading mb-1.5 block text-xs font-bold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]"
                >
                  Имя сыщика
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Как к вам обращаться Шерлоку-Биту?"
                  disabled={isSubmitting}
                  className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] px-4 py-2.5 text-sm font-medium text-[#1E2430] outline-none transition focus:border-[#FF6B4A] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE] dark:focus:border-[#FF6B4A]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="font-heading mb-1.5 block text-xs font-bold tracking-wide text-[#5A6275] uppercase dark:text-[#A6ADC2]"
              >
                Пароль {tab === 'register' ? '(минимум 6 символов)' : ''}
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    tab === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  disabled={isSubmitting}
                  className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] py-2.5 pr-11 pl-4 text-sm font-medium text-[#1E2430] outline-none transition focus:border-[#FF6B4A] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE] dark:focus:border-[#FF6B4A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#5A6275] transition hover:bg-black/5 dark:text-[#A6ADC2] dark:hover:bg-white/10"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border-2 border-[#BE123C]/40 bg-rose-100 px-3.5 py-2.5 text-xs font-bold text-[#9F1239] dark:bg-rose-950/60 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="tactile-btn-base tactile-btn-primary font-heading w-full rounded-2xl px-6 py-3.5 text-sm font-extrabold"
            >
              {isSubmitting
                ? 'Проверяем архив...'
                : tab === 'login'
                  ? 'Войти в бюро'
                  : 'Создать досье и войти'}
            </button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  )
}
