import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { fetchCategories, fetchHealth, recordGameResult } from './api/client'
import { AchievementsModal } from './components/AchievementsModal'
import { AchievementToast } from './components/AchievementToast'
import { AuthModal } from './components/AuthModal'
import { Header } from './components/Header'
import { ProfileModal } from './components/ProfileModal'
import { SettingsModal } from './components/SettingsModal'
import { StatsModal } from './components/StatsModal'
import { CategoryScreen } from './screens/CategoryScreen'
import { CasebookScreen } from './screens/CasebookScreen'
import { ClassicGameScreen } from './screens/ClassicGameScreen'
import { DailyCaseScreen } from './screens/DailyCaseScreen'
import { DetectiveGameScreen } from './screens/DetectiveGameScreen'
import { GoodbyeScreen } from './screens/GoodbyeScreen'
import { HintsGameScreen } from './screens/HintsGameScreen'
import { type HomeModalType, HomeScreen } from './screens/HomeScreen'
import { LeaderboardScreen } from './screens/LeaderboardScreen'
import { ModeScreen } from './screens/ModeScreen'
import { ResultScreen } from './screens/ResultScreen'
import type {
  AchievementItem,
  CategorySummary,
  GameModeId,
  GameResultData,
  ModeRuleInfo,
  ScreenId,
} from './types/game'
import {
  getSoundEnabled,
  playError,
  playFanfare,
  setSoundEnabled,
} from './utils/sound'

type ApiStatus =
  | { state: 'checking' }
  | { state: 'online'; project: string }
  | { state: 'offline' }

function getInitialDarkTheme(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem('ugadaika-theme') === 'dark'
}

export function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkTheme)
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(getSoundEnabled)
  const [screen, setScreen] = useState<ScreenId>('home')
  const [activeModal, setActiveModal] = useState<HomeModalType>(null)
  const [toastQueue, setToastQueue] = useState<AchievementItem[]>([])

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
          setApiStatus({ state: 'offline' })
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

  const handleToggleSound = () => {
    setSoundEnabledState((prev) => {
      const next = !prev
      setSoundEnabled(next)
      return next
    })
  }

  const dismissToast = useCallback((achievementId: string) => {
    setToastQueue((prev) => prev.filter((item) => item.id !== achievementId))
  }, [])

  const enqueueAchievementToasts = useCallback(
    (achievements: AchievementItem[], rankedUp?: boolean) => {
      if (achievements.length > 0) {
        setToastQueue((prev) => {
          const existingIds = new Set(prev.map((a) => a.id))
          const additions = achievements.filter((a) => !existingIds.has(a.id))
          return [...prev, ...additions]
        })
        playFanfare()
        achievements.forEach((item) => {
          window.setTimeout(() => {
            dismissToast(item.id)
          }, 5500)
        })
      } else if (rankedUp) {
        playFanfare()
      }
    },
    [dismissToast],
  )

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

    if (result.outcome === 'won') {
      playFanfare()
    } else {
      playError()
    }

    void recordGameResult({
      session_id: result.sessionId,
      category_id: result.category.id,
      mode: result.mode,
      target_name: result.item.name,
      item_id: result.item.id,
      won: result.outcome === 'won',
      steps_count: result.stepsCount,
      duration_seconds: result.durationSeconds ?? 0,
    })
      .then((response) => {
        setGameResult((prev) =>
          prev
            ? {
                ...prev,
                xpGained: response.xp_gained,
                rankedUp: response.ranked_up,
                isNewDiscovery: response.is_new_discovery,
                progression: response.stats.progression,
              }
            : prev,
        )
        enqueueAchievementToasts(
          response.newly_unlocked_achievements,
          response.ranked_up,
        )
      })
      .catch(() => {
        // Keep game result screen responsive even if stats recording fails offline
      })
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
    screen === 'casebook'
      ? 'Картотека дел'
      : screen === 'daily'
        ? 'Дело дня'
        : screen === 'leaderboard'
          ? 'Зал славы бюро'
          : selectedCategory && screen !== 'home' && screen !== 'categories' && screen !== 'goodbye'
            ? `Папка дела: ${selectedCategory.title}`
            : 'Детективное бюро'

  return (
    <div className="flex min-h-screen flex-col px-4 py-3 sm:px-6 lg:px-8">
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onGoHome={handleGoHome}
        onEndSession={handleEndSession}
        onOpenAuth={() => setActiveModal('auth-login')}
        onOpenProfile={() => setActiveModal('profile')}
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
              onOpenDaily={() => setScreen('daily')}
              onOpenCasebook={() => setScreen('casebook')}
              onOpenLeaderboard={() => setScreen('leaderboard')}
              onOpenModal={(modal) => setActiveModal(modal)}
            />
          )}

          {screen === 'daily' && (
            <DailyCaseScreen
              key="daily"
              onBack={handleGoHome}
              onOpenCasebook={() => setScreen('casebook')}
              onProgressUpdated={enqueueAchievementToasts}
            />
          )}

          {screen === 'casebook' && (
            <CasebookScreen key="casebook" onBack={handleGoHome} />
          )}

          {screen === 'leaderboard' && (
            <LeaderboardScreen
              key="leaderboard"
              onBack={handleGoHome}
              onOpenRegister={() => setActiveModal('auth-register')}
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
              onOpenCasebook={() => setScreen('casebook')}
              onGoHome={handleGoHome}
            />
          )}

          {screen === 'goodbye' && (
            <GoodbyeScreen key="goodbye" onReturnToGame={handleGoHome} />
          )}
        </AnimatePresence>
      </main>

      <footer className="mx-auto mt-6 flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t-2 border-[#1E2430]/10 py-3.5 text-xs font-medium text-[#5A6275] dark:border-[#353A4E]/80 dark:text-[#A6ADC2]">
        <span>Игра «Угадай-ка» · Шерлок-Бит</span>

        {/* Маленький ненавязчивый индикатор статуса API */}
        <div className="flex items-center gap-1.5" role="status" aria-live="polite">
          <span
            className={`h-2 w-2 rounded-full ${
              apiStatus.state === 'online'
                ? 'bg-[#10B981]'
                : apiStatus.state === 'checking'
                  ? 'animate-pulse bg-[#F59E0B]'
                  : 'bg-[#F43F5E]'
            }`}
          />
          <span>
            {apiStatus.state === 'online'
              ? 'Сервер на связи'
              : apiStatus.state === 'checking'
                ? 'Подключение...'
                : 'Сервер недоступен'}
          </span>
        </div>
      </footer>

      <AnimatePresence>
        {activeModal === 'stats' && (
          <StatsModal key="stats-modal" onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'achievements' && (
          <AchievementsModal
            key="achievements-modal"
            onClose={() => setActiveModal(null)}
          />
        )}
        {activeModal === 'settings' && (
          <SettingsModal
            key="settings-modal"
            onClose={() => setActiveModal(null)}
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
          />
        )}
        {(activeModal === 'auth-login' || activeModal === 'auth-register') && (
          <AuthModal
            key={activeModal}
            initialTab={activeModal === 'auth-register' ? 'register' : 'login'}
            onClose={() => setActiveModal(null)}
          />
        )}
        {activeModal === 'profile' && (
          <ProfileModal key="profile-modal" onClose={() => setActiveModal(null)} />
        )}
      </AnimatePresence>

      <AchievementToast achievements={toastQueue} onDismiss={dismissToast} />
    </div>
  )
}

export default App
