import { motion } from 'framer-motion'
import {
  FolderKanban,
  Home,
  Lightbulb,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type { GameResultData } from '../types/game'
import { playClick } from '../utils/sound'
import { getCategoryAccent } from '../utils/theme'

interface ResultScreenProps {
  result: GameResultData
  onPlayAgain: () => void
  onChangeMode: () => void
  onChangeCategory: () => void
  onGoHome: () => void
}

const MODE_LABELS: Record<GameResultData['mode'], string> = {
  classic: 'Классический',
  detective: 'Детектив',
  hints: 'По подсказкам',
}

export function ResultScreen({
  result,
  onPlayAgain,
  onChangeMode,
  onChangeCategory,
  onGoHome,
}: ResultScreenProps) {
  const accent = getCategoryAccent(result.category.id, result.category.accent_color)
  const isWon = result.outcome === 'won'

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.32 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center py-6"
    >
      <div className="mb-6">
        <DetectiveAvatar
          mood={result.detectiveMood}
          size="sm"
          message={result.detectiveMessage}
        />
      </div>

      {/* Карточка раскрытого дела */}
      <div className="tactile-card relative overflow-visible">
        {/* Наклонённый штамп / лента сверху */}
        <div className="flex justify-center sm:justify-start sm:pl-8">
          <div
            className={`font-heading -mt-4 inline-flex -rotate-2 items-center gap-2 rounded-xl border-2 px-4 py-1.5 text-sm font-extrabold tracking-wide uppercase shadow-[0_4px_0_rgba(30,36,48,0.18)] ${
              isWon
                ? 'border-[#047857] bg-[#10B981] text-white'
                : 'border-[#B45309] bg-[#F59E0B] text-[#1E2430]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            {isWon ? 'Дело раскрыто!' : 'Ответ раскрыт'}
          </div>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-[210px_1fr] sm:p-8">
          {/* Красочный постер объекта */}
          <div className="flex flex-col items-center justify-center">
            <motion.div
              initial={{ scale: 0.78, rotate: -6 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              className={`flex h-48 w-48 flex-col items-center justify-center rounded-3xl border-2 border-[#1E2430] shadow-[0_6px_0_rgba(30,36,48,0.16)] dark:border-[#3E445B] ${accent.posterBg}`}
            >
              <span
                className="text-7xl leading-none select-none"
                role="img"
                aria-label={result.item.name}
              >
                {result.item.emoji}
              </span>
              <span className="font-heading mt-3 rounded-lg border-2 border-[#1E2430]/20 bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#1E2430] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#F8F5EE]">
                №{result.item.id}
              </span>
            </motion.div>
          </div>

          {/* Описание и заметка «Интересный факт» */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-heading rounded-lg px-2.5 py-1 text-xs font-bold ${accent.badge}`}>
                  {result.category.title}
                </span>
                <span className="font-heading rounded-lg border-2 border-[#1E2430]/15 bg-[#FFF8EE] px-2.5 py-1 text-xs font-bold text-[#1E2430] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-[#F8F5EE]">
                  {MODE_LABELS[result.mode]}
                </span>
                <span className="font-heading rounded-lg border-2 border-[#B45309]/30 bg-[#FEF3C7] px-2.5 py-1 text-xs font-bold text-[#92400E] dark:border-[#F59E0B]/40 dark:bg-[#3A3122] dark:text-[#FBBF24]">
                  {result.statLabel}
                </span>
              </div>

              <h1 className="font-heading mt-4 text-3xl font-extrabold tracking-tight text-[#1E2430] sm:text-4xl dark:text-[#F8F5EE]">
                {result.item.name}
              </h1>

              <p className="mt-2.5 text-base leading-relaxed font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                {result.item.description}
              </p>
            </div>

            {/* Тёплая карточка-стикер из блокнота */}
            <div className="mt-5 rounded-2xl border-2 border-[#B45309] bg-[#FEF3C7] p-4 shadow-[0_4px_0_rgba(180,83,9,0.2)] dark:border-[#F59E0B]/60 dark:bg-[#322A1B]">
              <div className="font-heading flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                <Lightbulb className="h-4 w-4" />
                Интересный факт
              </div>
              <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#451A03] dark:text-[#FEF3C7]">
                {result.item.interesting_fact}
              </p>
            </div>
          </div>
        </div>

        {/* Сбалансированный ряд тактильных кнопок действий */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-[22px] border-t-2 border-[#1E2430]/10 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <button
            type="button"
            onClick={() => {
              playClick()
              onPlayAgain()
            }}
            className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
          >
            <RotateCcw className="h-4 w-4" />
            Сыграть ещё раз
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playClick()
                onChangeMode()
              }}
              className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Сменить режим
            </button>

            <button
              type="button"
              onClick={() => {
                playClick()
                onChangeCategory()
              }}
              className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold sm:text-sm"
            >
              <FolderKanban className="h-4 w-4" />
              Сменить категорию
            </button>

            <button
              type="button"
              onClick={() => {
                playClick()
                onGoHome()
              }}
              className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold sm:text-sm"
            >
              <Home className="h-4 w-4" />
              В главное меню
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
