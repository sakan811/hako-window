import type { Object3D } from 'three'
import { LAYOUT } from './layout'
import { useWorld } from './store'

/** Camera zoom past which buildings near the focus open up: camera-side walls and the roof drop away. */
export const CUTAWAY_ZOOM = 55
/** Only buildings whose centre lies within this many metres of the camera focus open up. */
export const CUTAWAY_RANGE = 12
/** "Look inside" (button on touch, I key): buildings open from this zoom instead, so a phone can see interiors without zooming in too far. */
export const PEEK_ZOOM = 24
/** Zoom the camera glides to when you look inside a building. */
export const PEEK_VIEW_ZOOM = 40

/** Look-inside state. `id` is the building being peeked at; it ends when the camera zooms out or leaves it. */
export const peek = { on: false, id: '' }
const cutawayZoom = () => (peek.on ? PEEK_ZOOM : CUTAWAY_ZOOM)

export type InteriorKind = 'hearth' | 'tavern' | 'shop' | 'hall'

export interface ActiveInterior {
  id: string
  kind: InteriorKind
  /** 0..1 smooth blend weight as zoom passes CUTAWAY_ZOOM and focus approaches the interior. */
  weight: number
}

interface InteriorDef {
  id: string
  kind: InteriorKind
  x: number
  z: number
  range: number
}

const maybeTeaPavilion = (LAYOUT as { teaPavilion?: { x: number; z: number } }).teaPavilion

const INTERIORS: readonly InteriorDef[] = [
  { id: 'pub', kind: 'tavern', x: LAYOUT.pub.x, z: LAYOUT.pub.z, range: CUTAWAY_RANGE },
  { id: 'konbini', kind: 'shop', x: LAYOUT.konbini.x, z: LAYOUT.konbini.z, range: CUTAWAY_RANGE },
  { id: 'christmasHouse', kind: 'hearth', x: LAYOUT.christmasHouse.x, z: LAYOUT.christmasHouse.z, range: CUTAWAY_RANGE },
  { id: 'warmingHut', kind: 'hearth', x: LAYOUT.warmingHut.x, z: LAYOUT.warmingHut.z, range: CUTAWAY_RANGE },
  { id: 'flagshipIzakaya', kind: 'tavern', x: LAYOUT.flagshipIzakaya.x, z: LAYOUT.flagshipIzakaya.z, range: CUTAWAY_RANGE },
  ...LAYOUT.izakayas.map((s, i) => ({ id: `izakaya-${i}`, kind: 'tavern' as const, x: s.x, z: s.z, range: CUTAWAY_RANGE })),
  { id: 'cocoaHut', kind: 'hearth', x: LAYOUT.cocoaHut.x, z: LAYOUT.cocoaHut.z, range: CUTAWAY_RANGE },
  { id: 'doubleDecker', kind: 'tavern', x: LAYOUT.doubleDecker.x, z: LAYOUT.doubleDecker.z, range: CUTAWAY_RANGE },
  { id: 'marketHall', kind: 'hall', x: LAYOUT.marketHall.x, z: LAYOUT.marketHall.z, range: CUTAWAY_RANGE + 2 },
  ...(maybeTeaPavilion
    ? [{ id: 'teaPavilion', kind: 'hearth' as const, x: maybeTeaPavilion.x, z: maybeTeaPavilion.z, range: CUTAWAY_RANGE }]
    : []),
]

/** Zoom span above CUTAWAY_ZOOM over which interior lighting and audio ramp to full weight. */
const INTERIOR_ZOOM_RAMP = 20

// Reused return object so per-frame callers allocate nothing.
const activeScratch: ActiveInterior = { id: '', kind: 'hearth', weight: 0 }

/**
 * Returns the dominant active interior at world point (x, z) and camera `zoom`, or `null` when
 * outside or zoomed out. `weight` smoothly ramps 0..1 as zoom passes CUTAWAY_ZOOM and focus nears the room.
 * Note: reuses a scratch object across calls; read its fields immediately.
 */
