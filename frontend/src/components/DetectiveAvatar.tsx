import { AnimatePresence, motion } from 'framer-motion'
import type { DetectiveMood } from '../types/game'

interface DetectiveAvatarProps {
  mood: DetectiveMood
  message?: string
  size?: 'sm' | 'md' | 'lg'
  layout?: 'horizontal' | 'vertical'
}

interface MoodConfig {
  label: string
  auraClass: string
  badgeClass: string
  bodyRotate: number
  bodyY: number
  glassRotate: number
  glassX: number
  glassY: number
  pupilX: number
  pupilY: number
  eyeScaleY: number
  leftBrow: string
  rightBrow: string
  mouthPath: string
  mouthFill?: string
}

const MOOD_CONFIGS: Record<DetectiveMood, MoodConfig> = {
  curious: {
    label: 'Любопытство',
    auraClass: 'from-indigo-500/25 via-sky-500/15 to-violet-500/20',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
    bodyRotate: -3,
    bodyY: 0,
    glassRotate: -12,
    glassX: 0,
    glassY: -2,
    pupilX: 2,
    pupilY: 0,
    eyeScaleY: 1.05,
    leftBrow: 'M 44 63 Q 51 58 58 62',
    rightBrow: 'M 72 60 Q 79 53 86 58',
    mouthPath: 'M 58 88 Q 65 92 73 87',
  },
  thinking: {
    label: 'Размышляю',
    auraClass: 'from-amber-500/20 via-indigo-500/15 to-slate-500/20',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    bodyRotate: 2,
    bodyY: 1,
    glassRotate: 14,
    glassX: 4,
    glassY: 6,
    pupilX: 3,
    pupilY: -2,
    eyeScaleY: 0.78,
    leftBrow: 'M 44 62 Q 51 61 58 63',
    rightBrow: 'M 72 59 Q 79 56 86 60',
    mouthPath: 'M 58 89 Q 66 87 73 89',
  },
  excited: {
    label: 'Воодушевлён',
    auraClass: 'from-amber-400/30 via-orange-500/20 to-rose-500/20',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300',
    bodyRotate: -2,
    bodyY: -4,
    glassRotate: -20,
    glassX: -3,
    glassY: -6,
    pupilX: 0,
    pupilY: -1,
    eyeScaleY: 1.15,
    leftBrow: 'M 44 59 Q 51 53 58 59',
    rightBrow: 'M 72 59 Q 79 53 86 59',
    mouthPath: 'M 55 85 Q 65 98 75 85 Z',
    mouthFill: '#991b1b',
  },
  confident: {
    label: 'Уверен',
    auraClass: 'from-emerald-500/25 via-teal-500/15 to-indigo-500/20',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    bodyRotate: 0,
    bodyY: -1,
    glassRotate: 6,
    glassX: 2,
    glassY: 1,
    pupilX: 1,
    pupilY: 0,
    eyeScaleY: 0.9,
    leftBrow: 'M 44 62 Q 51 59 58 61',
    rightBrow: 'M 72 58 Q 79 55 86 60',
    mouthPath: 'M 56 86 Q 66 93 76 84',
  },
  surprised: {
    label: 'Удивлён',
    auraClass: 'from-sky-400/25 via-fuchsia-500/15 to-amber-500/20',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
    bodyRotate: 4,
    bodyY: -3,
    glassRotate: 22,
    glassX: 6,
    glassY: -4,
    pupilX: 0,
    pupilY: 0,
    eyeScaleY: 1.25,
    leftBrow: 'M 44 57 Q 51 51 58 57',
    rightBrow: 'M 72 57 Q 79 51 86 57',
    mouthPath: 'M 61 88 A 4.5 5.5 0 1 1 69.9 88 A 4.5 5.5 0 1 1 61 88 Z',
    mouthFill: '#7f1d1d',
  },
  celebrating: {
    label: 'Эврика!',
    auraClass: 'from-emerald-400/35 via-amber-400/25 to-indigo-500/25',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-300',
    bodyRotate: -4,
    bodyY: -5,
    glassRotate: -28,
    glassX: -5,
    glassY: -8,
    pupilX: 0,
    pupilY: -1,
    eyeScaleY: 0.55,
    leftBrow: 'M 44 59 Q 51 54 58 59',
    rightBrow: 'M 72 59 Q 79 54 86 59',
    mouthPath: 'M 54 84 Q 65 99 76 84 Z',
    mouthFill: '#991b1b',
  },
  confused: {
    label: 'Озадачен',
    auraClass: 'from-rose-500/25 via-amber-500/15 to-slate-500/20',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    bodyRotate: -5,
    bodyY: 2,
    glassRotate: 25,
    glassX: 5,
    glassY: 7,
    pupilX: -2,
    pupilY: -1,
    eyeScaleY: 0.95,
    leftBrow: 'M 44 59 Q 51 55 58 62',
    rightBrow: 'M 72 64 Q 79 60 86 58',
    mouthPath: 'M 56 89 Q 60 85 65 89 Q 70 93 74 88',
  },
}

