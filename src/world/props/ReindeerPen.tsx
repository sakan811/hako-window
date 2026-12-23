import { Sway } from './Motion'
import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

// Pen is 5x5 m, centred on LAYOUT.reindeerPen. Local frame: +z is the gate side.
const HALF = 2.5
const GATE = 1.1 // half-width of the gate: wide enough for a walker (collision radius 0.4) to pass
const RAIL_T = 0.07
const FENCE_R = 0.3 // rail collider radius
const FENCE_STEP = 0.8 // spacing, tight enough that a walker (radius 0.4) cannot slip between two circles

type Seg = { a: [number, number]; b: [number, number] }
const SEGMENTS: Seg[] = [
  { a: [-HALF, -HALF], b: [HALF, -HALF] }, // north
  { a: [-HALF, -HALF], b: [-HALF, HALF] }, // west
  { a: [HALF, -HALF], b: [HALF, HALF] }, // east
  { a: [-HALF, HALF], b: [-GATE, HALF] }, // south, west of gate
  { a: [GATE, HALF], b: [HALF, HALF] }, // south, east of gate
]
/** Collider centres along every rail run, ends included (pen-local XZ). The gate side is left open. */
const FENCE_POINTS: Array<[number, number]> = dedupe(SEGMENTS.flatMap(({ a, b }) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / FENCE_STEP))
  return Array.from({ length: n + 1 }, (_, i): [number, number] => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
}))

/** Neighbouring runs share their corner, so keep each point once. */
function dedupe(pts: Array<[number, number]>): Array<[number, number]> {
  const seen = new Set<string>()
  return pts.filter(([px, pz]) => {
    const k = `${px.toFixed(3)},${pz.toFixed(3)}`
    return seen.has(k) ? false : (seen.add(k), true)
  })
}

const POSTS: Array<[number, number]> = [
  [-HALF, -HALF],
  [HALF, -HALF],
  [-HALF, HALF],
  [HALF, HALF],
  [-GATE, HALF],
  [GATE, HALF],
]

// Each rail run becomes a group centred on its midpoint, rotated so its long axis runs along the wall.
const RAILS = SEGMENTS.map(({ a, b }) => {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  return {
    len: Math.hypot(dx, dz),
    cx: (a[0] + b[0]) / 2,
    cz: (a[1] + b[1]) / 2,
    rot: Math.atan2(-dz, dx),
  }
})

// Reindeer legs, set in under the round body.
const LEGS: Array<[number, number]> = [
  [-0.14, -0.24],
  [0.14, -0.24],
  [-0.14, 0.24],
  [0.14, 0.24],
]
const BODY_GEO = new THREE.CapsuleGeometry(0.24, 0.4, 5, 12).rotateX(Math.PI / 2)
const HEAD_GEO = new THREE.SphereGeometry(0.19, 12, 9)
const MUZZLE_GEO = new THREE.SphereGeometry(0.11, 10, 7)
const TAIL_GEO = new THREE.SphereGeometry(0.08, 8, 6)

// Antlers: a main beam and an outward branch per side (s = -1 left, +1 right).
const ANTLERS: Array<{ size: V3; pos: V3; rot: V3 }> = [-1, 1].flatMap((s) => [
  { size: [0.04, 0.34, 0.04] as V3, pos: [s * 0.12, 1.27, 0.5] as V3, rot: [0, 0, -s * 0.25] as V3 },
  { size: [0.04, 0.18, 0.04] as V3, pos: [s * 0.22, 1.4, 0.5] as V3, rot: [0, 0, -s * 0.7] as V3 },
])

const RED_BAUBLES: V3[] = [
  [0.22, 0.4, 0],
  [0.18, 0.75, -0.08],
  [0.08, 1.1, 0.06],
]
const GOLD_BAUBLES: V3[] = [
  [-0.15, 0.42, 0.15],
  [0.1, 0.8, -0.15],
  [-0.08, 1.12, -0.06],
]

interface ReindeerProps {
  pos: [number, number]
  rotY: number
  coat: string
  nose?: boolean
}

/** A chibi reindeer facing +z: capsule body, round head with a muzzle, four legs, antlers, a white tail. */
export function Reindeer({ pos: [x, z], rotY, coat, nose = false }: ReindeerProps) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh geometry={BODY_GEO} material={pencil(coat)} position={[0, 0.62, 0]} castShadow />
      <mesh geometry={TAIL_GEO} material={pencil(P.snow)} position={[0, 0.7, -0.44]} castShadow />
      {LEGS.map(([lx, lz]) => (
        <Box key={`${lx},${lz}`} size={[0.1, 0.5, 0.1]} pos={[lx, 0.25, lz]} color={P.woodDark} />
      ))}
      <Box size={[0.22, 0.34, 0.22]} pos={[0, 0.86, 0.4]} rot={[-0.45, 0, 0]} color={coat} />
      <Sway pivot={[0, 0.9, 0.4]} rx={0.07} rz={0.03} gustRx={0.05} speed={0.8} phase={x * 3 + z}>
        <mesh geometry={HEAD_GEO} material={pencil(coat)} position={[0, 1.02, 0.5]} castShadow />
        <mesh geometry={MUZZLE_GEO} material={pencil(coat)} position={[0, 0.96, 0.66]} castShadow />
        {ANTLERS.map((a, i) => (
          <Box key={i} size={a.size} pos={a.pos} rot={a.rot} color={P.woodDark} />
        ))}
        {nose && <Box size={[0.1, 0.1, 0.1]} pos={[0, 1.0, 0.77]} color={P.tangerine} lit={2.5} />}
      </Sway>
    </group>
  )
}

