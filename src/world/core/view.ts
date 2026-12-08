import type { Object3D } from 'three'
import { useWorld } from './store'

/** Camera zoom past which buildings near the focus open up: camera-side walls and the roof drop away. */
export const CUTAWAY_ZOOM = 55
/** Only buildings whose centre lies within this many metres of the camera focus open up. */
export const CUTAWAY_RANGE = 12

/** True when a building centred at (x, z) should show its interior at this camera zoom. */
export function isCutaway(x: number, z: number, zoom: number): boolean {
  if (zoom < CUTAWAY_ZOOM) return false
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
