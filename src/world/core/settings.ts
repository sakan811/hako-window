import { create } from 'zustand'
import { clamp01 } from './math'

/** Render scale: 'auto' lets App's PerformanceMonitor pick, a number fixes device pixels per CSS pixel. */
export type Resolution = 'auto' | number

export type ParticleDensity = 'low' | 'medium' | 'high'
export type CaptionSize = 'normal' | 'large'
/** 'auto' follows the calendar (core/christmas.ts). 'off' lasts for the visit only, so the mode comes back next Christmas. */
export type ChristmasMode = 'auto' | 'on' | 'off'

export const RESOLUTION_STEPS: readonly number[] = [1, 1.5, 2, 2.5, 3]

/** Highest scale 'auto' may reach: respects the screen's own pixel ratio, capped at 2 to keep VRAM and GPU load low. */
export const AUTO_MAX_DPR = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

const KEY = 'hako-window.settings.v1'

interface Persisted {
  volume: number
  resolution: Resolution
  ambienceVolume: number
  musicVolume: number
  cameraInertia: boolean
  particleDensity: ParticleDensity
  captionSize: CaptionSize
  highContrastCaptions: boolean
  calmMotion: boolean
  idleTour: boolean
  /** Sights start by themselves now and then (core/sights.ts). */
  surprises: boolean
  christmasMode: ChristmasMode
}

const DEFAULTS: Persisted = {
  volume: 0.8,
  resolution: 'auto',
  ambienceVolume: 1,
  musicVolume: 1,
  cameraInertia: true,
  particleDensity: 'high',
  captionSize: 'normal',
  highContrastCaptions: false,
  calmMotion: false,
  idleTour: false,
  surprises: true,
  christmasMode: 'auto',
}

const validUnit = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : fallback

const clampUnit = (v: number): number => clamp01(Number.isFinite(v) ? v : 0)

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const p = JSON.parse(raw) as Partial<Persisted>
    return {
      volume: validUnit(p.volume, DEFAULTS.volume),
      resolution:
        p.resolution === 'auto' || (typeof p.resolution === 'number' && RESOLUTION_STEPS.includes(p.resolution))
          ? p.resolution
          : DEFAULTS.resolution,
      ambienceVolume: validUnit(p.ambienceVolume, DEFAULTS.ambienceVolume),
      musicVolume: validUnit(p.musicVolume, DEFAULTS.musicVolume),
      cameraInertia: typeof p.cameraInertia === 'boolean' ? p.cameraInertia : DEFAULTS.cameraInertia,
      particleDensity:
        p.particleDensity === 'low' || p.particleDensity === 'medium' || p.particleDensity === 'high'
          ? p.particleDensity
          : DEFAULTS.particleDensity,
      captionSize: p.captionSize === 'normal' || p.captionSize === 'large' ? p.captionSize : DEFAULTS.captionSize,
      highContrastCaptions:
        typeof p.highContrastCaptions === 'boolean' ? p.highContrastCaptions : DEFAULTS.highContrastCaptions,
      calmMotion: typeof p.calmMotion === 'boolean' ? p.calmMotion : DEFAULTS.calmMotion,
      idleTour: typeof p.idleTour === 'boolean' ? p.idleTour : DEFAULTS.idleTour,
      surprises: typeof p.surprises === 'boolean' ? p.surprises : DEFAULTS.surprises,
      christmasMode: p.christmasMode === 'on' ? 'on' : DEFAULTS.christmasMode,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export interface SettingsState extends Persisted {
  setVolume: (v: number) => void
  setResolution: (r: Resolution) => void
  setAmbienceVolume: (v: number) => void
  setMusicVolume: (v: number) => void
  setCameraInertia: (v: boolean) => void
  setParticleDensity: (d: ParticleDensity) => void
  setCaptionSize: (s: CaptionSize) => void
  setHighContrastCaptions: (v: boolean) => void
  setCalmMotion: (v: boolean) => void
  setIdleTour: (v: boolean) => void
  setSurprises: (v: boolean) => void
  setChristmasMode: (m: ChristmasMode) => void
}

/** Visitor settings, kept in localStorage. Read in components with a selector; elsewhere with getState(). */
export const useSettings = create<SettingsState>((set, get) => {
  const save = () => {
    try {
      const {
        volume,
        resolution,
        ambienceVolume,
        musicVolume,
        cameraInertia,
        particleDensity,
        captionSize,
        highContrastCaptions,
        calmMotion,
        idleTour,
        surprises,
        christmasMode,
      } = get()
      localStorage.setItem(
        KEY,
        JSON.stringify({
          volume,
          resolution,
          ambienceVolume,
          musicVolume,
          cameraInertia,
          particleDensity,
          captionSize,
          highContrastCaptions,
          calmMotion,
          idleTour,
          surprises,
          christmasMode,
        }),
      )
    } catch {
      /* private mode or storage full: settings just last for this visit */
    }
  }
  return {
    ...load(),
    setVolume: (v) => {
      set({ volume: clampUnit(v) })
      save()
    },
    setResolution: (r) => {
      set({ resolution: r })
      save()
    },
    setAmbienceVolume: (v) => {
      set({ ambienceVolume: clampUnit(v) })
      save()
    },
    setMusicVolume: (v) => {
      set({ musicVolume: clampUnit(v) })
      save()
    },
    setCameraInertia: (v) => {
      set({ cameraInertia: v })
      save()
    },
    setParticleDensity: (d) => {
      set({ particleDensity: d })
      save()
    },
    setCaptionSize: (s) => {
      set({ captionSize: s })
      save()
    },
    setHighContrastCaptions: (v) => {
      set({ highContrastCaptions: v })
      save()
    },
    setCalmMotion: (v) => {
      set({ calmMotion: v })
      save()
    },
    setIdleTour: (v) => {
      set({ idleTour: v })
      save()
    },
    setSurprises: (v) => {
      set({ surprises: v })
      save()
    },
    setChristmasMode: (m) => {
      set({ christmasMode: m })
      save()
    },
  }
})
