import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { WORLD } from '../core/store'
import { instanced, xf } from './util'

const POST_H = 0.62
const POST_STEP = 2
const RAIL_LOW = 0.26
const RAIL_HIGH = 0.5

/** The fence stands this far outside WORLD, so the player (collision radius 0.4) stops in front of it, not on it. */
const INSET = 0.5

/** Each side of the walkable area that gets a fence. The river side (z = minZ) is the embankment. */
const SIDES: Array<{ ax: number; az: number; bx: number; bz: number }> = [
  { ax: WORLD.minX - INSET, az: WORLD.minZ, bx: WORLD.minX - INSET, bz: WORLD.maxZ + INSET }, // west
  { ax: WORLD.maxX + INSET, az: WORLD.minZ, bx: WORLD.maxX + INSET, bz: WORLD.maxZ + INSET }, // east
  { ax: WORLD.minX - INSET, az: WORLD.maxZ + INSET, bx: WORLD.maxX + INSET, bz: WORLD.maxZ + INSET }, // south
]

/** Low wooden post-and-rail fence with snow along the rails, on the open sides of the walkable area. */
export function Boundary() {
  const { posts, caps } = useMemo(() => {
    const postMs: THREE.Matrix4[] = []
    const capMs: THREE.Matrix4[] = []
    for (const s of SIDES) {
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az)
      const count = Math.round(len / POST_STEP)
      for (let i = 0; i <= count; i++) {
        const t = i / count
        const x = s.ax + (s.bx - s.ax) * t
        const z = s.az + (s.bz - s.az) * t
        postMs.push(xf(x, POST_H / 2, z))
        capMs.push(xf(x, POST_H + 0.02, z))
      }
    }
    return {
      posts: instanced(new THREE.BoxGeometry(0.1, POST_H, 0.1), pencil(P.woodDark), postMs),
      caps: instanced(new THREE.BoxGeometry(0.2, 0.05, 0.2), pencil(P.snow, { kind: 'snow' }), capMs),
    }
  }, [])

  const rails = useMemo(
    () =>
      SIDES.map((s) => {
        const dx = s.bx - s.ax
        const dz = s.bz - s.az
        const len = Math.hypot(dx, dz)
        const yaw = Math.atan2(-dz, dx)
        const mid = { x: (s.ax + s.bx) / 2, z: (s.az + s.bz) / 2 }
        return {
          x: mid.x,
          z: mid.z,
          yaw,
          barGeo: new THREE.BoxGeometry(len, 0.07, 0.07),
          snowGeo: new THREE.BoxGeometry(len, 0.04, 0.12),
        }
      }),
    [],
  )

  return (
    <group>
      <primitive object={posts} />
      <primitive object={caps} />
      {rails.map((r, i) => (
        <group key={i} position={[r.x, 0, r.z]} rotation={[0, r.yaw, 0]}>
          <mesh geometry={r.barGeo} material={pencil(P.wood)} position={[0, RAIL_LOW, 0]} castShadow />
          <mesh geometry={r.barGeo} material={pencil(P.wood)} position={[0, RAIL_HIGH, 0]} castShadow />
          <mesh geometry={r.snowGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, RAIL_HIGH + 0.055, 0]} />
        </group>
      ))}
    </group>
  )
}
