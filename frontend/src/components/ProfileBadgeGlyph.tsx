import {
  Compass,
  Crown,
  Feather,
  KeyRound,
  Search,
  Shield,
} from 'lucide-react'

export function ProfileBadgeGlyph({
  iconId,
  className,
}: {
  iconId?: string
  className?: string
}) {
  switch (iconId) {
    case 'shield':
      return <Shield className={className} />
    case 'compass':
      return <Compass className={className} />
    case 'key':
      return <KeyRound className={className} />
    case 'crown':
      return <Crown className={className} />
    case 'feather':
      return <Feather className={className} />
    default:
      return <Search className={className} />
  }
}
