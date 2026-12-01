import { motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import { playClick } from '../utils/sound'

interface GoodbyeScreenProps {
  onReturnToGame: () => void
}

export function GoodbyeScreen({ onReturnToGame }: GoodbyeScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28 }}
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-10"
    >
      <div className="tactile-card p-8 text-center">
        <DetectiveAvatar
          mood="celebrating"
          size="lg"
          layout="vertical"
          message="Спасибо за отличную игру! Все улики аккуратно подшиты в дело. Буду рад видеть вас снова!"
        />

        <h1 className="font-heading mt-6 text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
          Сеанс завершён
        </h1>
        <p className="mt-2 text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
          Вы можете закрыть вкладку или в любой момент вернуться в детективное бюро.
        </p>

        <button
          type="button"
          onClick={() => {
            playClick()
            onReturnToGame()
          }}
          className="tactile-btn-base tactile-btn-primary font-heading mt-7 inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-extrabold"
        >
          <RotateCcw className="h-4 w-4" />
          Вернуться в игру
        </button>
      </div>
    </motion.div>
  )
}
