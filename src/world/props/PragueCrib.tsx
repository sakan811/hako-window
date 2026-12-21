import { useMemo } from 'react'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { Sway } from './Motion'
import { NativityCrib } from './NativityCrib'

// Prague's nativity: the same little crib as Strasbourg's (props/NativityCrib.tsx), turned to face the square, and beside it
// a small pen with live animals (three sheep, a lamb and a goat) on straw, behind a low wooden fence. Pen-local frame: gate on +z.
const { halfX: HX, halfZ: HZ } = LAYOUT.prague.pen
const GATE = 1.1 // half-width of the gate; a walker (collision radius 0.4) can pass
const FENCE_R = 0.3
const FENCE_STEP = 0.8

type Seg = { a: [number, number]; b: [number, number] }
const SEGMENTS: Seg[] = [
  { a: [-HX, -HZ], b: [HX, -HZ] },
  { a: [-HX, -HZ], b: [-HX, HZ] },
  { a: [HX, -HZ], b: [HX, HZ] },
  { a: [-HX, HZ], b: [-GATE, HZ] },
  { a: [GATE, HZ], b: [HX, HZ] },
]
const FENCE_POINTS: Array<[number, number]> = (() => {
  const seen = new Set<string>()
  const out: Array<[number, number]> = []
  for (const { a, b } of SEGMENTS) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / FENCE_STEP))
    for (let i = 0; i <= n; i++) {
      const p: [number, number] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]
      const k = `${p[0].toFixed(3)},${p[1].toFixed(3)}`
      if (!seen.has(k)) {
        seen.add(k)
        out.push(p)
      }
    }
  }
  return out
})()
const POSTS: Array<[number, number]> = [[-HX, -HZ], [HX, -HZ], [-HX, HZ], [HX, HZ], [-GATE, HZ], [GATE, HZ]]
const RAILS = SEGMENTS.map(({ a, b }) => ({ len: Math.hypot(b[0] - a[0], b[1] - a[1]), cx: (a[0] + b[0]) / 2, cz: (a[1] + b[1]) / 2, rot: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }))
const LEGS: Array<[number, number]> = [[-0.14, -0.22], [0.14, -0.22], [-0.14, 0.22], [0.14, 0.22]]
const WOOL: V3[] = [[-0.12, 0.72, -0.15], [0.12, 0.72, 0.05], [-0.1, 0.74, 0.22], [0.14, 0.7, -0.22]]

/** A sheep facing +z: round wool body, dark head and legs. A lamb (`s` < 1) stands on shorter legs so its belly rests low on the straw. */
function Sheep({ x, z, rotY, s = 1 }: { x: number; z: number; rotY: number; s?: number }) {
  const leg = s < 1 ? 0.18 : 0.3
  const y = leg + 0.2 // body centre
  const wool = useMemo(() => WOOL.map(([a, b, c]) => [a, b - 0.5 + y, c] as V3), [y])
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} scale={s}>
      <Box size={[0.46, 0.4, 0.66]} pos={[0, y, 0]} color={P.cream} />
      <Dots points={wool} material={pencil(P.snow)} radius={0.15} />
      {LEGS.map(([lx, lz]) => (
        <Box key={`${lx},${lz}`} size={[0.07, leg, 0.07]} pos={[lx, leg / 2, lz]} color={P.iron} />
      ))}
      <Sway pivot={[0, y + 0.1, 0.34]} rx={0.1} rz={0.04} gustRx={0.04} speed={0.7} phase={x * 3 + z}>
        <Box size={[0.2, 0.22, 0.26]} pos={[0, y + 0.12, 0.46]} color={P.iron} />
        <Box size={[0.3, 0.1, 0.12]} pos={[0, y + 0.24, 0.42]} color={P.cream} />
      </Sway>
    </group>
  )
}

/** A goat facing +z: slim beige body, pale head with two curved horns and a little beard. */
function Goat({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[0.34, 0.36, 0.7]} pos={[0, 0.5, 0]} color={P.beige} />
      {LEGS.map(([lx, lz]) => (
        <Box key={`${lx},${lz}`} size={[0.06, 0.34, 0.06]} pos={[lx * 0.9, 0.17, lz * 1.2]} color={P.stoneShade} />
      ))}
      <Box size={[0.08, 0.2, 0.08]} pos={[0, 0.66, -0.4]} color={P.beige} rot={[0.6, 0, 0]} />
      <Sway pivot={[0, 0.65, 0.35]} rx={0.12} rz={0.05} gustRx={0.05} speed={0.9} phase={x * 5 + z}>
        <Box size={[0.2, 0.3, 0.2]} pos={[0, 0.78, 0.42]} color={P.beige} rot={[-0.3, 0, 0]} />
        <Box size={[0.17, 0.17, 0.26]} pos={[0, 0.9, 0.55]} color={P.cream} />
        <Box size={[0.05, 0.16, 0.05]} pos={[0.07, 1.06, 0.44]} color={P.stoneShade} rot={[-0.5, 0, -0.3]} />
        <Box size={[0.05, 0.16, 0.05]} pos={[-0.07, 1.06, 0.44]} color={P.stoneShade} rot={[-0.5, 0, 0.3]} />
        <Box size={[0.05, 0.12, 0.05]} pos={[0, 0.76, 0.66]} color={P.cream} />
      </Sway>
    </group>
  )
}

/** The crib and the animal pen beside it (LAYOUT.prague.crib / .pen). */
export function PragueCrib() {
  const { x, z, rotY } = LAYOUT.prague.pen
  const fence = FENCE_POINTS.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  return (
    <group>
      <NativityCrib at={LAYOUT.prague.crib} />
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* straw floor, posts and two rails along every run, a hay bale and a water trough */}
        <Box size={[HX * 2 - 0.1, 0.12, HZ * 2 - 0.1]} pos={[0, 0.06, 0]} color={P.kraft} receive />
        {POSTS.map(([px, pz]) => (
          <Box key={`${px},${pz}`} size={[0.1, 0.8, 0.1]} pos={[px, 0.4, pz]} color={P.woodDark} />
        ))}
        {RAILS.map((r, i) => (
          <group key={i} position={[r.cx, 0, r.cz]} rotation={[0, r.rot, 0]}>
            <Box size={[r.len, 0.07, 0.07]} pos={[0, 0.34, 0]} color={P.wood} />
            <Box size={[r.len, 0.07, 0.07]} pos={[0, 0.66, 0]} color={P.wood} />
            <Box size={[r.len, 0.04, 0.12]} pos={[0, 0.72, 0]} color={P.snow} />
          </group>
        ))}
        <Box size={[0.7, 0.4, 0.45]} pos={[-1.1, 0.32, -0.9]} color={P.kraft} />
        <Box size={[0.66, 0.04, 0.4]} pos={[-1.1, 0.54, -0.9]} color={P.goldLight} />
        <Box size={[0.7, 0.2, 0.28]} pos={[1.0, 0.22, 0.05]} color={P.woodDark} />
        <Box size={[0.6, 0.03, 0.2]} pos={[1.0, 0.31, 0.05]} color={P.waterLight} />
        <Sheep x={-0.9} z={0.1} rotY={0.5} />
        <Sheep x={-0.1} z={-0.75} rotY={-0.4} />
        <Sheep x={0.55} z={-0.1} rotY={2.2} />
        <Sheep x={-0.45} z={0.75} rotY={-1.2} s={0.6} />
        <Goat x={0.8} z={-0.85} rotY={-0.8} />
      </group>
      {fence.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={FENCE_R} />
      ))}
    </group>
  )
}
