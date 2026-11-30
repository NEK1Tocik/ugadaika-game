import { motion } from 'framer-motion'
import {
  Activity,
  Award,
  BarChart3,
  LogOut,
  Play,
  Settings,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type { HomeModalType } from '../components/PlaceholderModal'

export type ApiStatus =
  | { state: 'checking' }
  | { state: 'online'; project: string }
  | { state: 'offline'; reason: string }

interface HomeScreenProps {
  onStartGame: () => void
  onOpenModal: (modal: Exclude<HomeModalType, null>) => void
  onEndSession: () => void
  apiStatus: ApiStatus
  onRetryHealth: () => void
}

export function HomeScreen({
  onStartGame,
  onOpenModal,
  onEndSession,
  apiStatus,
  onRetryHealth,
}: HomeScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center py-6 sm:py-10"
    >
      <div className="rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-md sm:p-10 dark:border-slate-800/90 dark:bg-slate-900/85 dark:shadow-black/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Интеллектуальная детективная игра
          </div>

          <button
            type="button"
            onClick={onRetryHealth}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title="Нажмите, чтобы проверить соединение с сервером"
          >
            {apiStatus.state === 'checking' && (
              <>
                <Activity className="h-3.5 w-3.5 animate-pulse text-amber-500" />
                <span>Проверка сервера...</span>
              </>
            )}
            {apiStatus.state === 'online' && (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-700 dark:text-emerald-300">
                  {apiStatus.project} на связи
                </span>
              </>
            )}
            {apiStatus.state === 'offline' && (
              <>
                <WifiOff className="h-3.5 w-3.5 text-rose-500" />
                <span className="text-rose-700 dark:text-rose-300">
                  Бэкенд недоступен
                </span>
              </>
            )}
          </button>
        </div>

        <div className="mt-7">
          <DetectiveAvatar
            mood="curious"
            size="lg"
            message="Привет! Я детектив Шерлок-Бит. Загадайте животное, город или имя — я раскрою его с помощью логики, вопросов или проверю вашу интуицию по подсказкам!"
          />
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.02] hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99]"
          >
            <Play className="h-5 w-5 fill-current" />
            Начать игру
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenModal('stats')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <BarChart3 className="h-4 w-4 text-indigo-500" />
              Статистика
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('achievements')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Award className="h-4 w-4 text-amber-500" />
              Достижения
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Settings className="h-4 w-4 text-emerald-500" />
              Настройки
            </button>

            <button
              type="button"
              onClick={onEndSession}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
              Завершить сеанс
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
