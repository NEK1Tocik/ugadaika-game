import { Home, LogOut, Moon, Search, Sun } from 'lucide-react'
import { playClick } from '../utils/sound'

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
    <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 py-3 dark:border-[#353A4E]/80">
      <button
        type="button"
        onClick={() => {
          playClick()
          onGoHome()
        }}
        className="group flex items-center gap-3 text-left transition hover:opacity-95"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-b-[4px] border-[#C94326] bg-[#FF6B4A] text-white shadow-sm transition-transform group-hover:-rotate-3">
          <Search className="h-5 w-5 stroke-[2.5]" />
        </div>
        <div>
          <span className="font-heading block text-xl font-extrabold tracking-tight text-[#1E2430] sm:text-2xl dark:text-[#F8F5EE]">
            Угадай-ка
          </span>
          {subtitle && (
            <span className="block text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
              {subtitle}
            </span>
          )}
        </div>
      </button>

      <div className="flex items-center gap-2.5">
        {showHomeButton && (
          <button
            type="button"
            onClick={() => {
              playClick()
              onGoHome()
            }}
            className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold sm:text-sm"
          >
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">В меню</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playClick()
            onToggleTheme()
          }}
          aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
          title={isDark ? 'Светлая тема' : 'Тёмная тема'}
          className="tactile-btn-base tactile-btn-neutral flex h-10 w-10 items-center justify-center rounded-xl"
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-[#FBBF24]" />
          ) : (
            <Moon className="h-4 w-4 text-[#1E2430]" />
          )}
        </button>

        {showEndSessionButton && (
          <button
            type="button"
            onClick={() => {
              playClick()
              onEndSession()
            }}
            className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold sm:text-sm"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Выйти</span>
          </button>
        )}
      </div>
    </header>
  )
}
