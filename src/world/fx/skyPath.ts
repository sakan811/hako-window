import type * as THREE from 'three'
import type { SectionId } from '../core/sections'

/** Flight height (m): over the roofs, under the glass (LAYOUT.diorama top, y 30). Towers are taller, so each loop goes round them. */
const HEIGHT = 15
/**
 * The loop flown over each layer ('' = the overview): centre and radii (m), at least 4 m clear of everything above y 12
 * (measured by raycast). Check it again after adding a tower. The hallway is too narrow for a loop (`rx` 0): a straight
 * pass down its length.
 */
const LOOPS: Readonly<Record<SectionId | '', { x: number; z: number; rx: number; rz: number }>> = {
  '': { x: 0, z: 19, rx: 40, rz: 88 },
  london: { x: -30, z: 20.5, rx: 18, rz: 18 },
  hall: { x: 0, z: 13.5, rx: 0, rz: 21 },
  tokyo: { x: 30, z: 14.5, rx: 18, rz: 20 },
  strasbourg: { x: -14.5, z: -60.5, rx: 16, rz: 14 },
  nuremberg: { x: 18.5, z: -60.5, rx: 20, rz: 12 },
  river: { x: 8, z: -25.2, rx: 14, rz: 12 },
  prague: { x: -18.5, z: 74, rx: 20, rz: 12 },
  vienna: { x: 16.5, z: 72, rx: 18, rz: 14 },
  grove: { x: 0, z: 108.2, rx: 22, rz: 11 },
}

/** What flies is tiny on the overview, so it is drawn larger there. */
export const HUB_SCALE = 2.6

/**
 * A point on the free loop over the layer on screen: `u` 0..1 of a flight that goes round `turns` times (down the hallway: once).
 */
export function skyPath(u: number, turns: number, section: SectionId | '', out: THREE.Vector3): THREE.Vector3 {
  const { x: cx, z: cz, rx, rz } = LOOPS[section]
  const y = HEIGHT + Math.sin(u * 19) * 0.45
  if (rx === 0) return out.set(cx, y, cz + rz * (1 - 2 * u))
  const a = Math.PI * 0.9 + u * turns * Math.PI * 2
  return out.set(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz)
}
