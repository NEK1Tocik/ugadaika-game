import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { DetectiveMood } from '../types/game'

interface DetectiveAvatarProps {
  mood: DetectiveMood
  message?: string
  headline?: string
  size?: 'sm' | 'md' | 'lg'
  layout?: 'horizontal' | 'vertical'
}

interface MoodConfig {
  label: string
  frameBgClass: string
  stickerClass: string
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
    frameBgClass: 'bg-[#E0F2FE] dark:bg-[#233247]',
    stickerClass: 'bg-[#0EA5E9] text-white border-[#0369A1]',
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
    frameBgClass: 'bg-[#FEF3C7] dark:bg-[#3A3122]',
    stickerClass: 'bg-[#F59E0B] text-[#1E2430] border-[#B45309]',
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
    frameBgClass: 'bg-[#FFEDD5] dark:bg-[#3D2922]',
    stickerClass: 'bg-[#FF6B4A] text-white border-[#C94326]',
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
    frameBgClass: 'bg-[#D1FAE5] dark:bg-[#1F372E]',
    stickerClass: 'bg-[#10B981] text-white border-[#047857]',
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
    frameBgClass: 'bg-[#E0F2FE] dark:bg-[#213347]',
    stickerClass: 'bg-[#2563EB] text-white border-[#1D4ED8]',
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
    frameBgClass: 'bg-[#D1FAE5] dark:bg-[#1E3A2F]',
    stickerClass: 'bg-[#10B981] text-white border-[#047857]',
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
    frameBgClass: 'bg-[#FFE4E6] dark:bg-[#3B232B]',
    stickerClass: 'bg-[#F43F5E] text-white border-[#BE123C]',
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

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function TypewriterText({ text }: { text: string }) {
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    getPrefersReducedMotion() ? text.length : 0,
  )

  useEffect(() => {
    if (getPrefersReducedMotion()) return
    const timer = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= text.length) {
          window.clearInterval(timer)
          return prev
        }
        return prev + 1
      })
    }, 19)
    return () => window.clearInterval(timer)
  }, [text])

  const isTyping = visibleCount < text.length

  return (
    <p
      onClick={() => setVisibleCount(text.length)}
      title={isTyping ? 'Нажмите, чтобы показать реплику целиком' : undefined}
      className={`text-sm leading-relaxed font-medium text-[#1E2430] sm:text-base dark:text-[#F8F5EE] ${
        isTyping ? 'cursor-pointer' : ''
      }`}
    >
      {text.slice(0, visibleCount)}
      {isTyping && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#FF6B4A] align-middle"
        />
      )}
    </p>
  )
}

export function DetectiveAvatar({
  mood,
  message,
  headline,
  size = 'md',
  layout = 'horizontal',
}: DetectiveAvatarProps) {
  const cfg = MOOD_CONFIGS[mood]
  const isVertical = layout === 'vertical'

  return (
    <div
      className={`flex items-center gap-5 sm:gap-7 ${
        isVertical ? 'flex-col text-center' : 'flex-col sm:flex-row'
      }`}
    >
      {/* Персонаж-детектив в цветном медальоне с бумажной наклейкой */}
      <div className="relative shrink-0 pb-2">
        <motion.div
          animate={{
            rotate: cfg.bodyRotate,
            y: cfg.bodyY,
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className={`relative flex items-center justify-center rounded-3xl border-2 border-[#1E2430] p-2.5 shadow-[0_6px_0_rgba(30,36,48,0.14)] transition-colors duration-300 dark:border-[#3E445B] dark:shadow-[0_6px_0_#0F1117] ${cfg.frameBgClass} ${SIZE_CLASSES[size]}`}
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
                  <polygon points="22,48 25,42 28,48 22,48" fill="#2563eb" />
                  <circle cx="109" cy="46" r="2.8" fill="#f43f5e" />
                </motion.g>
              )}
              {mood === 'excited' && (
                <motion.g
                  key="sparkles"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <path
                    d="M 18 28 L 20 22 L 22 28 L 28 30 L 22 32 L 20 38 L 18 32 L 12 30 Z"
                    fill="#f59e0b"
                  />
                  <path
                    d="M 110 24 L 111.5 20 L 113 24 L 117 25.5 L 113 27 L 111.5 31 L 110 27 L 106 25.5 Z"
                    fill="#fb923c"
                  />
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
            <path d="M 62 103 L 68 103 L 67 122 L 63 122 Z" fill="#2563eb" />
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
        </motion.div>

        {/* Наклонённый бумажный стикер эмоции */}
        <span
          className={`font-heading absolute -bottom-1 left-1/2 -translate-x-1/2 -rotate-2 whitespace-nowrap rounded-lg border-2 px-2.5 py-0.5 text-[11px] font-bold shadow-[0_2px_0_rgba(30,36,48,0.2)] ${cfg.stickerClass}`}
        >
          {cfg.label}
        </span>
      </div>

      {/* Настоящее комиксное облачко речи с треугольным хвостиком */}
      {(message || headline) && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${headline ?? ''}-${message ?? ''}`}
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="relative flex-1 rounded-2xl border-2 border-[#1E2430] bg-white px-5 py-4 text-left shadow-[0_5px_0_rgba(30,36,48,0.12)] dark:border-[#3E445B] dark:bg-[#232634] dark:shadow-[0_5px_0_#0F1117]"
          >
            {/* Треугольный хвостик облачка */}
            {isVertical ? (
              <>
                <span
                  aria-hidden="true"
                  className="absolute -top-[11px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-[#1E2430] bg-white dark:border-[#3E445B] dark:bg-[#232634]"
                />
              </>
            ) : (
              <>
                {/* На мобильных хвостик смотрит вверх, на sm+ влево к детективу */}
                <span
                  aria-hidden="true"
                  className="absolute -top-[10px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-t-2 border-l-2 border-[#1E2430] bg-white sm:top-1/2 sm:-left-[10px] sm:-translate-x-0 sm:-translate-y-1/2 sm:-rotate-45 dark:border-[#3E445B] dark:bg-[#232634]"
                />
              </>
            )}

            {headline && (
              <h1 className="font-heading mb-1.5 text-2xl font-extrabold tracking-tight text-[#1E2430] sm:text-3xl dark:text-[#F8F5EE]">
                {headline}
              </h1>
            )}
            {message && <TypewriterText key={message} text={message} />}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
