import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Search, X } from 'lucide-react'
import type { CategoryItemSummary } from '../types/game'

interface CatalogCheatSheetModalProps {
  isOpen: boolean
  onClose: () => void
  categoryTitle: string
  items: CategoryItemSummary[]
}

export function CatalogCheatSheetModal({
  isOpen,
  onClose,
  categoryTitle,
  items,
}: CatalogCheatSheetModalProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return items
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(normalized) ||
        String(item.id).includes(normalized),
    )
  }, [items, query])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-indigo-500" />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Шпаргалка: {categoryTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Все {items.length} вариантов, которые можно загадать в этой категории
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть шпаргалку"
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-slate-100 px-5 py-3 dark:border-slate-800/80">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Быстрый поиск по названию или номеру..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 overflow-y-auto p-5 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <span className="text-lg leading-none">{item.emoji}</span>
                  <div className="min-w-0">
                    <span className="block truncate font-medium text-slate-800 dark:text-slate-100">
                      {item.name}
                    </span>
                    <span className="block text-[11px] text-slate-400">№{item.id}</span>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="col-span-full py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  По запросу «{query}» ничего не найдено.
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
