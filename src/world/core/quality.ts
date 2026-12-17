import { useSettings, type ParticleDensity } from './settings'

/** Adaptive quality tier set by App's PerformanceMonitor: 0 low, 1 medium, 2 high. Read in frames. */
export const quality = { level: 2 }

/** Share of particles (snow, fireflies) drawn at each tier. */
export const PARTICLE_SHARE = [0.35, 0.65, 1] as const

/** Multiplier applied from the visitor's particleDensity comfort setting. */
export const PARTICLE_DENSITY_SCALE: Record<ParticleDensity, number> = {
  low: 0.4,
  medium: 0.7,
  high: 1.0,
}

/** Combined particle share (0..1) from adaptive quality tier and the visitor's particleDensity setting. */
export function particleShare(): number {
  const tier = PARTICLE_SHARE[quality.level] ?? 1
  const density = PARTICLE_DENSITY_SCALE[useSettings.getState().particleDensity] ?? 1
  return tier * density
}

/** Adaptive-tier share only (no visitor density setting), for fixed decorative counts such as bulbs. Tier 2 is 1. */
export function tierShare(): number {
  return PARTICLE_SHARE[quality.level] ?? 1
}

/**
 * Reorders items so every prefix is spread evenly over the whole set (golden-ratio stride), so drawing only the first
 * N instances at a low tier thins a string of bulbs instead of cutting off its end.
 */
export function spreadOrder<T>(items: readonly T[]): T[] {
  return items
    .map((item, i) => ({ item, k: (i * 0.6180339887) % 1 }))
    .sort((a, b) => a.k - b.k)
    .map((e) => e.item)
}
