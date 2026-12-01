import {
  Compass,
  Crown,
  Feather,
  KeyRound,
  Search,
  Shield,
  type LucideIcon,
} from 'lucide-react'
import type { BadgeIcon, ProfileAccentColor } from '../types/game'

export const BADGE_ICON_OPTIONS: Array<{
  id: BadgeIcon
  label: string
  Icon: LucideIcon
}> = [
  { id: 'search', label: 'Лупа', Icon: Search },
  { id: 'shield', label: 'Щит', Icon: Shield },
  { id: 'compass', label: 'Компас', Icon: Compass },
  { id: 'key', label: 'Ключ', Icon: KeyRound },
  { id: 'crown', label: 'Корона', Icon: Crown },
  { id: 'feather', label: 'Перо', Icon: Feather },
]

export const PROFILE_ACCENT_OPTIONS: Array<{
  id: ProfileAccentColor
  label: string
  bgClass: string
  borderClass: string
  textOnBgClass: string
  swatchClass: string
}> = [
  {
    id: 'coral',
    label: 'Коралл',
    bgClass: 'bg-[#FF6B4A]',
    borderClass: 'border-[#C94326]',
    textOnBgClass: 'text-white',
    swatchClass: 'bg-[#FF6B4A]',
  },
  {
    id: 'emerald',
    label: 'Изумруд',
    bgClass: 'bg-[#10B981]',
    borderClass: 'border-[#047857]',
    textOnBgClass: 'text-white',
    swatchClass: 'bg-[#10B981]',
  },
  {
    id: 'sky',
    label: 'Лазурь',
    bgClass: 'bg-[#0EA5E9]',
    borderClass: 'border-[#0369A1]',
    textOnBgClass: 'text-white',
    swatchClass: 'bg-[#0EA5E9]',
  },
  {
    id: 'amber',
    label: 'Янтарь',
    bgClass: 'bg-[#F59E0B]',
    borderClass: 'border-[#B45309]',
    textOnBgClass: 'text-[#1E2430]',
    swatchClass: 'bg-[#F59E0B]',
  },
  {
    id: 'rose',
    label: 'Малина',
    bgClass: 'bg-[#F43F5E]',
    borderClass: 'border-[#BE123C]',
    textOnBgClass: 'text-white',
    swatchClass: 'bg-[#F43F5E]',
  },
  {
    id: 'teal',
    label: 'Бирюза',
    bgClass: 'bg-[#14B8A6]',
    borderClass: 'border-[#0F766E]',
    textOnBgClass: 'text-white',
    swatchClass: 'bg-[#14B8A6]',
  },
]

export function getProfileAccentConfig(colorId?: string) {
  const found = PROFILE_ACCENT_OPTIONS.find((item) => item.id === colorId)
  return found ?? PROFILE_ACCENT_OPTIONS[0]
}
