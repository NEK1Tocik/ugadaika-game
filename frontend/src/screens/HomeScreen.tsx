import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ChevronRight,
  Flame,
  Play,
  Settings,
  Trophy,
} from 'lucide-react'
import { fetchCasebook, fetchDailyToday, fetchStatistics } from '../api/client'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { RankProgressBar } from '../components/RankProgressBar'
import { useAuth } from '../context/useAuth'
import type { CasebookResponse, DailyStatusResponse, StatsSummary } from '../types/game'
import { playClick } from '../utils/sound'

export type HomeModalType =
  | 'stats'
  | 'achievements'
  | 'settings'
  | 'auth-login'
  | 'auth-register'
  | 'profile'
  | null

interface HomeScreenProps {
  onStartGame: () => void
  onOpenDaily: () => void
  onOpenCasebook: () => void
  onOpenLeaderboard: () => void
  onOpenModal: (modal: Exclude<HomeModalType, null>) => void
}

export function HomeScreen({
  onStartGame,
  onOpenDaily,
  onOpenCasebook,
  onOpenLeaderboard,
  onOpenModal,
}: HomeScreenProps) {
  const { user } = useAuth()
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [casebook, setCasebook] = useState<CasebookResponse | null>(null)
  const [daily, setDaily] = useState<DailyStatusResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      fetchStatistics(controller.signal),
      fetchCasebook(controller.signal),
      fetchDailyToday(controller.signal),
    ])
      .then(([statsRes, casebookRes, dailyRes]) => {
        if (!controller.signal.aborted) {
          setStats(statsRes)
          setCasebook(casebookRes)
          setDaily(dailyRes)
        }
      })
      .catch(() => {
        // Keep home screen responsive if optional summary endpoints fail offline
      })
    return () => controller.abort()
  }, [user?.id])

  const greetingHeadline = user
    ? `С возвращением, ${user.display_name}!`
    : 'Привет! Я Шерлок-Бит'

  const greetingMessage = user
    ? 'Новое дело уже на столе. Выберите категорию и режим — проверим вашу дедукцию и пополним коллекцию наград!'
    : 'Загадайте животное, город или имя — я вычислю его за пару шагов по бинарным карточкам, раскрою с помощью хитрых вопросов или проверю вашу интуицию по подсказкам!'

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center py-6 sm:py-8"
    >
      {/* Асимметричная Bento-сетка */}
      <div className="grid gap-5">
        {/* Главная сцена: детектив + комиксное облачко + кнопка старта */}
        <section className="tactile-card relative overflow-hidden p-6 sm:p-9">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2.5 bg-gradient-to-r from-[#FF6B4A] via-[#F59E0B] to-[#10B981]"
          />

          <div className="mt-2 flex flex-col gap-6">
            <DetectiveAvatar
              mood={user ? 'confident' : 'curious'}
              size="lg"
              headline={greetingHeadline}
              message={greetingMessage}
            />

            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#1E2430]/10 pt-5 dark:border-[#353A4E]">
              <p className="text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                3 категории · 93 объекта · 3 игровых режима
              </p>

              <button
                type="button"
                onClick={() => {
                  playClick()
                  onStartGame()
                }}
                className="tactile-btn-base tactile-btn-primary font-heading inline-flex w-full items-center justify-center gap-2.5 rounded-2xl px-8 py-4 text-base font-extrabold tracking-wide sm:w-auto sm:text-lg"
              >
                <Play className="h-5 w-5 fill-current" />
                Начать игру
              </button>
            </div>
          </div>
        </section>

        {/* Полоса звания и опыта + карточка «Дело дня» */}
        <section className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          {stats?.progression ? (
            <RankProgressBar progression={stats.progression} />
          ) : (
            <div className="h-[116px] animate-pulse rounded-2xl border-2 border-[#1E2430]/10 bg-[#FFFDF9] dark:border-[#353A4E] dark:bg-[#232634]" />
          )}

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => {
              playClick()
              onOpenDaily()
            }}
            className="tactile-card group flex items-center justify-between gap-4 border-2 border-[#B45309]/50 bg-[#FEF3C7]/45 p-4 text-left transition hover:border-[#F59E0B] sm:p-5 dark:border-[#F59E0B]/40 dark:bg-[#2E271C]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1E2430] bg-[#F59E0B] text-[#1E2430] shadow-xs">
                <CalendarCheck className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                    {daily ? `Дело дня №${daily.case_number}` : 'Дело дня'}
                  </span>
                  {daily && daily.daily_streak > 0 && (
                    <span className="font-heading inline-flex items-center gap-1 rounded-md border border-[#B45309]/40 bg-[#FFF8EE] px-1.5 py-0.5 text-[11px] font-extrabold text-[#92400E] dark:border-[#F59E0B]/40 dark:bg-[#1C1F2B] dark:text-[#FBBF24]">
                      <Flame className="h-3 w-3" />
                      {daily.daily_streak}
                    </span>
                  )}
                </div>
                <h2 className="font-heading mt-0.5 truncate text-base font-extrabold text-[#1E2430] sm:text-lg dark:text-[#F8F5EE]">
                  {daily?.completed
                    ? daily.status === 'won'
                      ? `Раскрыто (${daily.completion?.hints_used ?? daily.hints_revealed}/4)`
                      : 'Ответ вскрыт'
                    : daily
                      ? `${daily.category_title} · +75 XP`
                      : 'Новое дело ждёт'}
                </h2>
              </div>
            </div>

            <span className="tactile-btn-base tactile-btn-amber font-heading shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold">
              {daily?.completed ? 'Итог' : 'Играть'}
            </span>
          </motion.button>
        </section>

        {/* Средний ряд Bento: Картотека и Зал славы бюро */}
        <section className="grid gap-4 sm:grid-cols-2">
          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => {
              playClick()
              onOpenCasebook()
            }}
            className="tactile-card group flex items-center gap-4 p-4 text-left transition hover:border-[#10B981] dark:hover:border-[#10B981]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#047857] bg-[#10B981] text-white shadow-xs">
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Картотека
              </h2>
              <p className="truncate text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                {casebook
                  ? `${casebook.discovered_count} / ${casebook.total_count} дел`
                  : 'Коллекция досье'}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#5A6275] transition-transform group-hover:translate-x-0.5 dark:text-[#A6ADC2]" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => {
              playClick()
              onOpenLeaderboard()
            }}
            className="tactile-card group flex items-center gap-4 p-4 text-left transition hover:border-[#F43F5E] dark:hover:border-[#F43F5E]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#BE123C] bg-[#F43F5E] text-white shadow-xs">
              <Trophy className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Рейтинг
              </h2>
              <p className="truncate text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                Зал славы бюро
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#5A6275] transition-transform group-hover:translate-x-0.5 dark:text-[#A6ADC2]" />
          </motion.button>
        </section>

        {/* Нижний ряд Bento: Статистика, Достижения, Настройки */}
        <section className="grid gap-4 sm:grid-cols-3">
          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => {
              playClick()
              onOpenModal('stats')
            }}
            className="tactile-card group flex items-center gap-4 p-4 text-left transition hover:border-[#0EA5E9] dark:hover:border-[#0EA5E9]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0369A1] bg-[#0EA5E9] text-white shadow-xs">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Статистика
              </h2>
              <p className="truncate text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                Журнал побед и серий
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#5A6275] transition-transform group-hover:translate-x-0.5 dark:text-[#A6ADC2]" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => {
              playClick()
              onOpenModal('achievements')
            }}
            className="tactile-card group flex items-center gap-4 p-4 text-left transition hover:border-[#F59E0B] dark:hover:border-[#F59E0B]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E2430] shadow-xs">
              <Award className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Достижения
              </h2>
              <p className="truncate text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                Медали и трофеи сыщика
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#5A6275] transition-transform group-hover:translate-x-0.5 dark:text-[#A6ADC2]" />
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            onClick={() => {
              playClick()
              onOpenModal('settings')
            }}
            className="tactile-card group flex items-center gap-4 p-4 text-left transition hover:border-[#FF6B4A] dark:hover:border-[#FF6B4A]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#C94326] bg-[#FF6B4A] text-white shadow-xs">
              <Settings className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-base font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Настройки
              </h2>
              <p className="truncate text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                Тема оформления и звук
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-[#5A6275] transition-transform group-hover:translate-x-0.5 dark:text-[#A6ADC2]" />
          </motion.button>
        </section>

        {/* Ненавязчивая подсказка для гостя без блокировки входа в игру */}
        {!user && (
          <p className="text-center text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
            Вы играете как гость — можно{' '}
            <button
              type="button"
              onClick={() => {
                playClick()
                onOpenModal('auth-register')
              }}
              className="font-heading font-bold text-[#FF6B4A] underline decoration-2 underline-offset-2 transition hover:text-[#C94326] dark:hover:text-[#FF8A70]"
            >
              создать досье
            </button>
            , чтобы сохранить прогресс и настроить удостоверение сыщика.
          </p>
        )}
      </div>
    </motion.div>
  )
}
