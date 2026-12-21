import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { WORLD } from '../core/store'
import { LAYOUT } from '../core/layout'
import { instanced, xf } from './util'

const POST_H = 0.62
const POST_STEP = 2
const RAIL_LOW = 0.26
const RAIL_HIGH = 0.5

/** The fence stands this far outside WORLD, so a walker (collision radius 0.4) stops in front of it, not on it. */
const INSET = 0.5

/** Each side of the walkable area that gets a fence. The river is closed off by the embankment and `NO_GO`, not by a fence. */
const [WATER_N, WATER_S] = LAYOUT.north.waterZ
const SIDES: Array<{ ax: number; az: number; bx: number; bz: number; /** extra openings, as x along the side (besides the gates) */ openings?: readonly number[] }> = [
  // west and east run from the north edge past the far bank, then (after the river, which has no fence) on from the embankment
  { ax: WORLD.minX - INSET, az: WORLD.minZ - INSET, bx: WORLD.minX - INSET, bz: WATER_N }, // west, north of the river
  { ax: WORLD.minX - INSET, az: WATER_S, bx: WORLD.minX - INSET, bz: WORLD.maxZ + INSET }, // west, south of the river
  { ax: WORLD.maxX + INSET, az: WORLD.minZ - INSET, bx: WORLD.maxX + INSET, bz: WATER_N }, // east, north of the river
  { ax: WORLD.maxX + INSET, az: WATER_S, bx: WORLD.maxX + INSET, bz: WORLD.maxZ + INSET }, // east, south of the river
  // the old south fence (the original edge of the walkable area) stays, with openings at the two south gates and beside the hall
  { ax: WORLD.minX - INSET, az: LAYOUT.south.oldFenceZ, bx: WORLD.maxX + INSET, bz: LAYOUT.south.oldFenceZ, openings: LAYOUT.south.fenceGaps.map((x) => x - (WORLD.minX - INSET)) },
  { ax: WORLD.minX - INSET, az: WORLD.maxZ + INSET, bx: WORLD.maxX + INSET, bz: WORLD.maxZ + INSET }, // south, closing the South sections
  { ax: WORLD.minX - INSET, az: WORLD.minZ - INSET, bx: WORLD.maxX + INSET, bz: WORLD.minZ - INSET }, // north
]

/** Half-width of the fence opening at each entrance gate (LAYOUT.gates). */
const GATE_GAP = 1.5

/** Gate centres along a side (distance from its start a), for gates standing at that side. */
function gapsFor(s: (typeof SIDES)[number]): number[] {
  const vertical = s.ax === s.bx
  return LAYOUT.gates
    .filter((g) => (vertical ? Math.abs(g.x - s.ax) < 1.5 : Math.abs(g.z - s.az) < 1.5))
    .map((g) => (vertical ? g.z - s.az : g.x - s.ax))
    .concat(s.openings ?? [])
    .filter((d) => d >= 0 && d <= Math.hypot(s.bx - s.ax, s.bz - s.az))
}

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
        const d = i * (len / count)
        if (gapsFor(s).some((c) => Math.abs(d - c) < GATE_GAP)) continue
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
      SIDES.flatMap((s) => {
        const dx = s.bx - s.ax
        const dz = s.bz - s.az
        const len = Math.hypot(dx, dz)
        const yaw = Math.atan2(-dz, dx)
        const gaps = gapsFor(s).sort((a, b) => a - b)
        const cuts: Array<[number, number]> = []
        let from = 0
        for (const c of gaps) {
          cuts.push([from, c - GATE_GAP])
          from = c + GATE_GAP
        }
        cuts.push([from, len])
        return cuts.map(([a, b]) => {
          const m = (a + b) / 2 / len
          return {
            x: s.ax + dx * m,
            z: s.az + dz * m,
            yaw,
            barGeo: new THREE.BoxGeometry(b - a, 0.07, 0.07),
            snowGeo: new THREE.BoxGeometry(b - a, 0.04, 0.12),
          }
        })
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
