import { motion } from 'framer-motion'
import { Award, Shield } from 'lucide-react'
import type { ProgressionInfo } from '../types/game'

interface RankProgressBarProps {
  progression: ProgressionInfo
  compact?: boolean
}

export function RankProgressBar({ progression, compact = false }: RankProgressBarProps) {
  const remainingXp =
    progression.next_rank_xp !== null
      ? Math.max(0, progression.next_rank_xp - progression.total_xp)
      : 0

  return (
    <div
      className={`rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFFDF9] dark:border-[#353A4E] dark:bg-[#232634] ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E2430] bg-[#FEF3C7] text-[#B45309] dark:border-[#F59E0B]/50 dark:bg-[#3A3122] dark:text-[#FBBF24]">
            <Shield className="h-5 w-5 stroke-[2.3]" />
          </div>
          <div>
            <span className="font-heading block text-[11px] font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
              Звание · Уровень {progression.rank_level}
            </span>
            <h3 className="font-heading text-base font-extrabold text-[#1E2430] sm:text-lg dark:text-[#F8F5EE]">
              {progression.rank_title}
            </h3>
          </div>
        </div>

        <span className="font-heading inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E2430] bg-[#FFF8EE] px-3 py-1 text-xs font-extrabold text-[#1E2430] shadow-[0_2px_0_rgba(30,36,48,0.12)] dark:border-[#3E445B] dark:bg-[#1C1F2B] dark:text-[#F8F5EE]">
          <Award className="h-3.5 w-3.5 text-[#F43F5E]" />
          {progression.total_xp} XP
        </span>
      </div>

      <div className="mt-3">
        <div className="h-3 w-full overflow-hidden rounded-lg border-2 border-[#1E2430] bg-[#EFE6D5] dark:border-[#353A4E] dark:bg-[#181A22]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progression.progress_percent}%` }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="h-full bg-[#F59E0B]"
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#64748B] dark:text-[#9CA3AF]">
          {progression.next_rank_title && progression.next_rank_xp !== null ? (
            <>
              <span>
                Следующее звание: <strong className="text-[#1E2430] dark:text-[#F8F5EE]">{progression.next_rank_title}</strong>
              </span>
              <span className="font-heading font-bold text-[#B45309] dark:text-[#FBBF24]">
                Ещё {remainingXp} XP
              </span>
            </>
          ) : (
            <span className="font-heading font-bold text-[#047857] dark:text-emerald-300">
              Высшее звание Детективного бюро достигнуто!
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