/** Small fir with three tiers, lit baubles and a trunk. Local origin is its base. */
function FirTree({ x, z }: { x: number; z: number }) {
  const cones = useMemo(
    () => [new THREE.ConeGeometry(0.4, 0.6, 8), new THREE.ConeGeometry(0.3, 0.5, 8), new THREE.ConeGeometry(0.18, 0.4, 8)],
    [],
  )
  const tiers: Array<{ y: number; mat: string }> = [
    { y: 0.5, mat: P.pine },
    { y: 0.85, mat: P.pineLight },
    { y: 1.15, mat: P.pine },
  ]
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.06} h={0.22} pos={[0, 0.11, 0]} color={P.woodDark} />
      {tiers.map((t, i) => (
        <mesh key={i} geometry={cones[i]} material={pencil(t.mat)} position={[0, t.y, 0]} castShadow />
      ))}
      <Dots points={RED_BAUBLES} material={glow(P.tangerine, 2.5)} radius={0.05} />
      <Dots points={GOLD_BAUBLES} material={glow(P.gold, 2.5)} radius={0.05} />
    </group>
  )
}

/** 5x5 m reindeer pen with rails, straw, hay bale, trough, two reindeer and a decorated fir (LAYOUT.reindeerPen). */
export function ReindeerPen() {
  const { x, z } = LAYOUT.reindeerPen
  return (
    <>
      <group position={[x, 0, z]}>
        {/* straw */}
        <Cyl r={1.9} h={0.03} pos={[0, 0.015, 0]} color={P.goldLight} seg={14} />

        {/* rails and snow on top */}
        {RAILS.map((r, i) => (
          <group key={i} position={[r.cx, 0, r.cz]} rotation={[0, r.rot, 0]}>
            <Box size={[r.len, RAIL_T, RAIL_T]} pos={[0, 0.3, 0]} color={P.wood} />
            <Box size={[r.len, RAIL_T, RAIL_T]} pos={[0, 0.6, 0]} color={P.wood} />
            <Box size={[r.len, 0.1, 0.1]} pos={[0, 0.85, 0]} color={P.wood} />
            <Box size={[r.len * 0.96, 0.03, 0.12]} pos={[0, 0.915, 0]} color={P.snow} />
          </group>
        ))}

        {/* posts, including the gate posts */}
        {POSTS.map(([px, pz]) => (
          <group key={`${px},${pz}`} position={[px, 0, pz]}>
            <Box size={[0.14, 0.95, 0.14]} pos={[0, 0.475, 0]} color={P.woodDark} />
            <Box size={[0.16, 0.03, 0.16]} pos={[0, 0.965, 0]} color={P.snow} />
          </group>
        ))}

        {/* hay bale lying on its side, with twine */}
        <Cyl r={0.32} h={0.7} pos={[1.5, 0.32, -1.6]} rot={[0, 0, Math.PI / 2]} color={P.gold} seg={12} />
        <Cyl r={0.33} h={0.05} pos={[1.3, 0.32, -1.6]} rot={[0, 0, Math.PI / 2]} color={P.cocoa} seg={12} />
        <Cyl r={0.33} h={0.05} pos={[1.7, 0.32, -1.6]} rot={[0, 0, Math.PI / 2]} color={P.cocoa} seg={12} />

        {/* trough: two long sides, two ends, water inside */}
        <Box size={[1.0, 0.3, 0.06]} pos={[-1.5, 0.15, -1.43]} color={P.wood} />
        <Box size={[1.0, 0.3, 0.06]} pos={[-1.5, 0.15, -1.77]} color={P.wood} />
        <Box size={[0.06, 0.3, 0.34]} pos={[-1.97, 0.15, -1.6]} color={P.wood} />
        <Box size={[0.06, 0.3, 0.34]} pos={[-1.03, 0.15, -1.6]} color={P.wood} />
        <Box size={[0.88, 0.02, 0.3]} pos={[-1.5, 0.2, -1.6]} color={P.waterLight} />

        {/* reindeer */}
        <Reindeer pos={[-0.5, 0.2]} rotY={0.25} coat={P.wood} nose />
        <Reindeer pos={[0.9, 0.4]} rotY={-0.35} coat={P.cocoa} />

        {/* fir tree in the east corner */}
        <FirTree x={1.9} z={1.7} />
      </group>

      {/* colliders: a tight chain of circles along every rail run; the gate side stays open */}
      {FENCE_POINTS.map(([px, pz]) => (
        <Collide key={`${px},${pz}`} x={x + px} z={z + pz} r={FENCE_R} />
      ))}
      {/* hay bale and fir tree */}
      <Collide x={x + 1.5} z={z - 1.6} r={0.35} />
      <Collide x={x + 1.9} z={z + 1.7} r={0.4} />
    </>
  )
}