const SIZE_CLASSES = {
  sm: 'h-24 w-24',
  md: 'h-32 w-32 sm:h-36 sm:w-36',
  lg: 'h-40 w-40 sm:h-44 sm:w-44',
}

export function DetectiveAvatar({
  mood,
  message,
  size = 'md',
  layout = 'horizontal',
}: DetectiveAvatarProps) {
  const cfg = MOOD_CONFIGS[mood]

  return (
    <div
      className={`flex items-center gap-4 sm:gap-6 ${
        layout === 'vertical' ? 'flex-col text-center' : 'flex-col sm:flex-row'
      }`}
    >
      {/* Персонаж-детектив */}
      <div className="relative shrink-0">
        <div
          aria-hidden="true"
          className={`absolute inset-1 rounded-full bg-gradient-to-br ${cfg.auraClass} blur-xl transition-all duration-500`}
        />

        <motion.div
          animate={{
            rotate: cfg.bodyRotate,
            y: cfg.bodyY,
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className={`relative flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white/90 p-2 shadow-lg shadow-slate-900/5 backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/90 dark:shadow-black/30 ${SIZE_CLASSES[size]}`}
        >
          <svg
            viewBox="0 0 130 135"
            className="h-full w-full overflow-visible"
            role="img"
            aria-label={`Детектив: ${cfg.label}`}
          >
            {/* Декоративные эффекты эмоций */}
            <AnimatePresence>
              {mood === 'celebrating' && (
                <motion.g
                  key="confetti"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <circle cx="16" cy="24" r="3.5" fill="#f59e0b" />
                  <circle cx="114" cy="20" r="3" fill="#10b981" />
                  <polygon points="22,48 25,42 28,48 22,48" fill="#6366f1" />
                  <circle cx="109" cy="46" r="2.8" fill="#ec4899" />
                </motion.g>
              )}
              {mood === 'excited' && (
                <motion.g
                  key="sparkles"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <path d="M 18 28 L 20 22 L 22 28 L 28 30 L 22 32 L 20 38 L 18 32 L 12 30 Z" fill="#f59e0b" />
                  <path d="M 110 24 L 111.5 20 L 113 24 L 117 25.5 L 113 27 L 111.5 31 L 110 27 L 106 25.5 Z" fill="#fb923c" />
                </motion.g>
              )}
              {mood === 'confused' && (
                <motion.text
                  key="qmark"
                  x="104"
                  y="32"
                  fontSize="20"
                  fontWeight="800"
                  fill="#f43f5e"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  ?
                </motion.text>
              )}
              {mood === 'surprised' && (
                <motion.text
                  key="emark"
                  x="106"
                  y="32"
                  fontSize="20"
                  fontWeight="800"
                  fill="#0ea5e9"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  !
                </motion.text>
              )}
              {mood === 'thinking' && (
                <motion.g
                  key="dots"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <circle cx="102" cy="36" r="2.2" fill="#94a3b8" />
                  <circle cx="109" cy="29" r="3" fill="#94a3b8" />
                  <circle cx="116" cy="20" r="4" fill="#cbd5e1" />
                </motion.g>
              )}
            </AnimatePresence>

            {/* Плащ и воротник */}
            <path
              d="M 24 128 C 24 103 42 96 65 96 C 88 96 106 103 106 128 Z"
              fill="#b48352"
            />
            <path d="M 48 98 L 65 122 L 82 98 Z" fill="#f8fafc" />
            <path d="M 62 103 L 68 103 L 67 122 L 63 122 Z" fill="#4f46e5" />
            {/* Поднятый воротник плаща */}
            <path d="M 38 103 L 48 92 L 56 106 Z" fill="#9a6b3f" />
            <path d="M 92 103 L 82 92 L 74 106 Z" fill="#9a6b3f" />

            {/* Уши */}
            <circle cx="36" cy="72" r="6" fill="#f3c6a5" />
            <circle cx="94" cy="72" r="6" fill="#f3c6a5" />

            {/* Голова */}
            <rect x="38" y="42" width="54" height="56" rx="25" fill="#fbd7bd" />

            {/* Румянец */}
            <ellipse cx="47" cy="79" rx="5" ry="2.8" fill="#f43f5e" opacity="0.22" />
            <ellipse cx="83" cy="79" rx="5" ry="2.8" fill="#f43f5e" opacity="0.22" />

            {/* Глаза */}
            <g>
              <motion.ellipse
                cx="51"
                cy="70"
                rx="4.6"
                ry="5.2"
                fill="#0f172a"
                animate={{ scaleY: cfg.eyeScaleY }}
                style={{ originX: '51px', originY: '70px' }}
                transition={{ duration: 0.25 }}
              />
              <motion.circle
                cx={52 + cfg.pupilX * 0.5}
                cy={68 + cfg.pupilY * 0.5}
                r="1.6"
                fill="#ffffff"
              />
              <motion.ellipse
                cx="79"
                cy="70"
                rx="4.6"
                ry="5.2"
                fill="#0f172a"
                animate={{ scaleY: cfg.eyeScaleY }}
                style={{ originX: '79px', originY: '70px' }}
                transition={{ duration: 0.25 }}
              />
              <motion.circle
                cx={80 + cfg.pupilX * 0.5}
                cy={68 + cfg.pupilY * 0.5}
                r="1.6"
                fill="#ffffff"
              />
            </g>

            {/* Нос */}
            <path
              d="M 65 71 Q 68 77 63 79"
              fill="none"
              stroke="#d49b78"
              strokeWidth="2.3"
              strokeLinecap="round"
            />

            {/* Брови */}
            <motion.path
              d={cfg.leftBrow}
              fill="none"
              stroke="#473426"
              strokeWidth="2.8"
              strokeLinecap="round"
              animate={{ d: cfg.leftBrow }}
              transition={{ duration: 0.25 }}
            />
            <motion.path
              d={cfg.rightBrow}
              fill="none"
              stroke="#473426"
              strokeWidth="2.8"
              strokeLinecap="round"
              animate={{ d: cfg.rightBrow }}
              transition={{ duration: 0.25 }}
            />

            {/* Рот */}
            <motion.path
              d={cfg.mouthPath}
              fill={cfg.mouthFill ?? 'none'}
              stroke="#7c2d12"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ d: cfg.mouthPath }}
              transition={{ duration: 0.25 }}
            />

            {/* Шляпа детектива */}
            <g>
              <path d="M 35 46 C 36 22 48 16 65 16 C 82 16 94 22 95 46 Z" fill="#475569" />
              <path d="M 36 41 L 94 41 L 95 46 L 35 46 Z" fill="#f59e0b" />
              <ellipse cx="65" cy="47" rx="40" ry="7.5" fill="#334155" />
              <path
                d="M 48 25 Q 65 21 82 25"
                fill="none"
                stroke="#64748b"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* Лупа */}
            <motion.g
              animate={{
                rotate: cfg.glassRotate,
                x: cfg.glassX,
                y: cfg.glassY,
              }}
              style={{ originX: '104px', originY: '98px' }}
              transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            >
              <line
                x1="104"
                y1="100"
                x2="118"
                y2="122"
                stroke="#78350f"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <circle
                cx="97"
                cy="88"
                r="13.5"
                fill="#bae6fd"
                fillOpacity="0.45"
                stroke="#475569"
                strokeWidth="3.8"
              />
              <path
                d="M 90 83 A 8 8 0 0 1 99 79"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </motion.g>
          </svg>

          <span
            className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${cfg.badgeClass}`}
          >
            {cfg.label}
          </span>
        </motion.div>
      </div>

      {/* Речевое облачко */}
      {message && (
        <AnimatePresence mode="wait">
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="relative max-w-xl flex-1 rounded-2xl border border-slate-200/90 bg-white/90 px-5 py-4 text-left shadow-sm backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/90"
          >
            <p className="text-sm leading-relaxed font-medium text-slate-700 sm:text-base dark:text-slate-200">
              {message}
            </p>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