export function activeInteriorAt(x: number, z: number, zoom: number): ActiveInterior | null {
  const rawZ = (zoom - cutawayZoom()) / INTERIOR_ZOOM_RAMP
  if (rawZ <= 0) return null
  const zoomW = rawZ >= 1 ? 1 : rawZ * rawZ * (3 - 2 * rawZ)

  let best: InteriorDef | null = null
  let bestW = 0
  for (let i = 0; i < INTERIORS.length; i++) {
    const def = INTERIORS[i]!
    const dx = x - def.x
    const dz = z - def.z
    const d2 = dx * dx + dz * dz
    if (d2 >= def.range * def.range) continue
    const d = Math.sqrt(d2)
    const inner = def.range * 0.35
    const rawD = (def.range - d) / (def.range - inner)
    const distW = rawD >= 1 ? 1 : rawD * rawD * (3 - 2 * rawD)
    const w = zoomW * distW
    if (w > bestW) {
      bestW = w
      best = def
    }
  }
  if (!best || bestW <= 0) return null
  activeScratch.id = best.id
  activeScratch.kind = best.kind
  activeScratch.weight = bestW
  return activeScratch
}

/** True when a building centred at (x, z) should show its interior at this camera zoom. */
export function isCutaway(x: number, z: number, zoom: number): boolean {
  if (zoom < cutawayZoom()) return false
  const f = useWorld.getState().focus
  const dx = x - f.x
  const dz = z - f.z
  return dx * dx + dz * dz < CUTAWAY_RANGE * CUTAWAY_RANGE
}

const SHADOW_STATE = 'cutawayShadow'
const SHADOW_CASTERS = 'cutawayCasters'

/**
 * Turns shadow casting of a cut-away part (roof, upper walls) on or off without touching what it looks like.
 * Buildings switch it off the moment they start opening and back on only once they stand fully again, so the
 * squashed roof never shades the interior and then pops off (a one-frame jump from moon shadow to moonlight).
 * Meshes that never cast shadows are left alone. Cheap when the state does not change.
 */
export function setCutawayShadow(root: Object3D | null, on: boolean) {
  if (!root || root.userData[SHADOW_STATE] === on) return
  let casters = root.userData[SHADOW_CASTERS] as Object3D[] | undefined
  if (!casters) {
    casters = []
    root.traverse((o) => {
      if (o.castShadow) casters!.push(o)
    })
    root.userData[SHADOW_CASTERS] = casters
  }
  for (const o of casters) o.castShadow = on
  root.userData[SHADOW_STATE] = on
}

/** The enterable building nearest to (x, z) within `range` metres, or null. */
export function nearestInterior(x: number, z: number, range = 30): { id: string; x: number; z: number } | null {
  let best: InteriorDef | null = null
  let bd = range * range
  for (const def of INTERIORS) {
    const d = (def.x - x) ** 2 + (def.z - z) ** 2
    if (d < bd) {
      bd = d
      best = def
    }
  }
  return best ? { id: best.id, x: best.x, z: best.z } : null
}

/** Look inside the nearest building (or stop looking): glides there at a comfortable zoom and opens it. Returns whether it is open. */
export function togglePeek(): boolean {
  const w = useWorld.getState()
  if (peek.on) {
    peek.on = false
    return false
  }
  const b = nearestInterior(w.focus.x, w.focus.z)
  if (!b) return false
  peek.on = true
  peek.id = b.id
  w.glideTo({ x: b.x, z: b.z, zoom: PEEK_VIEW_ZOOM })
  return true
}

/** Per frame (CameraRig): look-inside ends once the camera zooms well out or wanders off. Returns true while on. */
export function updatePeek(zoom: number): boolean {
  if (!peek.on) return false
  const def = INTERIORS.find((d) => d.id === peek.id)
  const f = useWorld.getState().focus
  const far = !def || (def.x - f.x) ** 2 + (def.z - f.z) ** 2 > (CUTAWAY_RANGE + 8) ** 2
  if (zoom < PEEK_ZOOM - 8 || far) peek.on = false
  return peek.on
}
