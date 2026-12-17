import type { ReactNode } from 'react'
import { P } from '../core/palette'
import { Box } from './parts'

/**
 * Extra rooms a building has only on the inside. A building passes them as `annex` to `<Enterable>`: they are drawn only while
 * the visitor is in that building (core/rabbit.ts), in the building's local frame beside its outer walls, so they are free to
 * reach past the outside footprint: the outside is a closed box, the inside can be bigger. They are scenery for the camera to
 * explore: no colliders and no activities, because NPCs stay on the main floor (the sim knows only the footprint).
 *
 * Keep them within `ROOM_PAN` (9 m) of the building centre and give them low walls so they read from every orbit.
 */

const WALL_H = 0.9
const WALL_T = 0.22

/** A floor slab with low walls on the sides you name (`open` sides are left to the main room), local frame, floor top at y = 0.06. */
export function AnnexRoom({
  x0,
  x1,
  z0,
  z1,
  floor,
  wall = P.cream,
  trim = P.woodDark,
  open = [],
  children,
}: {
  x0: number
  x1: number
  z0: number
  z1: number
  floor: string
  wall?: string
  trim?: string
  /** sides that need no wall because the main room's own wall is there: 'x1' / 'x0' / 'z1' / 'z0' */
  open?: ('x0' | 'x1' | 'z0' | 'z1')[]
  children?: ReactNode
}) {
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const side = (k: 'x0' | 'x1' | 'z0' | 'z1') => !open.includes(k)
  return (
    <group>
      <Box size={[w, 0.06, d]} pos={[cx, 0.03, cz]} color={floor} receive />
      {side('z0') && <Wall len={w} pos={[cx, 0, z0]} wall={wall} trim={trim} />}
      {side('z1') && <Wall len={w} pos={[cx, 0, z1]} wall={wall} trim={trim} />}
      {side('x0') && <Wall len={d} pos={[x0, 0, cz]} rot={Math.PI / 2} wall={wall} trim={trim} />}
      {side('x1') && <Wall len={d} pos={[x1, 0, cz]} rot={Math.PI / 2} wall={wall} trim={trim} />}
      {children}
    </group>
  )
}

function Wall({ len, pos, rot = 0, wall, trim }: { len: number; pos: [number, number, number]; rot?: number; wall: string; trim: string }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <Box size={[len, WALL_H, WALL_T]} pos={[0, WALL_H / 2, 0]} color={wall} />
      <Box size={[len, 0.07, WALL_T + 0.06]} pos={[0, WALL_H, 0]} color={trim} />
    </group>
  )
}
