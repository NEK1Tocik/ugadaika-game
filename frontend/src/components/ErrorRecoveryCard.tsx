import { motion } from 'framer-motion'
import { Home, RefreshCw, RotateCcw } from 'lucide-react'
import { playClick } from '../utils/sound'
import { DetectiveAvatar } from './DetectiveAvatar'

interface ErrorRecoveryCardProps {
  detail?: string
  onRetry?: () => void
  onRestart?: () => void
  onGoHome?: () => void
}

export function ErrorRecoveryCard({
  detail,
  onRetry,
  onRestart,
  onGoHome,
}: ErrorRecoveryCardProps) {
  const message = detail
    ? `Кажется, связь с архивом прервалась (${detail}). Но мы можем быстро всё восстановить!`
    : 'Кажется, связь с архивом прервалась или сессия была сброшена. Попробуем ещё раз!'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto my-8 w-full max-w-2xl"
    >
      <div className="tactile-card overflow-hidden">
        <div className="h-2.5 w-full bg-[#F43F5E]" />
        <div className="p-6 sm:p-8">
          <DetectiveAvatar mood="confused" size="md" message={message} />

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t-2 border-[#1E2430]/10 pt-5 dark:border-[#353A4E]">
            {onRetry && (
              <button
                type="button"
                onClick={() => {
                  playClick()
                  onRetry()
                }}
                className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold"
              >
                <RefreshCw className="h-4 w-4" />
                Повторить
              </button>
            )}

            {onRestart && (
              <button
                type="button"
                onClick={() => {
                  playClick()
                  onRestart()
                }}
                className="tactile-btn-base tactile-btn-amber font-heading inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold"
              >
                <RotateCcw className="h-4 w-4" />
                Начать партию заново
              </button>
            )}

            {onGoHome && (
              <button
                type="button"
                onClick={() => {
                  playClick()
                  onGoHome()
                }}
                className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold"
              >
                <Home className="h-4 w-4" />
                В меню
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
