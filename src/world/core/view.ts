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
