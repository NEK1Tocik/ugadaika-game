import { useState } from 'react'
import { motion } from 'framer-motion'

export interface ItemPosterData {
  id: number
  name: string
  emoji: string
  image_url: string
}

interface ItemPosterProps {
  item: ItemPosterData
  className?: string
}

export function ItemPoster({ item, className = '' }: ItemPosterProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showFallback = !item.image_url || failedSrc === item.image_url

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 240, damping: 18 }}
      className={`overflow-hidden rounded-2xl border-2 border-[#1E2430] bg-[#FFF8EE] shadow-[0_6px_0_rgba(30,36,48,0.14)] dark:border-[#3E445B] dark:bg-[#1C1F2B] dark:shadow-[0_6px_0_#0F1117] ${className}`}
    >
      {showFallback ? (
        <div className="flex aspect-[16/10] w-full flex-col items-center justify-center p-4">
          <span
            className="text-7xl leading-none select-none"
            role="img"
            aria-label={item.name}
          >
            {item.emoji}
          </span>
          <span className="font-heading mt-3 rounded-lg border-2 border-[#1E2430]/20 bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#1E2430] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#F8F5EE]">
            №{item.id}
          </span>
        </div>
      ) : (
        <img
          src={item.image_url}
          alt={item.name}
          onError={() => setFailedSrc(item.image_url)}
          className="block aspect-[16/10] w-full object-cover"
        />
      )}
    </motion.div>
  )
}
