import { LAYOUT } from './layout'
import { smoothstep } from './math'

const F = LAYOUT.north.footbridge

/**
 * Height of the footbridge deck (and its two ramps) under (x, z); 0 off the bridge. Walkers on the hallway axis cross the river
 * on it, so `characters/Npcs.tsx` lifts them by this much (the nav grid itself is flat, 2D).
 */
export function footbridgeY(x: number, z: number): number {
  const [aS, bS] = F.rampS
  const [aN, bN] = F.rampN
  let t = 0
  if (z <= aS && z >= aN) t = z >= bS ? (aS - z) / (aS - bS) : 1
  else if (z < aN && z > bN) t = (z - bN) / (aN - bN)
  if (t <= 0) return 0
  const side = 1 - smoothstep(F.halfWidth, F.halfWidth + 0.8, Math.abs(x))
  return F.deckY * t * side
}
