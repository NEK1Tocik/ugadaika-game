import { motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'

interface GoodbyeScreenProps {
  onReturnToGame: () => void
}

export function GoodbyeScreen({ onReturnToGame }: GoodbyeScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-10"
    >
      <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-8 text-center shadow-xl shadow-slate-900/5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/30">
        <DetectiveAvatar
          mood="celebrating"
          size="lg"
          layout="vertical"
          message="Спасибо за отличную игру! Все улики аккуратно сложены в папку дела. Буду ждать вас для новых расследований!"
        />

        <h1 className="mt-6 text-2xl font-extrabold text-slate-900 dark:text-white">
          Сеанс завершён
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Вы можете безопасно закрыть вкладку или в любой момент вернуться в главное меню.
        </p>

        <button
          type="button"
          onClick={onReturnToGame}
          className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.02] hover:from-indigo-500 hover:to-violet-500"
        >
          <RotateCcw className="h-4 w-4" />
          Вернуться в игру
        </button>
      </div>
    </motion.div>
  )
}
