import { LAYOUT } from '../core/layout'
import { spreadOrder } from '../core/quality'
import { rng } from './util'

const FB = LAYOUT.farBank

/** Where the far bank's rocks and pines stand (seeded, so the same every time); mirrors the first lines of FarBankRocks (same seed, same loop), shared with the promenade colliders. */
export function farBankSpots(): { rocks: Array<{ x: number; z: number; k: number }>; pines: Array<{ x: number; z: number; k: number }> } {
  const r = rng(7311)
  const spots: Array<{ x: number; z: number; k: number }> = []
  for (let i = 0; i < (FB.rocks + FB.pines) * 40 && spots.length < FB.rocks + FB.pines; i++) {
    const x = FB.minX + r() * (FB.maxX - FB.minX)
    const z = FB.minZ + r() * (FB.maxZ - FB.minZ)
    if (FB.keepOut.some((k) => Math.abs(x - k.x) < k.hx && Math.abs(z - k.z) < k.hz)) continue
    if (spots.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8)) continue
    spots.push({ x, z, k: r() })
  }
  const ordered = spreadOrder(spots)
  return { rocks: ordered.slice(0, FB.rocks), pines: ordered.slice(FB.rocks) }
}
