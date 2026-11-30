import {
  Binary,
  BookOpen,
  Compass,
  HelpCircle,
  MapPin,
  PawPrint,
  Search,
  Tag,
  User,
  type LucideIcon,
} from 'lucide-react'
import type { GameModeId } from '../types/game'

export interface AccentTheme {
  solidBg: string
  topBand: string
  softBg: string
  badge: string
  text: string
  tileHover: string
  posterBg: string
}

const ACCENT_THEMES: Record<string, AccentTheme> = {
  emerald: {
    solidBg: 'bg-[#10B981] text-white',
    topBand: 'bg-[#10B981]',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    badge:
      'border-2 border-[#047857]/30 bg-emerald-100 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-900/50 dark:text-emerald-200',
    text: 'text-[#047857] dark:text-emerald-400',
    tileHover:
      'hover:border-[#10B981] hover:bg-emerald-50 dark:hover:border-emerald-400 dark:hover:bg-emerald-950/50',
    posterBg: 'bg-emerald-100 dark:bg-emerald-900/40',
  },
  sky: {
    solidBg: 'bg-[#0EA5E9] text-white',
    topBand: 'bg-[#0EA5E9]',
    softBg: 'bg-sky-50 dark:bg-sky-950/40',
    badge:
      'border-2 border-[#0369A1]/30 bg-sky-100 text-sky-900 dark:border-sky-500/40 dark:bg-sky-900/50 dark:text-sky-200',
    text: 'text-[#0369A1] dark:text-sky-400',
    tileHover:
      'hover:border-[#0EA5E9] hover:bg-sky-50 dark:hover:border-sky-400 dark:hover:bg-sky-950/50',
    posterBg: 'bg-sky-100 dark:bg-sky-900/40',
  },
  rose: {
    solidBg: 'bg-[#F43F5E] text-white',
    topBand: 'bg-[#F43F5E]',
    softBg: 'bg-rose-50 dark:bg-rose-950/40',
    badge:
      'border-2 border-[#BE123C]/30 bg-rose-100 text-rose-900 dark:border-rose-500/40 dark:bg-rose-900/50 dark:text-rose-200',
    text: 'text-[#BE123C] dark:text-rose-400',
    tileHover:
      'hover:border-[#F43F5E] hover:bg-rose-50 dark:hover:border-rose-400 dark:hover:bg-rose-950/50',
    posterBg: 'bg-rose-100 dark:bg-rose-900/40',
  },
  blue: {
    solidBg: 'bg-[#2563EB] text-white',
    topBand: 'bg-[#2563EB]',
    softBg: 'bg-blue-50 dark:bg-blue-950/40',
    badge:
      'border-2 border-[#1D4ED8]/30 bg-blue-100 text-blue-900 dark:border-blue-500/40 dark:bg-blue-900/50 dark:text-blue-200',
    text: 'text-[#1D4ED8] dark:text-blue-400',
    tileHover:
      'hover:border-[#2563EB] hover:bg-blue-50 dark:hover:border-blue-400 dark:hover:bg-blue-950/50',
    posterBg: 'bg-blue-100 dark:bg-blue-900/40',
  },
  amber: {
    solidBg: 'bg-[#F59E0B] text-[#1E2430]',
    topBand: 'bg-[#F59E0B]',
    softBg: 'bg-amber-50 dark:bg-amber-950/40',
    badge:
      'border-2 border-[#B45309]/30 bg-amber-100 text-amber-950 dark:border-amber-500/40 dark:bg-amber-900/50 dark:text-amber-200',
    text: 'text-[#B45309] dark:text-amber-400',
    tileHover:
      'hover:border-[#F59E0B] hover:bg-amber-50 dark:hover:border-amber-400 dark:hover:bg-amber-950/50',
    posterBg: 'bg-amber-100 dark:bg-amber-900/40',
  },
  teal: {
    solidBg: 'bg-[#14B8A6] text-white',
    topBand: 'bg-[#14B8A6]',
    softBg: 'bg-teal-50 dark:bg-teal-950/40',
    badge:
      'border-2 border-[#0F766E]/30 bg-teal-100 text-teal-900 dark:border-teal-500/40 dark:bg-teal-900/50 dark:text-teal-200',
    text: 'text-[#0F766E] dark:text-teal-400',
    tileHover:
      'hover:border-[#14B8A6] hover:bg-teal-50 dark:hover:border-teal-400 dark:hover:bg-teal-950/50',
    posterBg: 'bg-teal-100 dark:bg-teal-900/40',
  },
}

const CATEGORY_COLOR_MAP: Record<string, string> = {
  animals: 'emerald',
  cities: 'sky',
  names: 'rose',
}

export function getCategoryAccent(categoryId: string, fallbackAccent?: string): AccentTheme {
  const mappedKey = CATEGORY_COLOR_MAP[categoryId]
  if (mappedKey && mappedKey in ACCENT_THEMES) {
    return ACCENT_THEMES[mappedKey]
  }
  if (fallbackAccent && fallbackAccent in ACCENT_THEMES) {
    return ACCENT_THEMES[fallbackAccent]
  }
  return ACCENT_THEMES.amber
}

export function getModeAccent(modeId: GameModeId): AccentTheme {
  switch (modeId) {
    case 'classic':
      return ACCENT_THEMES.blue
    case 'detective':
      return ACCENT_THEMES.amber
    case 'hints':
      return ACCENT_THEMES.teal
  }
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  PawPrint,
  MapPin,
  User,
  BookOpen,
  Compass,
}

export function getCategoryIcon(iconName?: string): LucideIcon {
  if (iconName && iconName in CATEGORY_ICONS) {
    return CATEGORY_ICONS[iconName]
  }
  return Tag
}

export function getModeIcon(modeId: GameModeId): LucideIcon {
  switch (modeId) {
    case 'classic':
      return Binary
    case 'detective':
      return Search
    case 'hints':
      return HelpCircle
  }
}
