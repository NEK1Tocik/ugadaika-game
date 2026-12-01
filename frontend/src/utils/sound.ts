const SOUND_STORAGE_KEY = 'ugadaika-sound'

let audioCtx: AudioContext | null = null
let cachedSoundEnabled: boolean | null = null

function readInitialSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true
  const stored = window.localStorage.getItem(SOUND_STORAGE_KEY)
  if (stored === 'false') return false
  return true
}

export function getSoundEnabled(): boolean {
  if (cachedSoundEnabled === null) {
    cachedSoundEnabled = readInitialSoundEnabled()
  }
  return cachedSoundEnabled
}

export function setSoundEnabled(enabled: boolean): void {
  cachedSoundEnabled = enabled
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false')
  }
}

function getAudioContext(): AudioContext | null {
  if (!getSoundEnabled() || typeof window === 'undefined') {
    return null
  }
  try {
    if (!audioCtx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtor) return null
      audioCtx = new AudioCtor()
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume()
    }
    return audioCtx
  } catch {
    return null
  }
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType
    freqStart: number
    freqEnd?: number
    startOffset?: number
    duration: number
    gainPeak: number
  },
): void {
  const now = ctx.currentTime + (options.startOffset ?? 0)
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = options.type
  osc.frequency.setValueAtTime(options.freqStart, now)
  if (options.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.freqEnd),
      now + options.duration,
    )
  }

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(options.gainPeak, now + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + options.duration + 0.01)
}

export function playClick(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  scheduleTone(ctx, {
    type: 'triangle',
    freqStart: 540,
    freqEnd: 290,
    duration: 0.045,
    gainPeak: 0.09,
  })
}

export function playCardFlip(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  scheduleTone(ctx, {
    type: 'sine',
    freqStart: 280,
    freqEnd: 620,
    duration: 0.085,
    gainPeak: 0.07,
  })
}

export function playSuccess(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  const notes = [523.25, 659.25, 783.99] // C5, E5, G5
  notes.forEach((freq, idx) => {
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: freq,
      startOffset: idx * 0.075,
      duration: 0.16,
      gainPeak: 0.1,
    })
  })
}

export function playError(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  scheduleTone(ctx, {
    type: 'sawtooth',
    freqStart: 210,
    freqEnd: 135,
    duration: 0.18,
    gainPeak: 0.06,
  })
}

export function playFanfare(): void {
  const ctx = getAudioContext()
  if (!ctx) return
  const melody = [
    { freq: 523.25, offset: 0, dur: 0.14 }, // C5
    { freq: 659.25, offset: 0.09, dur: 0.14 }, // E5
    { freq: 783.99, offset: 0.18, dur: 0.14 }, // G5
    { freq: 1046.5, offset: 0.28, dur: 0.36 }, // C6
  ]
  melody.forEach((n) => {
    scheduleTone(ctx, {
      type: 'triangle',
      freqStart: n.freq,
      startOffset: n.offset,
      duration: n.dur,
      gainPeak: 0.11,
    })
  })
}
