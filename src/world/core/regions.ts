import { ACTIVE_MAP } from './mapConfig'
import type { DioramaRegion } from './mapConfig'

export type Region = DioramaRegion

/** The named area at world (x, z): first matching ACTIVE_MAP.regions entry, else the strip's fallback. */
export function regionAt(x: number, z: number): Region {
  for (const r of ACTIVE_MAP.regions) {
    if (x >= r.minX && x < r.maxX && z >= r.minZ && z < r.maxZ) return r
  }
  for (const s of ACTIVE_MAP.strips) {
    if (x >= s.fallback.minX && x < s.fallback.maxX) return s.fallback
  }
  const first = ACTIVE_MAP.strips[0]
  const last = ACTIVE_MAP.strips[ACTIVE_MAP.strips.length - 1]
  if (first && x < first.fallback.minX) return first.fallback
  if (last) return last.fallback
  return {
    id: ACTIVE_MAP.id,
    name: ACTIVE_MAP.displayName,
    strip: ACTIVE_MAP.displayName,
    ...ACTIVE_MAP.worldBounds,
  }
}
