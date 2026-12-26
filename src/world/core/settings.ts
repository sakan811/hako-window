import { create } from 'zustand'
import { clamp01 } from './math'
import type { ScrollMode } from './wheelInput'

/** Render scale: 'auto' lets App's PerformanceMonitor pick, a number fixes device pixels per CSS pixel. */
export type Resolution = 'auto' | number

export type ParticleDensity = 'low' | 'medium' | 'high'
export type CaptionSize = 'normal' | 'large'
/** 'auto' follows the calendar (core/season.ts). 'off' lasts for the visit only, so the mode comes back next year. */
export type SeasonMode = 'auto' | 'on' | 'off'

export const RESOLUTION_STEPS: readonly number[] = [1, 1.5, 2, 2.5, 3]

/** Highest scale 'auto' may reach: respects the screen's own pixel ratio, capped to keep VRAM and GPU load low (lower on touch devices). */
export const autoMaxDpr = (phone: boolean): number => Math.min(phone ? 1.5 : 2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

const KEY = 'hako-window.settings.v1'

interface Persisted {
  volume: number
  /** Mirrored by useWorld's `muted`, which is what to read and set. */
  muted: boolean
  resolution: Resolution
  ambienceVolume: number
  musicVolume: number
  cameraInertia: boolean
  /** What a mouse wheel or a two-finger scroll does; 'auto' tells them apart (core/wheelInput.ts). */
  scrollMode: ScrollMode
  particleDensity: ParticleDensity
  captionSize: CaptionSize
  highContrastCaptions: boolean
  calmMotion: boolean
  idleTour: boolean
  /** Sights start by themselves now and then (core/sights.ts). */
  surprises: boolean
  christmasMode: SeasonMode
  newYearMode: SeasonMode
}

const DEFAULTS: Persisted = {
  volume: 0.8,
  muted: false,
  resolution: 'auto',
  ambienceVolume: 1,
  musicVolume: 1,
  cameraInertia: true,
  scrollMode: 'auto',
  particleDensity: 'high',
  captionSize: 'normal',
  highContrastCaptions: false,
  calmMotion: false,
  idleTour: false,
  surprises: true,
  christmasMode: 'auto',
  newYearMode: 'auto',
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
      muted: typeof p.muted === 'boolean' ? p.muted : DEFAULTS.muted,
      resolution:
        p.resolution === 'auto' || (typeof p.resolution === 'number' && RESOLUTION_STEPS.includes(p.resolution))
          ? p.resolution
          : DEFAULTS.resolution,
      ambienceVolume: validUnit(p.ambienceVolume, DEFAULTS.ambienceVolume),
      musicVolume: validUnit(p.musicVolume, DEFAULTS.musicVolume),
      cameraInertia: typeof p.cameraInertia === 'boolean' ? p.cameraInertia : DEFAULTS.cameraInertia,
      scrollMode: p.scrollMode === 'pan' || p.scrollMode === 'zoom' ? p.scrollMode : DEFAULTS.scrollMode,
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
      newYearMode: p.newYearMode === 'on' ? 'on' : DEFAULTS.newYearMode,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export interface SettingsState extends Persisted {
  setVolume: (v: number) => void
  setMuted: (m: boolean) => void
  setResolution: (r: Resolution) => void
  setAmbienceVolume: (v: number) => void
  setMusicVolume: (v: number) => void
  setCameraInertia: (v: boolean) => void
  setScrollMode: (m: ScrollMode) => void
  setParticleDensity: (d: ParticleDensity) => void
  setCaptionSize: (s: CaptionSize) => void
  setHighContrastCaptions: (v: boolean) => void
  setCalmMotion: (v: boolean) => void
  setIdleTour: (v: boolean) => void
  setSurprises: (v: boolean) => void
  setChristmasMode: (m: SeasonMode) => void
  setNewYearMode: (m: SeasonMode) => void
  /** Everything back to how a first visit finds it. */
  reset: () => void
}

/** Visitor settings, kept in localStorage. Read in components with a selector; elsewhere with getState(). */
export const useSettings = create<SettingsState>((set, get) => {
  const save = () => {
    try {
      const now = get()
      const keys = Object.keys(DEFAULTS) as (keyof Persisted)[]
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keys.map((k) => [k, now[k]]))))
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
    setMuted: (m) => {
      set({ muted: m })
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
    setScrollMode: (m) => {
      set({ scrollMode: m })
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
    setNewYearMode: (m) => {
      set({ newYearMode: m })
      save()
    },
    reset: () => {
      set(DEFAULTS)
      save()
    },
  }
})
