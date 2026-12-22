import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

const ICE_H = 0.1 // top of the ice surface
const RAIL_OFF = 0.35 // rails stand this far outside the ice edge
const RAIL_LOW = 0.3
const RAIL_TOP = 0.82
const GAP = 1.4 // half-width of the walkable gap in the north rail
const EAST_GAP = 1.5 // half-width of the gate in the east rail (2 m clear between the end colliders)
const POST_STEP = 2 // metres between posts; each bay carries one garland
const COLLIDE_STEP = 1 // metres between rail colliders (r 0.5, so they touch)
const BULB_STEP = 0.35
const BULB_Y = 0.9
const GARLAND_Y = 0.78
const GARLAND_SAG = 0.1
const GARLAND_SEGS = 6
const SCRATCHES = 14

type Seg = { a: [number, number]; b: [number, number] }
type Pt = [number, number]

// Rail outline in rink-local XZ, split on the north (-Z) side to leave a gap.
function railSegments(hw: number, hd: number): Seg[] {
  return [
    { a: [-hw, -hd], b: [-GAP, -hd] },
    { a: [GAP, -hd], b: [hw, -hd] },
    { a: [hw, -hd], b: [hw, -EAST_GAP] },
    { a: [hw, EAST_GAP], b: [hw, hd] },
    { a: [hw, hd], b: [-hw, hd] },
    { a: [-hw, hd], b: [-hw, -hd] },
  ]
}

const segLen = (s: Seg) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])
const lerpSeg = (s: Seg, t: number): Pt => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]

/** Points along a segment, both ends included, no more than `step` apart. */
function along(s: Seg, step: number): Pt[] {
  const n = Math.max(1, Math.ceil(segLen(s) / step))
  return Array.from({ length: n + 1 }, (_, i) => lerpSeg(s, i / n))
}

