import { motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, RefreshCw } from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type { CategorySummary } from '../types/game'
import { playClick } from '../utils/sound'
import { getCategoryAccent, getCategoryIcon } from '../utils/theme'

interface CategoryScreenProps {
  categories: CategorySummary[]
  isLoading: boolean
  error: string | null
  onRetry: () => void
  onSelectCategory: (category: CategorySummary) => void
  onBack: () => void
}

export function CategoryScreen({
  categories,
  isLoading,
  error,
  onRetry,
  onSelectCategory,
  onBack,
}: CategoryScreenProps) {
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
          Назад в меню
        </button>

        <span className="font-heading text-xs font-bold tracking-wider text-[#5A6275] uppercase dark:text-[#A6ADC2]">
          Шаг 1 из 2 · Выбор категории
        </span>
      </div>

      <div className="mb-8">
        <DetectiveAvatar
          mood="curious"
          size="sm"
          message="Выберите папку дела! В каждой категории скрыто ровно 31 уникальное слово."
        />
      </div>

      {isLoading && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-[#5A6275] dark:text-[#A6ADC2]">
          <Loader2 className="h-8 w-8 animate-spin text-[#FF6B4A]" />
          <p className="text-sm font-semibold">Открываем архив категорий...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="tactile-card mx-auto max-w-lg p-6 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#F43F5E]" />
          <h2 className="font-heading mt-3 text-lg font-bold text-[#1E2430] dark:text-[#F8F5EE]">
            Не удалось загрузить категории
          </h2>
          <p className="mt-1.5 text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="tactile-btn-base tactile-btn-primary font-heading mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
          >
            <RefreshCw className="h-4 w-4" />
            Повторить попытку
          </button>
        </div>
      )}

      {!isLoading && !error && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const Icon = getCategoryIcon(category.icon)
            const accent = getCategoryAccent(category.id, category.accent_color)

            return (
              <motion.button
                key={category.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.25, delay: index * 0.05 }}
                onClick={() => {
                  playClick()
                  onSelectCategory(category)
                }}
                className="tactile-card group flex flex-col justify-between overflow-hidden text-left"
              >
                <div>
                  {/* Цветная верхняя полоса карточки */}
                  <div className={`h-3.5 w-full ${accent.topBand}`} />

                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-[#1E2430]/20 shadow-xs ${accent.solidBg}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <span
                        className={`font-heading rounded-lg px-2.5 py-1 text-xs font-bold ${accent.badge}`}
                      >
                        {category.items_count} объектов
                      </span>
                    </div>

                    <h2 className="font-heading mt-5 text-2xl font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                      {category.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                      {category.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`font-heading flex items-center justify-between border-t-2 border-[#1E2430]/10 px-6 py-3.5 text-sm font-bold dark:border-[#353A4E] ${accent.text}`}
                >
                  <span>Открыть категорию</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </motion.button>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
