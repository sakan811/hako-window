import type { Object3D } from 'three'
import { interiorDef, type InteriorKind } from './interiors'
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

/**
 * The room the camera is in, for interior light and audio: the building you have gone into (weight eases 0..1 with the
 * veil), `null` when you are outside. Reuses a scratch object: read it at once.
 */
export function activeInteriorAt(_x?: number, _z?: number, _zoom?: number): ActiveInterior | null {
  if (rabbit.id && rabbit.amount > 0) {
    const def = interiorDef(rabbit.id)
    if (def) {
      activeScratch.id = def.id
      activeScratch.kind = def.kind
      activeScratch.weight = rabbit.amount
      return activeScratch
    }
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
