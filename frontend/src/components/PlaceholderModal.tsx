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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeModal === 'stats' && (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                )}
                {activeModal === 'achievements' && (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
                    <Award className="h-5 w-5" />
                  </div>
                )}
                {activeModal === 'settings' && (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Settings className="h-5 w-5" />
                  </div>
                )}

                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {activeModal === 'stats' && 'Статистика'}
                    {activeModal === 'achievements' && 'Достижения'}
                    {activeModal === 'settings' && 'Настройки'}
                  </h3>
                  {activeModal !== 'settings' && (
                    <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Будет подключено на следующем этапе
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно"
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              {activeModal === 'stats' && (
                <div className="space-y-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                  <p>
                    Здесь будет отображаться история ваших партий, процент побед, любимая
                    категория и статистика по каждому из трёх режимов на базе SQLite.
                  </p>
                </div>
              )}

              {activeModal === 'achievements' && (
                <div className="space-y-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                  <p>
                    Система наград и игровых вех (первая победа, быстрое угадывание, серии игр во
                    всех категориях) появится на следующем этапе разработки.
                  </p>
                </div>
              )}

              {activeModal === 'settings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/60">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Оформление интерфейса
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isDark ? 'Включена тёмная тема' : 'Включена светлая тема'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
                    >
                      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                      {isDark ? 'Светлая' : 'Тёмная'}
                    </button>
                  </div>

                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                    Тумблер звуковых эффектов и сохранение настроек в SQLite будут добавлены на
                    следующем этапе.
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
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
