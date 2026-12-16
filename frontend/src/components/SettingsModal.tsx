import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { resetStatistics } from '../api/client'
import { playClick, playError, playSuccess } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

interface SettingsModalProps {
  onClose: () => void
  isDark: boolean
  onToggleTheme: () => void
  soundEnabled: boolean
  onToggleSound: () => void
}

export function SettingsModal({
  onClose,
  isDark,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
}: SettingsModalProps) {
  useEscapeKey(onClose)
  const [confirmReset, setConfirmReset] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [resetMessage, setResetMessage] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)

  const handleToggleSoundClick = () => {
    const nextEnabled = !soundEnabled
    onToggleSound()
    if (nextEnabled) {
      // Trigger test chime right after enabling sound
      window.setTimeout(() => playSuccess(), 20)
    }
  }

  const handleConfirmReset = async () => {
    setIsResetting(true)
    setResetError(null)
    try {
      await resetStatistics()
      playSuccess()
      setConfirmReset(false)
      setResetMessage('Статистика, картотека и достижения сброшены.')
    } catch (err) {
      playError()
      setResetError(
        err instanceof Error ? err.message : 'Не удалось сбросить статистику.',
      )
    } finally {
      setIsResetting(false)
    }
  }

  return (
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
        className="tactile-card flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#047857] bg-[#10B981] text-white">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-xl font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Настройки
              </h3>
              <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                Оформление, звук и данные игры
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            aria-label="Закрыть настройки"
            className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 overflow-y-auto p-6">
          {/* Переключатель темы */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] px-4 py-3.5 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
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
              onClick={() => {
                playClick()
                onToggleTheme()
              }}
              className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {isDark ? 'Светлая' : 'Тёмная'}
            </button>
          </div>

          {/* Тумблер звуковых эффектов */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] px-4 py-3.5 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
            <div>
              <p className="font-heading text-sm font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                Звуковые эффекты
              </p>
              <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                {soundEnabled ? 'Синтезатор включён' : 'Звук выключен'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              onClick={handleToggleSoundClick}
              className={`tactile-btn-base font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${
                soundEnabled ? 'tactile-btn-emerald' : 'tactile-btn-neutral'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4" />
                  Вкл
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" />
                  Выкл
                </>
              )}
            </button>
          </div>

          {/* Сброс статистики */}
          <div className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] p-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
            {!confirmReset ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-heading text-sm font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                    История и награды
                  </p>
                  <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                    Очистить статистику и прогресс
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClick()
                    setResetMessage(null)
                    setResetError(null)
                    setConfirmReset(true)
                  }}
                  className="tactile-btn-base tactile-btn-rose font-heading inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Сбросить
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 text-xs font-semibold text-[#BE123C] dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Вы уверены? Вся история игр и разблокированные достижения будут удалены
                    безвозвратно.
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={() => {
                      playClick()
                      setConfirmReset(false)
                    }}
                    className="tactile-btn-base tactile-btn-neutral font-heading rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={() => void handleConfirmReset()}
                    className="tactile-btn-base tactile-btn-rose font-heading rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    {isResetting ? 'Сброс...' : 'Да, сбросить'}
                  </button>
                </div>
              </div>
            )}

            {resetMessage && (
              <p className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-[#047857] dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                {resetMessage}
              </p>
            )}
            {resetError && (
              <p className="mt-2.5 text-xs font-bold text-[#F43F5E]">{resetError}</p>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            className="tactile-btn-base tactile-btn-neutral font-heading rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            Закрыть
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
