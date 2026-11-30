import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { fetchCategories, fetchHealth } from './api/client'
import { Header } from './components/Header'
import { HomeModals, type HomeModalType } from './components/PlaceholderModal'
import { CategoryScreen } from './screens/CategoryScreen'
import { ClassicGameScreen } from './screens/ClassicGameScreen'
import { DetectiveGameScreen } from './screens/DetectiveGameScreen'
import { GoodbyeScreen } from './screens/GoodbyeScreen'
import { HintsGameScreen } from './screens/HintsGameScreen'
import { type ApiStatus, HomeScreen } from './screens/HomeScreen'
import { ModeScreen } from './screens/ModeScreen'
import { ResultScreen } from './screens/ResultScreen'
import type {
  CategorySummary,
  GameModeId,
  GameResultData,
  ModeRuleInfo,
  ScreenId,
} from './types/game'

function getInitialDarkTheme(): boolean {
  if (typeof window === 'undefined') return false
  const saved = window.localStorage.getItem('ugadaika-theme')
  if (saved === 'dark') return true
  if (saved === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkTheme)
  const [screen, setScreen] = useState<ScreenId>('home')
  const [activeModal, setActiveModal] = useState<HomeModalType>(null)

  const [apiStatus, setApiStatus] = useState<ApiStatus>({ state: 'checking' })
  const [categories, setCategories] = useState<CategorySummary[]>([])
  const [modes, setModes] = useState<ModeRuleInfo[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)

  const [selectedCategory, setSelectedCategory] = useState<CategorySummary | null>(null)
  const [selectedMode, setSelectedMode] = useState<GameModeId>('detective')
  const [gameResult, setGameResult] = useState<GameResultData | null>(null)
  const [roundKey, setRoundKey] = useState<number>(0)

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

  const loadHealth = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await fetchHealth(signal)
      if (!signal?.aborted) {
        setApiStatus({ state: 'online', project: data.project })
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!signal?.aborted) {
        setApiStatus({
          state: 'offline',
          reason: error instanceof Error ? error.message : 'Сервер недоступен',
        })
      }
    }
  }, [])

  const loadCategories = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await fetchCategories(signal)
      if (!signal?.aborted) {
        setCategories(data.categories)
        setModes(data.modes)
        setCategoriesError(null)
        setCategoriesLoading(false)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!signal?.aborted) {
        setCategoriesError(
          error instanceof Error ? error.message : 'Ошибка загрузки каталога.',
        )
        setCategoriesLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void fetchHealth(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setApiStatus({ state: 'online', project: data.project })
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (!controller.signal.aborted) {
          setApiStatus({
            state: 'offline',
            reason: error instanceof Error ? error.message : 'Сервер недоступен',
          })
        }
      })

    void fetchCategories(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setCategories(data.categories)
          setModes(data.modes)
          setCategoriesError(null)
          setCategoriesLoading(false)
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (!controller.signal.aborted) {
          setCategoriesError(
            error instanceof Error ? error.message : 'Ошибка загрузки каталога.',
          )
          setCategoriesLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  const handleRetryHealth = () => {
    setApiStatus({ state: 'checking' })
    void loadHealth()
  }

  const handleRetryCategories = () => {
    setCategoriesLoading(true)
    setCategoriesError(null)
    void loadCategories()
  }

  const handleStartFromHome = () => {
    if (categories.length === 0 && !categoriesLoading) {
      handleRetryCategories()
    }
    setScreen('categories')
  }

  const handleSelectCategory = (category: CategorySummary) => {
    setSelectedCategory(category)
    setScreen('modes')
  }

  const handleStartMode = (modeId: GameModeId) => {
    setSelectedMode(modeId)
    setGameResult(null)
    setRoundKey((prev) => prev + 1)
    setScreen(modeId)
  }

  const handleGameComplete = (result: GameResultData) => {
    setGameResult(result)
    setScreen('result')
  }

  const handlePlayAgain = () => {
    setGameResult(null)
    setRoundKey((prev) => prev + 1)
    setScreen(selectedMode)
  }

  const handleGoHome = () => {
    setScreen('home')
  }

  const handleEndSession = () => {
    setActiveModal(null)
    setScreen('goodbye')
  }

  const headerSubtitle =
    selectedCategory && screen !== 'home' && screen !== 'categories' && screen !== 'goodbye'
      ? `Категория: ${selectedCategory.title}`
      : 'Интерактивная детективная игра'

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      {/* Фоновые декоративные градиенты */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 left-1/2 h-[28rem] w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-500/20 via-violet-500/15 to-amber-500/20 blur-3xl dark:from-indigo-500/15 dark:via-violet-500/10 dark:to-amber-500/15"
      />

      <div className="relative flex min-h-screen flex-col px-4 py-4 sm:px-6 lg:px-8">
        <Header
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onGoHome={handleGoHome}
          onEndSession={handleEndSession}
          showHomeButton={screen !== 'home' && screen !== 'goodbye'}
          showEndSessionButton={screen !== 'goodbye'}
          subtitle={headerSubtitle}
        />

        <main className="flex flex-1 flex-col">
          <AnimatePresence mode="wait">
            {screen === 'home' && (
              <HomeScreen
                key="home"
                onStartGame={handleStartFromHome}
                onOpenModal={(modal) => setActiveModal(modal)}
                onEndSession={handleEndSession}
                apiStatus={apiStatus}
                onRetryHealth={handleRetryHealth}
              />
            )}

            {screen === 'categories' && (
              <CategoryScreen
                key="categories"
                categories={categories}
                isLoading={categoriesLoading}
                error={categoriesError}
                onRetry={handleRetryCategories}
                onSelectCategory={handleSelectCategory}
                onBack={handleGoHome}
              />
            )}

            {screen === 'modes' && selectedCategory && (
              <ModeScreen
                key={`modes-${selectedCategory.id}`}
                category={selectedCategory}
                modes={modes}
                initialMode={selectedMode}
                onStartMode={handleStartMode}
                onBack={() => setScreen('categories')}
              />
            )}

            {screen === 'classic' && selectedCategory && (
              <ClassicGameScreen
                key={`classic-${selectedCategory.id}-${roundKey}`}
                category={selectedCategory}
                onComplete={handleGameComplete}
                onBackToModes={() => setScreen('modes')}
              />
            )}

            {screen === 'detective' && selectedCategory && (
              <DetectiveGameScreen
                key={`detective-${selectedCategory.id}-${roundKey}`}
                category={selectedCategory}
                onComplete={handleGameComplete}
                onBackToModes={() => setScreen('modes')}
                onChangeCategory={() => setScreen('categories')}
              />
            )}

            {screen === 'hints' && selectedCategory && (
              <HintsGameScreen
                key={`hints-${selectedCategory.id}-${roundKey}`}
                category={selectedCategory}
                onComplete={handleGameComplete}
                onBackToModes={() => setScreen('modes')}
              />
            )}

            {screen === 'result' && gameResult && (
              <ResultScreen
                key="result"
                result={gameResult}
                onPlayAgain={handlePlayAgain}
                onChangeMode={() => setScreen('modes')}
                onChangeCategory={() => setScreen('categories')}
                onGoHome={handleGoHome}
              />
            )}

            {screen === 'goodbye' && (
              <GoodbyeScreen key="goodbye" onReturnToGame={handleGoHome} />
            )}
          </AnimatePresence>
        </main>

        <footer className="mx-auto mt-6 flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <span>Игра «Угадай-ка» · Виртуальный детектив Шерлок-Бит</span>
          <span>React + TypeScript + FastAPI</span>
        </footer>
      </div>

      <HomeModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />
    </div>
  )
}

export default App
