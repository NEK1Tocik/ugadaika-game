import { AnimatePresence, motion } from 'framer-motion'
import { Award, X } from 'lucide-react'
import type { AchievementItem } from '../types/game'
import { playClick } from '../utils/sound'

interface AchievementToastProps {
  achievements: AchievementItem[]
  onDismiss: (achievementId: string) => void
}

export function AchievementToast({
  achievements,
  onDismiss,
}: AchievementToastProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-3 pl-4"
    >
      <AnimatePresence>
        {achievements.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 48, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 48, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border-2 border-[#B45309] bg-[#FEF3C7] p-4 shadow-[0_6px_0_rgba(180,83,9,0.28)] dark:border-[#F59E0B] dark:bg-[#2E2618] dark:shadow-[0_6px_0_#0F1117]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#B45309] bg-[#F59E0B] text-[#1E2430]">
              <Award className="h-6 w-6" />
            </div>

            <div className="min-w-0 flex-1">
              <span className="font-heading block text-[11px] font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                Новое достижение!
              </span>
              <h4 className="font-heading mt-0.5 text-sm font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                {item.title}
              </h4>
              <p className="mt-0.5 text-xs font-medium text-[#5A6275] dark:text-[#D6CFC2]">
                {item.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick()
                onDismiss(item.id)
              }}
              aria-label="Закрыть уведомление"
              className="rounded-lg p-1 text-[#B45309] transition hover:bg-[#F59E0B]/20 dark:text-[#FBBF24]"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
