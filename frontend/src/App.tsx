import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  Binary,
  HelpCircle,
  MapPin,
  Moon,
  PawPrint,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react'

type HealthState =
  | { status: 'checking' }
  | { status: 'online'; project: string }
  | { status: 'offline'; reason: string }

interface HealthResponse {
  status: string
  project: string
}

const MODE_PREVIEWS = [
  {
    title: 'Классический',
    description: '5 бинарных карточек с весами 16, 8, 4, 2, 1 для мгновенного вычисления загаданного номера.',
    icon: Binary,
    accent: 'from-indigo-500 to-blue-500',
  },
  {
    title: 'Детектив',
    description: 'Адаптивный подбор вопросов по информационному выигрышу, эмоции детектива и обработка «Не знаю».',
    icon: Search,
    accent: 'from-amber-500 to-orange-500',
  },
  {
    title: 'Угадай по подсказкам',
    description: 'Обратный режим: детектив загадывает объект и выдаёт подсказки шаг за шагом.',
    icon: HelpCircle,
    accent: 'from-emerald-500 to-teal-500',
  },
] as const

const CATEGORY_PREVIEWS = [
  { name: 'Животные', count: '31+ объект', icon: PawPrint },
  { name: 'Города', count: '31+ объект', icon: MapPin },
  { name: 'Имена', count: '31+ объект', icon: User },
] as const

function getInitialDarkTheme(): boolean {
  if (typeof window === 'undefined') return true
  const saved = window.localStorage.getItem('ugadaika-theme')
  if (saved === 'dark') return true
  if (saved === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkTheme)
  const [health, setHealth] = useState<HealthState>({ status: 'checking' })

  useEffect(() => {
    const root = document.documentElement
    if (isDark) {
      root.classList.add('dark')
      window.localStorage.setItem('ugadaika-theme', 'dark')
    } else {
      root.classList.remove('dark')
      window.localStorage.setItem('ugadaika-theme', 'light')
    }
  }, [isDark])

  const fetchHealth = useCallback(async (signal?: AbortSignal): Promise<HealthState> => {
    try {
      const response = await fetch('/api/health', { signal })
      if (!response.ok) {
        return { status: 'offline', reason: `HTTP ${response.status}` }
      }
      const data = (await response.json()) as Partial<HealthResponse>
      if (data.status === 'ok' && typeof data.project === 'string') {
        return { status: 'online', project: data.project }
      }
      return { status: 'offline', reason: 'Некорректный ответ API' }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return { status: 'checking' }
      }
      return { status: 'offline', reason: 'Сервер недоступен' }
    }
  }, [])

  const handleRefreshHealth = useCallback(async () => {
    setHealth({ status: 'checking' })
    const result = await fetchHealth()
    setHealth(result)
  }, [fetchHealth])

  useEffect(() => {
    const controller = new AbortController()
    void fetchHealth(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setHealth(result)
      }
    })
    return () => controller.abort()
  }, [fetchHealth])

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      {/* Фоновое свечение */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-500/20 via-violet-500/15 to-amber-500/20 blur-3xl dark:from-indigo-500/15 dark:via-violet-500/10 dark:to-amber-500/15"
      />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* Верхняя панель */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">Угадай-ка</span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Этап 1 · Архитектура и каркас приложения
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Индикатор статуса API */}
            <div
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-1.5 text-xs font-medium dark:border-slate-700/80 dark:bg-slate-800/80"
              role="status"
              aria-live="polite"
            >
              {health.status === 'checking' && (
                <>
                  <Activity className="h-3.5 w-3.5 animate-pulse text-amber-500" />
                  <span className="text-slate-600 dark:text-slate-300">Проверка API...</span>
                </>
              )}
              {health.status === 'online' && (
                <>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>
                  <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {health.project}: онлайн
                  </span>
                </>
              )}
              {health.status === 'offline' && (
                <>
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <WifiOff className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  <span className="text-rose-700 dark:text-rose-300">
                    API оффлайн ({health.reason})
                  </span>
                </>
              )}
              <button
                type="button"
                onClick={() => void handleRefreshHealth()}
                title="Повторить проверку /api/health"
                className="ml-1 rounded-lg p-1 text-slate-500 transition hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                aria-label="Повторить проверку статуса бэкенда"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${health.status === 'checking' ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {/* Переключатель темы */}
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Основной контент */}
        <main className="flex flex-1 flex-col justify-center py-10">
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="text-center"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Интеллектуальная веб-игра с виртуальным детективом
            </div>

            <h1 className="mx-auto max-w-2xl bg-gradient-to-r from-slate-900 via-indigo-800 to-slate-900 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl dark:from-white dark:via-indigo-200 dark:to-white">
              «Угадай-ка»
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Скелет проекта успешно развёрнут. Клиентское приложение на React + TypeScript
              подключено к FastAPI-бэкенду через Vite proxy и готово к разработке игровых режимов.
            </p>
          </motion.section>

          {/* Превью игровых режимов */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
            className="mt-10 grid gap-4 sm:grid-cols-3"
          >
            {MODE_PREVIEWS.map((mode) => {
              const Icon = mode.icon
              return (
                <div
                  key={mode.title}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90"
                >
                  <div
                    className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${mode.accent} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {mode.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mode.description}
                  </p>
                </div>
              )
            })}
          </motion.section>

          {/* Категории */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            className="mt-6 rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Стартовые категории каталога
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Хранение в структурированных JSON-файлах в{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                    backend/app/data/
                  </code>
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {CATEGORY_PREVIEWS.map((cat) => {
                  const Icon = cat.icon
                  return (
                    <div
                      key={cat.name}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
                    >
                      <Icon className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                      <span>{cat.name}</span>
                      <span className="text-slate-400 dark:text-slate-500">· {cat.count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </motion.section>
        </main>

        {/* Подвал */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <span>Проект «Угадай-ка» · FastAPI + React + TypeScript</span>
          <span>Запрос состояния: GET /api/health</span>
        </footer>
      </div>
    </div>
  )
}

export default App
