import { motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, RefreshCw } from 'lucide-react'
import { DetectiveAvatar } from '../components/DetectiveAvatar'
import type { CategorySummary } from '../types/game'
import { getAccentTheme, getCategoryIcon } from '../utils/theme'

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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-6"
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад в меню
        </button>

        <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          Шаг 1 из 2 · Выбор темы
        </span>
      </div>

      <div className="mb-8 rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
        <DetectiveAvatar
          mood="curious"
          size="sm"
          message="Выберите тему сегодняшнего расследования! В каждой категории скрыто 31 уникальное слово."
        />
      </div>

      {isLoading && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          <p className="text-sm font-medium">Загружаем категории с сервера...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="mx-auto max-w-lg rounded-3xl border border-rose-200 bg-rose-50/90 p-6 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h2 className="mt-3 text-lg font-bold text-rose-900 dark:text-rose-200">
            Не удалось загрузить категории
          </h2>
          <p className="mt-1.5 text-sm text-rose-700 dark:text-rose-300">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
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
            const accent = getAccentTheme(category.accent_color)

            return (
              <motion.button
                key={category.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.06 }}
                onClick={() => onSelectCategory(category)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white/90 p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.gradient} text-white shadow-md`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${accent.badge}`}
                    >
                      {category.items_count} объектов
                    </span>
                  </div>

                  <h2 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
                    {category.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {category.description}
                  </p>
                </div>

                <div
                  className={`mt-6 inline-flex items-center gap-1.5 text-sm font-semibold ${accent.text}`}
                >
                  <span>Выбрать категорию</span>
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
