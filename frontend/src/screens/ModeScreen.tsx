import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookOpen, CheckCircle2, Play } from 'lucide-react'
import { fetchCategoryItems } from '../api/client'
import { CatalogCheatSheetModal } from '../components/CatalogCheatSheet'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type {
  CategoryItemSummary,
  CategorySummary,
  GameModeId,
  ModeRuleInfo,
} from '../types/game'
import { getAccentTheme, getModeAccent, getModeIcon } from '../utils/theme'

interface ModeScreenProps {
  category: CategorySummary
  modes: ModeRuleInfo[]
  initialMode?: GameModeId
  onStartMode: (modeId: GameModeId) => void
  onBack: () => void
}

export function ModeScreen({
  category,
  modes,
  initialMode = 'detective',
  onStartMode,
  onBack,
}: ModeScreenProps) {
  const [selectedModeId, setSelectedModeId] = useState<GameModeId>(initialMode)
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false)
  const [items, setItems] = useState<CategoryItemSummary[]>([])

  useEffect(() => {
    const controller = new AbortController()
    void fetchCategoryItems(category.id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setItems(res.items)
        }
      })
      .catch(() => {
        // Cheat sheet button will simply show empty/loading state if offline
      })
    return () => controller.abort()
  }, [category.id])

  const selectedMode = modes.find((mode) => mode.id === selectedModeId) ?? modes[0]
  const categoryAccent = getAccentTheme(category.accent_color)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          К категориям
        </button>

        <div className="flex items-center gap-2.5">
          <span
            className={`rounded-full px-3.5 py-1 text-xs font-semibold ${categoryAccent.badge}`}
          >
            Категория: {category.title}
          </span>
          <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Шаг 2 из 2 · Режим и правила
          </span>
        </div>
      </div>

      {/* Карточки режимов */}
      <div className="grid gap-4 md:grid-cols-3">
        {modes.map((mode) => {
          const Icon = getModeIcon(mode.id)
          const accent = getModeAccent(mode.id)
          const isSelected = mode.id === selectedModeId

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => setSelectedModeId(mode.id)}
              className={`relative flex flex-col rounded-3xl border p-5 text-left transition ${
                isSelected
                  ? `border-indigo-500 bg-white shadow-lg ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-slate-900`
                  : 'border-slate-200/80 bg-white/80 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.gradient} text-white shadow-sm`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                {isSelected && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Выбран
                  </span>
                )}
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                {mode.title}
              </h2>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {mode.subtitle}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {mode.description}
              </p>
            </button>
          )
        })}
      </div>

      {/* Брифинг перед стартом */}
      {selectedMode && (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedMode.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-6 rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-md backdrop-blur-md sm:p-7 dark:border-slate-800 dark:bg-slate-900/90"
          >
            <DetectiveAvatar
              mood="confident"
              size="sm"
              message={`Отличный выбор — режим «${selectedMode.title}»! Ознакомьтесь с краткими правилами перед стартом.`}
            />

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {selectedMode.rules.map((rule, index) => (
                <div
                  key={rule}
                  className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-snug text-slate-700 dark:text-slate-200">
                    {rule}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCheatSheetOpen(true)}
                disabled={items.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <BookOpen className="h-4 w-4 text-indigo-500" />
                Посмотреть список объектов ({items.length || category.items_count})
              </button>

              <button
                type="button"
                onClick={() => onStartMode(selectedMode.id)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.02] hover:from-indigo-500 hover:to-violet-500 sm:text-base"
              >
                <Play className="h-4 w-4 fill-current" />
                Понятно, начинаем!
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      <CatalogCheatSheetModal
        isOpen={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
        categoryTitle={category.title}
        items={items}
      />
    </motion.div>
  )
}
