import { create } from 'zustand'

/** Render scale: 'auto' lets App's PerformanceMonitor pick, a number fixes device pixels per CSS pixel. */
export type Resolution = 'auto' | number

export const RESOLUTION_STEPS: readonly number[] = [1, 1.5, 2, 2.5, 3]

/** Highest scale 'auto' may reach: respects the screen's own pixel ratio, capped at 2 to keep VRAM and GPU load low. */
export const AUTO_MAX_DPR = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)

const KEY = 'hakoniwa.settings.v1'

interface Persisted {
  volume: number
  resolution: Resolution
}

function load(): Persisted {
  const fallback: Persisted = { volume: 0.8, resolution: 'auto' }
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    const p = JSON.parse(raw) as Partial<Persisted>
    const volume = typeof p.volume === 'number' && p.volume >= 0 && p.volume <= 1 ? p.volume : fallback.volume
    const resolution = p.resolution === 'auto' || (typeof p.resolution === 'number' && RESOLUTION_STEPS.includes(p.resolution)) ? p.resolution : fallback.resolution
    return { volume, resolution }
  } catch {
    return fallback
  }
}

interface SettingsState extends Persisted {
  setVolume: (v: number) => void
  setResolution: (r: Resolution) => void
}

/** Visitor settings, kept in localStorage. Read in components with a selector; elsewhere with getState(). */
export const useSettings = create<SettingsState>((set, get) => {
  const save = () => {
    try {
      const { volume, resolution } = get()
      localStorage.setItem(KEY, JSON.stringify({ volume, resolution }))
    } catch {
      /* private mode or storage full: settings just last for this visit */
    }
  }
  return {
    ...load(),
    setVolume: (v) => {
      set({ volume: Math.max(0, Math.min(1, v)) })
      save()
    },
    setResolution: (r) => {
      set({ resolution: r })
      save()
    },
  }
})
