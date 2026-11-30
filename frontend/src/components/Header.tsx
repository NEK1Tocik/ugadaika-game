import { Home, LogOut, Moon, Search, Sun } from 'lucide-react'

interface HeaderProps {
  isDark: boolean
  onToggleTheme: () => void
  onGoHome: () => void
  onEndSession: () => void
  showHomeButton: boolean
  showEndSessionButton: boolean
  subtitle?: string
}

export function Header({
  isDark,
  onToggleTheme,
  onGoHome,
  onEndSession,
  showHomeButton,
  showEndSessionButton,
  subtitle,
}: HeaderProps) {
  return (
    <header className="sticky top-3 z-30 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80">
      <button
        type="button"
        onClick={onGoHome}
        className="group flex items-center gap-3 text-left transition hover:opacity-90"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 transition group-hover:scale-105">
          <Search className="h-5 w-5" />
        </div>
        <div>
          <span className="block text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Угадай-ка
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {subtitle ?? 'Детективная веб-игра'}
          </span>
        </div>
      </button>

      <div className="flex items-center gap-2">
        {showHomeButton && (
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">В меню</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
          title={isDark ? 'Светлая тема' : 'Тёмная тема'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-100 sm:h-10 sm:w-10 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {showEndSessionButton && (
          <button
            type="button"
            onClick={onEndSession}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:text-sm dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Завершить сеанс</span>
          </button>
        )}
      </div>
    </header>
  )
}
