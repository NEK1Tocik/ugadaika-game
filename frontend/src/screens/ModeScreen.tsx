import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookOpen, CheckCircle2, ClipboardList, Play } from 'lucide-react'
import { fetchCategoryItems } from '../api/client'
import { CatalogCheatSheetModal } from '../components/CatalogCheatSheet'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type {
  CategoryItemSummary,
  CategorySummary,
  GameModeId,
  ModeRuleInfo,
} from '../types/game'
import { playClick } from '../utils/sound'
import { getCategoryAccent, getModeAccent, getModeIcon } from '../utils/theme'

interface ModeScreenProps {
  category: CategorySummary
  modes: ModeRuleInfo[]
  initialMode?: GameModeId
  onStartMode: (modeId: GameModeId) => void
  onBack: () => void
}

const STEP_BADGE_COLORS = [
  'bg-[#2563EB] text-white border-[#1D4ED8]',
  'bg-[#F59E0B] text-[#1E2430] border-[#B45309]',
  'bg-[#10B981] text-white border-[#047857]',
  'bg-[#FF6B4A] text-white border-[#C94326]',
]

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
        // Cheat sheet button remains accessible when items load
      })
    return () => controller.abort()
  }, [category.id])

  const selectedMode = modes.find((mode) => mode.id === selectedModeId) ?? modes[0]
  const categoryAccent = getCategoryAccent(category.id, category.accent_color)

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            playClick()
            onBack()
          }}
          className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          К категориям
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`font-heading rounded-lg px-3 py-1 text-xs font-bold ${categoryAccent.badge}`}
          >
            Папка: {category.title}
          </span>
          <span className="font-heading text-xs font-bold tracking-wider text-[#5A6275] uppercase dark:text-[#A6ADC2]">
            Шаг 2 из 2 · Режим
          </span>
        </div>
      </div>

      {/* Карточки трёх режимов */}
      <div className="grid gap-4 md:grid-cols-3">
        {modes.map((mode) => {
          const Icon = getModeIcon(mode.id)
          const accent = getModeAccent(mode.id)
          const isSelected = mode.id === selectedModeId

          return (
            <motion.button
              key={mode.id}
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => {
                playClick()
                setSelectedModeId(mode.id)
              }}
              className={`tactile-card flex flex-col overflow-hidden text-left transition ${
                isSelected
                  ? 'ring-4 ring-[#FF6B4A]/35'
                  : 'opacity-90 hover:opacity-100'
              }`}
            >
              <div className={`h-3 w-full ${accent.topBand}`} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#1E2430]/20 ${accent.solidBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {isSelected && (
                    <span className="font-heading inline-flex items-center gap-1 rounded-lg border-2 border-[#C94326] bg-[#FF6B4A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Выбран
                    </span>
                  )}
                </div>

                <h2 className="font-heading mt-4 text-xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                  {mode.title}
                </h2>
                <p className={`font-heading text-xs font-bold ${accent.text}`}>
                  {mode.subtitle}
                </p>
                <p className="mt-2 text-sm leading-relaxed font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                  {mode.description}
                </p>
              </div>
            </motion.button>
          )
        })}
      </div>

      {/* Памятка сыщика */}
      {selectedMode && (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedMode.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="tactile-card mt-6 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 bg-[#FEF3C7] px-6 py-3.5 dark:border-[#353A4E] dark:bg-[#2C2820]">
              <div className="flex items-center gap-2.5">
                <ClipboardList className="h-5 w-5 text-[#B45309] dark:text-[#FBBF24]" />
                <h3 className="font-heading text-base font-extrabold tracking-wide text-[#1E2430] uppercase dark:text-[#F8F5EE]">
                  Памятка сыщика · {selectedMode.title}
                </h3>
              </div>
            </div>

            <div className="p-6">
              <DetectiveAvatar
                mood="confident"
                size="sm"
                message={`Выбран режим «${selectedMode.title}». Пробегитесь по правилам ниже — и вперёд!`}
              />

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {selectedMode.rules.map((rule, index) => {
                  const circleColor =
                    STEP_BADGE_COLORS[index % STEP_BADGE_COLORS.length]
                  return (
                    <div
                      key={rule}
                      className="flex items-start gap-3 rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-3.5 dark:border-[#353A4E] dark:bg-[#1C1F2B]"
                    >
                      <span
                        className={`font-heading flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold ${circleColor}`}
                      >
                        {index + 1}
                      </span>
                      <p className="text-sm leading-snug font-medium text-[#1E2430] dark:text-[#F8F5EE]">
                        {rule}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#1E2430]/10 pt-5 dark:border-[#353A4E]">
                <button
                  type="button"
                  onClick={() => {
                    playClick()
                    setCheatSheetOpen(true)
                  }}
                  disabled={items.length === 0}
                  className="tactile-btn-base tactile-btn-neutral font-heading inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                >
                  <BookOpen className="h-4 w-4 text-[#0EA5E9]" />
                  Посмотреть список объектов ({items.length || category.items_count})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick()
                    onStartMode(selectedMode.id)
                  }}
                  className="tactile-btn-base tactile-btn-primary font-heading inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-extrabold sm:text-base"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Понятно, начинаем!
                </button>
              </div>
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
