import { AnimatePresence, motion } from 'framer-motion'
import { Award, BarChart3, Moon, Settings, Sun, X } from 'lucide-react'

export type HomeModalType = 'stats' | 'achievements' | 'settings' | null

interface HomeModalsProps {
  activeModal: HomeModalType
  onClose: () => void
  isDark: boolean
  onToggleTheme: () => void
}

export function HomeModals({
  activeModal,
  onClose,
  isDark,
  onToggleTheme,
}: HomeModalsProps) {
  return (
    <AnimatePresence>
      {activeModal && (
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
            className="tactile-card w-full max-w-md overflow-hidden p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeModal === 'stats' && (
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#0369A1] bg-[#0EA5E9] text-white">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                )}
                {activeModal === 'achievements' && (
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E2430]">
                    <Award className="h-5 w-5" />
                  </div>
                )}
                {activeModal === 'settings' && (
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#047857] bg-[#10B981] text-white">
                    <Settings className="h-5 w-5" />
                  </div>
                )}

                <div>
                  <h3 className="font-heading text-xl font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                    {activeModal === 'stats' && 'Статистика'}
                    {activeModal === 'achievements' && 'Достижения'}
                    {activeModal === 'settings' && 'Настройки'}
                  </h3>
                  {activeModal !== 'settings' && (
                    <span className="mt-0.5 inline-block rounded-md bg-[#FFF3DC] px-2 py-0.5 text-[11px] font-bold text-[#B45309] dark:bg-[#353A4E] dark:text-[#FBBF24]">
                      Будет подключено на следующем этапе
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно"
                className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">
              {activeModal === 'stats' && (
                <div className="rounded-2xl border-2 border-dashed border-[#1E2430]/20 bg-[#FFF8EE] p-4 text-sm font-medium text-[#5A6275] dark:border-[#3E445B] dark:bg-[#1C1F2B] dark:text-[#A6ADC2]">
                  Здесь появится журнал ваших расследований: количество побед, любимая категория,
                  серии игр и статистика по каждому из трёх режимов на базе SQLite.
                </div>
              )}

              {activeModal === 'achievements' && (
                <div className="rounded-2xl border-2 border-dashed border-[#1E2430]/20 bg-[#FFF8EE] p-4 text-sm font-medium text-[#5A6275] dark:border-[#3E445B] dark:bg-[#1C1F2B] dark:text-[#A6ADC2]">
                  Здесь откроется витрина наград сыщика: медали за быстрое угадывание, серии побед
                  и прохождение всех категорий.
                </div>
              )}

              {activeModal === 'settings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] px-4 py-3.5 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                    <div>
                      <p className="font-heading text-sm font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                        Тема оформления
                      </p>
                      <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                        {isDark ? 'Вечерний клуб детективов' : 'Тёплое детективное бюро'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
                    >
                      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                      {isDark ? 'Светлая' : 'Тёмная'}
                    </button>
                  </div>

                  <div className="rounded-2xl border-2 border-dashed border-[#1E2430]/20 bg-[#FFF8EE] px-4 py-3 text-xs font-medium text-[#5A6275] dark:border-[#3E445B] dark:bg-[#1C1F2B] dark:text-[#A6ADC2]">
                    Переключатель звуковых эффектов и сохранение настроек в базе данных появятся на
                    следующем этапе.
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="tactile-btn-base tactile-btn-neutral font-heading rounded-xl px-5 py-2.5 text-sm font-bold"
              >
                Закрыть
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
