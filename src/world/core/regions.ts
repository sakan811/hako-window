import { LAYOUT } from './layout'

export type Region = (typeof LAYOUT.regions)[number]

/** Shown when a point falls outside every rectangle (map edges), by strip. */
const FALLBACK: Record<Region['strip'], Region> = {
  Hallway: { id: 'hallway', name: 'The Hallway', strip: 'Hallway', minX: -5, maxX: 5, minZ: -12, maxZ: 42 },
  London: { id: 'london', name: 'London Winter Market', strip: 'London', minX: -41, maxX: -5, minZ: -12, maxZ: 42 },
  Tokyo: { id: 'tokyo', name: 'Tokyo Winter Market', strip: 'Tokyo', minX: 5, maxX: 41, minZ: -12, maxZ: 42 },
}

/** The named area at world (x, z): first matching LAYOUT.regions entry, else the strip's fallback. */
export function regionAt(x: number, z: number): Region {
  for (const r of LAYOUT.regions) {
    if (x >= r.minX && x < r.maxX && z >= r.minZ && z < r.maxZ) return r
  }
  return x < -5 ? FALLBACK.London : x > 5 ? FALLBACK.Tokyo : FALLBACK.Hallway
}
