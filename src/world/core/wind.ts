import { motion } from './motion'
import { phaseCycle } from './phase'

const PHASE_WEATHER = [
  { snowRate: 0.65, windScale: 0.75 }, // Phase 0 (early dusk): light flurries, gentle breeze
  { snowRate: 1.35, windScale: 1.45 }, // Phase 1 (mid-evening): soft gusty snow swell
  { snowRate: 0.3, windScale: 0.45 }, // Phase 2 (late evening): clearing to crisp starlight for fireworks
] as const

export interface WeatherState {
  /** Relative snowfall intensity (~0.3..1.35, softened under reduced motion). */
  snowRate: number
  /** Phase-driven wind strength multiplier (~0.45..1.45, softened under reduced motion). */
  windScale: number
  /** True during the mid-evening snow swell (false under reduced motion). */
  isHeavySnow: boolean
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return k * k * (3 - 2 * k)
}

/**
 * Smooth evening weather curve across the three market phases, easing gently in the last 20% of each phase.
 * Pure function of time so snow, sway, smoke and audio stay in step without store re-renders.
 */
export function weatherAt(t: number): WeatherState {
  const { phase, next, frac } = phaseCycle(t)
  const cur = PHASE_WEATHER[phase] ?? PHASE_WEATHER[0]
  const nxt = PHASE_WEATHER[next] ?? PHASE_WEATHER[0]
  const blend = smoothstep(0.8, 1.0, frac)
  const rawSnow = cur.snowRate + (nxt.snowRate - cur.snowRate) * blend
  const rawWind = cur.windScale + (nxt.windScale - cur.windScale) * blend
  const snowRate = motion.reduced ? Math.min(rawSnow, 0.55) : rawSnow
  const windScale = motion.reduced ? rawWind * 0.3 : rawWind
  return {
    snowRate,
    windScale,
    isHeavySnow: !motion.reduced && rawSnow > 1.05,
  }
}

/**
 * Shared wind gust, 0..1. Ebbs and flows with the evening weather phase, with stronger, more frequent swells
 * during mid-evening (Phase 1) and calmer air by late evening (Phase 2).
 */
export function gust(t: number): number {
  const { windScale } = weatherAt(t)
  const n = 0.5 + 0.5 * (Math.sin(t * 0.13) * 0.6 + Math.sin(t * 0.047 + 1.7) * 0.4)
  const threshold = Math.max(0.38, 0.55 - Math.max(0, windScale - 0.85) * 0.25)
  const s = smoothstep(threshold, threshold + 0.35, n)
  const base = Math.max(0, (windScale - 0.85) * 0.2)
  return Math.max(0, Math.min(1, base + s * (0.6 + 0.4 * Math.sin(t * 0.31)) * windScale))
}
