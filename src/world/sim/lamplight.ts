import { LAYOUT } from '../core/layout'

/**
 * Lamplighter hand-off between the sim and the lamp drawing (scenery/Lamps.tsx). Plain data, no React or three.
 * - `lampCue.day` is the day cycle's 0..1 lamp level, written by Lamps each frame (the sim never imports the day clock).
 * - `lampGoal[i]` is 1 once riverside lamp i has been lit; the sim sets it (the lamplighter walking the row, or all at
 *   once as a fallback). Lamps eases its own per-lamp lit factor toward it, so the glow ramps up lamp by lamp.
 */
export const lampCue = { day: 1 }
export const lampGoal = new Uint8Array(LAYOUT.riversideLamps.length).fill(1)
