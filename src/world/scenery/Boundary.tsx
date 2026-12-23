import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { clipSpan, inBounds, type Bounds } from '../core/sections'
import { WORLD } from '../core/store'
import { LAYOUT } from '../core/layout'
import { Collide } from '../props/parts'
import { instanced, xf } from './util'

const POST_H = 0.62
const POST_STEP = 2
const RAIL_LOW = 0.26
const RAIL_HIGH = 0.5

/** The fence stands this far outside WORLD, so a walker (collision radius 0.4) stops in front of it, not on it. */
const INSET = 0.5

/** Each side of the walkable area that gets a fence. The river is closed off by the embankment and `NO_GO`, not by a fence. */
const [WATER_N, WATER_S] = LAYOUT.north.waterZ
const GV = LAYOUT.grove
/** The fence behind the Prague and Vienna houses. */
const SOUTH_Z = 90.5
const SIDES: Array<{ ax: number; az: number; bx: number; bz: number; /** extra openings, as x along the side (besides the gates) */ openings?: readonly number[] }> = [
  // west and east run from the north edge past the far bank, then (after the river, which has no fence) on from the embankment
  { ax: WORLD.minX - INSET, az: WORLD.minZ - INSET, bx: WORLD.minX - INSET, bz: WATER_N }, // west, north of the river
  { ax: WORLD.minX - INSET, az: WATER_S, bx: WORLD.minX - INSET, bz: SOUTH_Z }, // west, south of the river
  { ax: WORLD.maxX + INSET, az: WORLD.minZ - INSET, bx: WORLD.maxX + INSET, bz: WATER_N }, // east, north of the river
  { ax: WORLD.maxX + INSET, az: WATER_S, bx: WORLD.maxX + INSET, bz: SOUTH_Z }, // east, south of the river
  // the old south fence (the original edge of the walkable area) stays, with openings at the two south gates and beside the hall
  { ax: WORLD.minX - INSET, az: LAYOUT.south.oldFenceZ, bx: WORLD.maxX + INSET, bz: LAYOUT.south.oldFenceZ, openings: LAYOUT.south.fenceGaps.map((x) => x - (WORLD.minX - INSET)) },
  // south, closing Prague and Vienna on either side of the lane into the Christmas Grove
  { ax: WORLD.minX - INSET, az: SOUTH_Z, bx: -GV.lane.halfWidth, bz: SOUTH_Z },
  { ax: GV.lane.halfWidth, az: SOUTH_Z, bx: WORLD.maxX + INSET, bz: SOUTH_Z },
  // the grove's clearing: west, east and south
  { ax: -GV.halfX - 0.1, az: SOUTH_Z + 0.6, bx: -GV.halfX - 0.1, bz: WORLD.maxZ + INSET },
  { ax: GV.halfX + 0.1, az: SOUTH_Z + 0.6, bx: GV.halfX + 0.1, bz: WORLD.maxZ + INSET },
  { ax: -GV.halfX - 0.1, az: WORLD.maxZ + INSET, bx: GV.halfX + 0.1, bz: WORLD.maxZ + INSET },
  { ax: WORLD.minX - INSET, az: WORLD.minZ - INSET, bx: WORLD.maxX + INSET, bz: WORLD.minZ - INSET }, // north
]

/** The old south fence no longer edges WORLD, so it needs colliders of its own: circles too close together to slip between. */
const FENCE_R = 0.3
const FENCE_STEP = 0.8
const OLD_FENCE = SIDES.find((s) => s.openings)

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
export function Boundary({ bounds }: { bounds?: Bounds }) {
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
        if (gapsFor(s).some((c) => Math.abs(d - c) < GATE_GAP) || !inBounds(bounds, x, z)) continue
        postMs.push(xf(x, POST_H / 2, z))
        capMs.push(xf(x, POST_H + 0.02, z))
      }
    }
    return {
      posts: instanced(new THREE.BoxGeometry(0.1, POST_H, 0.1), pencil(P.woodDark), postMs),
      caps: instanced(new THREE.BoxGeometry(0.2, 0.05, 0.2), pencil(P.snow, { kind: 'snow' }), capMs),
    }
  }, [bounds])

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
        // the stretch of this side (metres from its start) that lies on the section's slab; sides are axis-aligned
        const along = (lo: number, hi: number, at: number, d: number): [number, number] => (d > 0 ? [lo - at, hi - at] : [at - hi, at - lo])
        const [lo, hi] = !bounds
          ? [0, len]
          : dx !== 0
            ? inBounds(bounds, bounds.minX, s.az) ? along(bounds.minX, bounds.maxX, s.ax, dx) : [0, 0]
            : inBounds(bounds, s.ax, bounds.minZ) ? along(bounds.minZ, bounds.maxZ, s.az, dz) : [0, 0]
        return cuts.flatMap(([from, to]) => {
          const part = clipSpan(from, to, lo, hi)
          if (!part) return []
          const [a, b] = part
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
    [bounds],
  )

  const fence = useMemo(() => {
    const out: number[] = []
    if (!OLD_FENCE || !inBounds(bounds, bounds?.minX ?? 0, OLD_FENCE.az)) return out
    const gaps = gapsFor(OLD_FENCE)
    for (let x = WORLD.minX; x <= WORLD.maxX + 0.01; x += FENCE_STEP) {
      // one step past each end of the slab, so the chain has no gap at the cut
      if (inBounds(bounds, x, OLD_FENCE.az, FENCE_STEP) && !gaps.some((c) => Math.abs(x - OLD_FENCE.ax - c) < GATE_GAP + 0.1)) out.push(x)
    }
    return out
  }, [bounds])

  return (
    <group>
      {fence.map((x) => (
        <Collide key={x} x={x} z={LAYOUT.south.oldFenceZ} r={FENCE_R} />
      ))}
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
