import {
  Binary,
  BookOpen,
  Compass,
  HelpCircle,
  MapPin,
  PawPrint,
  Search,
  Sparkles,
  User,
  type LucideIcon,
} from 'lucide-react'
import type { GameModeId } from '../types/game'

export interface AccentTheme {
  gradient: string
  softBg: string
  border: string
  text: string
  badge: string
  ring: string
}

const ACCENT_THEMES: Record<string, AccentTheme> = {
  emerald: {
    gradient: 'from-emerald-500 to-teal-600',
    softBg: 'bg-emerald-50 dark:bg-emerald-500/10',
    border: 'border-emerald-200 dark:border-emerald-500/30',
    text: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    ring: 'focus:ring-emerald-500/30',
  },
  indigo: {
    gradient: 'from-indigo-500 to-violet-600',
    softBg: 'bg-indigo-50 dark:bg-indigo-500/10',
    border: 'border-indigo-200 dark:border-indigo-500/30',
    text: 'text-indigo-700 dark:text-indigo-300',
    badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
    ring: 'focus:ring-indigo-500/30',
  },
  amber: {
    gradient: 'from-amber-500 to-orange-600',
    softBg: 'bg-amber-50 dark:bg-amber-500/10',
    border: 'border-amber-200 dark:border-amber-500/30',
    text: 'text-amber-700 dark:text-amber-300',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    ring: 'focus:ring-amber-500/30',
  },
  rose: {
    gradient: 'from-rose-500 to-pink-600',
    softBg: 'bg-rose-50 dark:bg-rose-500/10',
    border: 'border-rose-200 dark:border-rose-500/30',
    text: 'text-rose-700 dark:text-rose-300',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    ring: 'focus:ring-rose-500/30',
  },
}

export function getAccentTheme(accentColor?: string): AccentTheme {
  if (accentColor && accentColor in ACCENT_THEMES) {
    return ACCENT_THEMES[accentColor]
  }
  return ACCENT_THEMES.indigo
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  PawPrint,
  MapPin,
  User,
  BookOpen,
  Compass,
  Sparkles,
}

export function getCategoryIcon(iconName?: string): LucideIcon {
  if (iconName && iconName in CATEGORY_ICONS) {
    return CATEGORY_ICONS[iconName]
  }
  return Sparkles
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

export function getModeAccent(modeId: GameModeId): AccentTheme {
  switch (modeId) {
    case 'classic':
      return ACCENT_THEMES.indigo
    case 'detective':
      return ACCENT_THEMES.amber
    case 'hints':
      return ACCENT_THEMES.emerald
  }
}
