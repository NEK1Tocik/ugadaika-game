import { motion } from 'framer-motion'
import { Award, BarChart3, ChevronRight, Play, Settings } from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { useAuth } from '../context/useAuth'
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
  onOpenModal: (modal: Exclude<HomeModalType, null>) => void
}

export function HomeScreen({ onStartGame, onOpenModal }: HomeScreenProps) {
  const { user } = useAuth()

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

        {/* Нижний ряд Bento: 3 красочные плитки */}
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
            className="tactile-card group flex items-center gap-4 p-4 text-left transition hover:border-[#10B981] dark:hover:border-[#10B981]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#047857] bg-[#10B981] text-white shadow-xs">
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
