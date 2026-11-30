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
import { getAccentTheme } from '../utils/theme'

interface ResultScreenProps {
  result: GameResultData
  onPlayAgain: () => void
  onChangeMode: () => void
  onChangeCategory: () => void
  onGoHome: () => void
}

const MODE_LABELS: Record<GameResultData['mode'], string> = {
  classic: 'Режим «Классический»',
  detective: 'Режим «Детектив»',
  hints: 'Режим «Угадай по подсказкам»',
}

export function ResultScreen({
  result,
  onPlayAgain,
  onChangeMode,
  onChangeCategory,
  onGoHome,
}: ResultScreenProps) {
  const accent = getAccentTheme(result.category.accent_color)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35 }}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center py-6"
    >
      <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
        <DetectiveAvatar
          mood={result.detectiveMood}
          size="sm"
          message={result.detectiveMessage}
        />
      </div>

      {/* Карточка раскрытого объекта */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-xl shadow-slate-900/5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/30">
        <div className="grid gap-6 p-6 sm:grid-cols-[200px_1fr] sm:p-8">
          {/* Стильный визуал объекта */}
          <div className="flex flex-col items-center justify-center">
            <motion.div
              initial={{ scale: 0.75, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              className={`relative flex h-44 w-44 items-center justify-center rounded-3xl bg-gradient-to-br ${accent.gradient} p-1 shadow-lg`}
            >
              <div className="flex h-full w-full flex-col items-center justify-center rounded-[21px] bg-white/95 dark:bg-slate-950/90">
                <span className="text-7xl leading-none select-none" role="img" aria-label={result.item.name}>
                  {result.item.emoji}
                </span>
                <span className="mt-3 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  №{result.item.id}
                </span>
              </div>
            </motion.div>
          </div>

          {/* Информация и интересный факт */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${accent.badge}`}>
                  {result.category.title}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {MODE_LABELS[result.mode]}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  <Trophy className="h-3.5 w-3.5" />
                  {result.statLabel}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                {result.item.name}
              </h1>

              <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {result.item.description}
              </p>
            </div>

            <div className="mt-5 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-800 uppercase dark:text-amber-300">
                <Lightbulb className="h-4 w-4" />
                Интересный факт
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                {result.item.interesting_fact}
              </p>
            </div>
          </div>
        </div>

        {/* Панель дальнейших действий */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500"
          >
            <RotateCcw className="h-4 w-4" />
            Сыграть ещё раз
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onChangeMode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Сменить режим
            </button>

            <button
              type="button"
              onClick={onChangeCategory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FolderKanban className="h-4 w-4" />
              Сменить категорию
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
