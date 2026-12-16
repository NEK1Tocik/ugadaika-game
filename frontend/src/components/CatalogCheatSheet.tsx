import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Search, X } from 'lucide-react'
import type { CategoryItemSummary } from '../types/game'
import { playClick } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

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
  useEscapeKey(onClose, isOpen)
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2430]/55 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="tactile-card flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/10 bg-[#FFF8EE] px-5 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1E2430] bg-[#F59E0B] text-[#1E2430] dark:border-[#3E445B]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                    Шпаргалка: {categoryTitle}
                  </h3>
                  <p className="text-xs font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                    Все {items.length} вариантов в этой категории
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick()
                  onClose()
                }}
                aria-label="Закрыть шпаргалку"
                className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b-2 border-[#1E2430]/10 px-5 py-3 dark:border-[#353A4E]">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A6275] dark:text-[#A6ADC2]" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Быстрый поиск по названию или номеру..."
                  className="w-full rounded-xl border-2 border-[#1E2430]/20 bg-[#FFF8EE] py-2.5 pr-4 pl-10 text-sm font-medium text-[#1E2430] outline-none transition focus:border-[#FF6B4A] dark:border-[#3E445B] dark:bg-[#181A22] dark:text-[#F8F5EE] dark:focus:border-[#FF6B4A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 overflow-y-auto p-5 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] px-3 py-2.5 transition hover:-translate-y-0.5 hover:border-[#FF6B4A] hover:bg-white dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:hover:border-[#FF6B4A] dark:hover:bg-[#2A2E3F]"
                >
                  <span className="text-2xl leading-none">{item.emoji}</span>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#1E2430] dark:text-[#F8F5EE]">
                      {item.name}
                    </span>
                    <span className="block text-[11px] font-bold text-[#5A6275] dark:text-[#A6ADC2]">
                      №{item.id}
                    </span>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="col-span-full py-6 text-center text-sm font-medium text-[#5A6275] dark:text-[#A6ADC2]">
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
