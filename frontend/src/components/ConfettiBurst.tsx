import { useEffect, useRef } from 'react'

interface ConfettiBurstProps {
  active?: boolean
  durationMs?: number
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  rotationSpeed: number
  shape: 'rect' | 'circle'
}

const PALETTE = ['#FF6B4A', '#10B981', '#F59E0B', '#0EA5E9', '#2563EB']

export function ConfettiBurst({
  active = true,
  durationMs = 2000,
}: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!active || typeof window === 'undefined') return
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const width = window.innerWidth
    const height = window.innerHeight
    const originX = width * 0.5
    const originY = height * 0.34

    const particles: Particle[] = Array.from({ length: 78 }, (_, idx) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9
      const speed = 5 + Math.random() * 9
      return {
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 6 + Math.random() * 6,
        color: PALETTE[idx % PALETTE.length],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.22,
        shape: idx % 3 === 0 ? 'circle' : 'rect',
      }
    })

    const startTime = performance.now()
    let rafId = 0

    const renderFrame = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

      const alpha = progress > 0.68 ? 1 - (progress - 0.68) / 0.32 : 1
      ctx.globalAlpha = Math.max(0, alpha)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.985
        p.vy += 0.28
        p.rotation += p.rotationSpeed

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.fillStyle = p.color

        if (p.shape === 'circle') {
          ctx.beginPath()
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6)
        }
        ctx.restore()
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(renderFrame)
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      }
    }

    rafId = window.requestAnimationFrame(renderFrame)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [active, durationMs])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  )
}