function buildRink(hw: number, hd: number) {
  const segs = railSegments(hw, hd)
  const posts = segs.flatMap((s) => along(s, POST_STEP))
  // adjacent segments share their corner points, so drop repeats to register each collider once
  const seen = new Set<string>()
  const colliders = segs.flatMap((s) => along(s, COLLIDE_STEP)).filter(([px, pz]) => {
    const key = `${px.toFixed(3)},${pz.toFixed(3)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const bulbs: V3[] = segs.flatMap((s) => along(s, BULB_STEP)).map(([px, pz]) => [px, BULB_Y, pz])
  // fir garland sagging between each pair of posts
  const garland: V3[] = []
  for (const s of segs) {
    const bays = Math.ceil(segLen(s) / POST_STEP)
    for (let i = 0; i < bays; i++) {
      for (let k = 0; k <= GARLAND_SEGS; k++) {
        const u = k / GARLAND_SEGS
        const [px, pz] = lerpSeg(s, (i + u) / bays)
        garland.push([px, GARLAND_Y - GARLAND_SAG * Math.sin(Math.PI * u), pz])
      }
    }
  }
  return { segs, posts, colliders, bulbs, garland }
}

// Deterministic pseudo-random in [0, 1) so the scratches do not move between renders.
function rand(i: number, k: number) {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
  return v - Math.floor(v)
}

/** Fenced ice rink with a snow igloo beside it. Positions come from LAYOUT. */
export function IceRink() {
  const { x, z, width: w, depth: d } = LAYOUT.iceRink
  const hw = w / 2 + RAIL_OFF
  const hd = d / 2 + RAIL_OFF
  const built = useMemo(() => buildRink(hw, hd), [hw, hd])
  const iceGeo = useMemo(() => new THREE.BoxGeometry(w, ICE_H, d), [w, d])
  const sheenGeo = useMemo(() => new THREE.BoxGeometry(w - 0.6, 0.008, d - 0.6), [w, d])
  const warmBulbs = useMemo(() => built.bulbs.filter((_, i) => i % 2 === 0), [built])
  const coolBulbs = useMemo(() => built.bulbs.filter((_, i) => i % 2 === 1), [built])

  return (
    <>
      <group position={[x, 0, z]}>
        {/* ice: pale blue slab with a thin sheet of frosted ice on top */}
        <mesh geometry={iceGeo} material={pencil(P.coolLight)} position={[0, ICE_H / 2, 0]} receiveShadow />
        <mesh geometry={sheenGeo} material={pencil(P.coolLight, { kind: 'snow' })} position={[0, ICE_H + 0.012, 0]} receiveShadow />
        <Scratches w={w} d={d} />

        {/* wooden rail fence, north side open */}
        {built.segs.map((s, i) => {
          const dx = s.b[0] - s.a[0]
          const dz = s.b[1] - s.a[1]
          const len = segLen(s)
          const mx = (s.a[0] + s.b[0]) / 2
          const mz = (s.a[1] + s.b[1]) / 2
          const rot: V3 = [0, -Math.atan2(dz, dx), 0]
          return [RAIL_LOW, RAIL_TOP].map((y) => (
            <Box key={`${i}-${y}`} size={[len, 0.06, 0.06]} pos={[mx, y, mz]} rot={rot} color={P.wood} />
          ))
        })}
        {built.posts.map(([px, pz], i) => (
          <Cyl key={i} r={0.06} h={0.9} pos={[px, 0.45, pz]} color={P.woodDark} seg={6} />
        ))}

        {/* fir garlands and fairy lights along the top rail */}
        <Dots points={built.garland} material={pencil(P.pine, { kind: 'foliage' })} radius={0.07} />
        <Dots points={warmBulbs} material={glow(P.warmLight, 2.5)} radius={0.04} />
        <Dots points={coolBulbs} material={glow(P.coolLight, 2.5)} radius={0.04} />

        {built.colliders.map(([px, pz], i) => (
          <Collide key={i} x={x + px} z={z + pz} r={0.5} />
        ))}
      </group>

      <Igloo />
    </>
  )
}

/** Thin scratch lines across the ice, one instancedMesh. Flat strips: a box's sides would catch the ink outline and read as sticks. */
function Scratches({ w, d }: { w: number; d: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 0.025).rotateX(-Math.PI / 2), [])
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const s = new THREE.Vector3()
    const p = new THREE.Vector3()
    for (let i = 0; i < SCRATCHES; i++) {
      p.set((rand(i, 2) - 0.5) * (w - 1.2), ICE_H + 0.026, (rand(i, 3) - 0.5) * (d - 1.2))
      q.setFromEuler(e.set(0, rand(i, 4) * Math.PI, 0))
      s.set(0.8 + rand(i, 1) * 1.6, 1, 1)
      m.compose(p, q, s)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [w, d, geo])
  return <instancedMesh ref={ref} args={[geo, pencil(P.softSnow), SCRATCHES]} />
}

const DOME_SEAM_ANGLES = [0.62, 1.02] // polar angles of the brick seams, from the top
const ARCH_Y = 0.9
const ARCH_R = 0.5

/** Snow dome with a brick seam, a dark base ring and an arched doorway. */
function Igloo() {
  const { x, z, r: R } = LAYOUT.igloo
  const dome = useMemo(() => new THREE.SphereGeometry(R, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), [R])
  const seams = useMemo(
    () => DOME_SEAM_ANGLES.map((th) => new THREE.TorusGeometry(R * Math.sin(th), 0.025, 4, 48)),
    [R],
  )
  const archGeo = useMemo(() => new THREE.TorusGeometry(ARCH_R, 0.12, 6, 14, Math.PI), [])
  // front of the dome (+Z), where the walls meet the doorway
  const doorZ = R

  return (
    <group position={[x, 0, z]}>
      <Cyl r={R + 0.08} h={0.16} pos={[0, 0.08, 0]} color={P.iron} seg={24} />
      <mesh geometry={dome} material={pencil(P.coolLight, { kind: 'snow' })} position={[0, 0, 0]} />
      {seams.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          material={pencil(P.snow, { kind: 'snow' })}
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, R * Math.cos(DOME_SEAM_ANGLES[i] ?? 0), 0]}
        />
      ))}

      {/* entrance arch, facing the rink */}
      <Box size={[0.2, ARCH_Y, 0.2]} pos={[-ARCH_R, ARCH_Y / 2, doorZ]} color={P.snow} />
      <Box size={[0.2, ARCH_Y, 0.2]} pos={[ARCH_R, ARCH_Y / 2, doorZ]} color={P.snow} />
      <mesh geometry={archGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, ARCH_Y, doorZ]} castShadow />
      <Box size={[0.8, ARCH_Y, 0.04]} pos={[0, ARCH_Y / 2, doorZ + 0.02]} color={P.iron} />
      <Box size={[0.5, 0.1, 0.04]} pos={[0, 1.12, doorZ + 0.04]} color={P.warmLight} lit={2.2} />

      <Collide x={x} z={z} r={R - 0.1} />
    </group>
  )
}
