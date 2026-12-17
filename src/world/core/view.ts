import type { Object3D } from 'three'
import { INTERIORS, interiorDef, type InteriorKind } from './interiors'
import { rabbit } from './rabbit'

export type { InteriorKind }

export interface ActiveInterior {
  id: string
  kind: InteriorKind
  /** 0..1 smooth: how far "inside" the visitor is (interior light and room audio ramp with it). */
  weight: number
}

// Reused return object so per-frame callers allocate nothing.
const activeScratch: ActiveInterior = { id: '', kind: 'hearth', weight: 0 }

/** Camera zoom range over which the open-plan market hall's light and sound fade in (it is no rabbit hole). */
const HALL_ZOOM = 55
const HALL_ZOOM_RAMP = 20
const HALL_RANGE = 14

/**
 * The room the camera is in, for interior light and audio: the building you have gone into (weight eases 0..1 with the
 * veil), or the open market hall as you zoom in on it. `null` when neither. Reuses a scratch object: read it at once.
 */
export function activeInteriorAt(x: number, z: number, zoom: number): ActiveInterior | null {
  if (rabbit.id && rabbit.amount > 0) {
    const def = interiorDef(rabbit.id)
    if (def) {
      activeScratch.id = def.id
      activeScratch.kind = def.kind
      activeScratch.weight = rabbit.amount
      return activeScratch
    }
  }
  const rawZ = (zoom - HALL_ZOOM) / HALL_ZOOM_RAMP
  if (rawZ <= 0 || rabbit.id) return null
  const zoomW = rawZ >= 1 ? 1 : rawZ * rawZ * (3 - 2 * rawZ)
  for (const def of INTERIORS) {
    if (def.enterable) continue
    const d = Math.hypot(x - def.x, z - def.z)
    if (d >= HALL_RANGE) continue
    const t = (HALL_RANGE - d) / (HALL_RANGE - HALL_RANGE * 0.35)
    const distW = t >= 1 ? 1 : t * t * (3 - 2 * t)
    activeScratch.id = def.id
    activeScratch.kind = def.kind
    activeScratch.weight = zoomW * distW
    return activeScratch
  }
  return null
}

/**
 * True when the building centred at (x, z) is the one the visitor has gone into: its camera-side walls and roof drop away.
 * (Not a zoom effect any more: from outside every building stays a closed box.)
 */
export function isCutaway(x: number, z: number, _zoom?: number): boolean {
  if (!rabbit.id) return false
  const def = interiorDef(rabbit.id)
  return !!def && Math.abs(def.x - x) < 0.5 && Math.abs(def.z - z) < 0.5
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
