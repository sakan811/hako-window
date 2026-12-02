import { motion } from './motion'

/**
 * Shared wind gust, 0..1. Calm most of the time with a slow swell every half minute or so.
 * Pure function of time so snow, audio and anything else stay in step without store re-renders.
 */
export function gust(t: number): number {
  const n = 0.5 + 0.5 * (Math.sin(t * 0.13) * 0.6 + Math.sin(t * 0.047 + 1.7) * 0.4)
  const k = Math.max(0, Math.min(1, (n - 0.55) / 0.35))
  const s = k * k * (3 - 2 * k)
  return s * (0.6 + 0.4 * Math.sin(t * 0.31)) * (motion.reduced ? 0.25 : 1)
}
