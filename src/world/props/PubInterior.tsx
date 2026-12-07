import { useMemo } from 'react'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { Box, Cyl, Dots } from './parts'
import type { V3 } from './parts'
import { LocalColliders } from './Enterable'

// Pub-local frame (see Pub.tsx): footprint 8 x 6 (x +-4, z +-3), door in the +z wall at x = 0.
// Standing walls are -z (back, with the bar shelves) and +x (the fireplace wall).
const PUB_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // bar counter along x -3.2..0.6 at z = -0.7
  ...[-3.1, -2.6, -2.1, -1.6, -1.1, -0.6, -0.1, 0.4].map((lx) => [lx, -0.4, 0.38] as const),
  // fireplace + armchair
  [3.4, -0.9, 0.45],
  [3.4, -0.3, 0.45],
  [2.6, 0.2, 0.4],
  // two round tables and a corner barrel
  [-2.7, 1.9, 0.55],
  [2.5, 1.6, 0.55],
  [-3.3, -2.2, 0.4],
  // three stools around each round table (match Table below)
  ...[[-2.7, 1.9], [2.5, 1.6]].flatMap(([tx = 0, tz = 0]) =>
    [0.7, 2.4, 4.0].map((a) => [tx + Math.cos(a) * 0.9, tz + Math.sin(a) * 0.9, 0.22] as const),
  ),
]

const FAIRY: V3[] = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12
  return [-3.7 + t * 7.4, 2.4 - Math.sin(t * Math.PI) * 0.22, -2.78] as V3
})
const BOTTLE_COLORS = [P.pine, P.redDeep, P.gold, P.teal, P.cocoa, P.plum] as const
const BOTTLES = [0.4, 0.95, 1.5].flatMap((sy, row) =>
  Array.from({ length: 9 }, (_, i) => ({ x: -3.2 + i * 0.5 + (row % 2) * 0.12, y: sy, c: BOTTLE_COLORS[(i * 2 + row) % BOTTLE_COLORS.length] ?? P.pine })),
)
const HEARTH_LIGHT: V3[] = [[3.45, 0.32, -0.6]]

function Table({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.1} h={0.78} pos={[0, 0.45, 0]} color={P.woodDark} seg={8} />
      <Cyl r={0.55} h={0.06} pos={[0, 0.84, 0]} color={P.wood} seg={16} />
      <Cyl r={0.12} h={0.16} pos={[0.1, 0.95, 0.05]} color={P.cream} seg={8} />
      <Cyl r={0.14} h={0.03} pos={[-0.18, 0.89, -0.15]} color={P.cream} seg={8} />
      <Box size={[0.06, 0.1, 0.06]} pos={[-0.18, 0.96, -0.15]} color={P.warmLight} lit={2.4} />
      {[0.7, 2.4, 4.0].map((a) => (
        <group key={a} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
          <Cyl r={0.2} h={0.05} pos={[0, 0.5, 0]} color={P.red} seg={10} />
          <Cyl r={0.05} h={0.44} pos={[0, 0.25, 0]} color={P.woodDark} seg={6} />
        </group>
      ))}
    </group>
  )
}

/** Bar, bottle shelves, hearth, round tables, dartboard and fairy lights for the pub. */
export function PubInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const fairy = useMemo(() => glow(P.warmLight, 2.8), [])
  const fire = useMemo(() => glow(P.flame, 3.2), [])
  const ember = useMemo(() => glow(P.ember, 3), [])
  return (
    <group>
      {/* rug under the middle of the room */}
      <Box size={[3.2, 0.015, 2.2]} pos={[0.2, 0.0675, 1.1]} color={P.redDeep} />
      <Box size={[2.9, 0.015, 1.9]} pos={[0.2, 0.0825, 1.1]} color={P.plum} />

      {/* bar counter with brass rail, taps and a few glasses */}
      <Box size={[3.9, 1.0, 0.62]} pos={[-1.3, 0.55, -0.4]} color={P.woodDark} />
      <Box size={[4.1, 0.08, 0.8]} pos={[-1.3, 1.08, -0.4]} color={P.wood} />
      <Box size={[3.7, 0.05, 0.05]} pos={[-1.3, 0.28, 0.0]} color={P.gold} />
      {[-2.5, -2.1, -1.7].map((tx) => (
        <group key={tx} position={[tx, 1.12, -0.45]}>
          <Box size={[0.07, 0.3, 0.07]} pos={[0, 0.15, 0]} color={P.gold} />
          <Box size={[0.07, 0.07, 0.2]} pos={[0, 0.3, 0.1]} color={P.gold} />
        </group>
      ))}
      {[-0.9, -0.5, 0.1].map((gx, i) => (
        <Cyl key={gx} r={0.07} h={0.18} pos={[gx, 1.21, -0.25 + (i % 2) * 0.1]} color={i === 1 ? P.cream : P.carrot} seg={8} lit={i === 1 ? undefined : 0.9} />
      ))}

      {/* back wall: shelves of bottles, a mirror, a chalkboard */}
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 0.34, -2.62]} color={P.woodDark} />
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 0.9, -2.62]} color={P.woodDark} />
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 1.45, -2.62]} color={P.woodDark} />
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 2.0, -2.62]} color={P.woodDark} />
      {BOTTLES.map((b, i) => (
        <Cyl key={i} r={0.07} h={0.38} pos={[b.x, b.y + 0.28, -2.64]} color={b.c} seg={6} />
      ))}
      <Box size={[1.3, 0.9, 0.05]} pos={[2.7, 1.45, -2.82]} color={P.woodDark} />
      <Box size={[1.15, 0.75, 0.06]} pos={[2.7, 1.45, -2.8]} color={P.night} />
      {[0.15, -0.05, -0.25].map((cy, i) => (
        <Box key={cy} size={[0.9 - i * 0.2, 0.04, 0.02]} pos={[2.7, 1.55 + cy, -2.76]} color={P.cream} />
      ))}
      <Dots points={FAIRY} material={fairy} radius={0.05} />

      {/* fireplace on the +x wall */}
      <Box size={[0.9, 2.4, 1.7]} pos={[3.55, 1.2, -0.6]} color={P.brick} />
      <Box size={[0.5, 1.0, 1.0]} pos={[3.4, 0.55, -0.6]} color={P.night} />
      <Box size={[0.2, 0.3, 0.6]} pos={[3.2, 0.3, -0.6]} color={P.flame} lit={3} />
      <Box size={[1.1, 0.12, 1.9]} pos={[3.5, 1.62, -0.6]} color={P.woodDark} />
      <Box size={[0.12, 0.25, 0.12]} pos={[3.4, 1.8, -1.1]} color={P.warmLight} lit={2.2} />
      <Box size={[0.12, 0.25, 0.12]} pos={[3.4, 1.8, -0.1]} color={P.red} />
      <mesh position={[3.25, 0.34, -0.6]} material={ember}>
        <sphereGeometry args={[0.13, 8, 6]} />
      </mesh>
      <mesh position={[3.25, 0.5, -0.45]} material={fire}>
        <sphereGeometry args={[0.1, 8, 6]} />
      </mesh>
      <Dots points={HEARTH_LIGHT} material={fire} radius={0.07} />

      {/* armchair by the fire */}
      <group position={[2.6, 0, 0.2]}>
        <Box size={[0.8, 0.4, 0.8]} pos={[0, 0.25, 0]} color={P.redDeep} />
        <Box size={[0.8, 0.7, 0.18]} pos={[0.31, 0.6, 0]} color={P.red} rot={[0, 0, 0]} />
        <Box size={[0.14, 0.3, 0.8]} pos={[0, 0.5, 0.0]} color={P.redDeep} />
      </group>

      {/* round tables with stools */}
      <Table x={-2.7} z={1.9} />
      <Table x={2.5} z={1.6} />

      {/* corner barrel and a crate */}
      <Cyl r={0.38} h={0.9} pos={[-3.3, 0.5, -2.2]} color={P.wood} seg={12} />
      <Cyl r={0.4} h={0.05} pos={[-3.3, 0.7, -2.2]} color={P.iron} seg={12} />
      <Cyl r={0.4} h={0.05} pos={[-3.3, 0.32, -2.2]} color={P.iron} seg={12} />

      {/* pendant lamps */}
      {[-1.5, 1.5].map((px) => (
        <group key={px} position={[px, 0, 1.0]}>
          <Box size={[0.02, 0.5, 0.02]} pos={[0, 2.55, 0]} color={P.iron} />
          <Cyl r={0.2} h={0.18} pos={[0, 2.2, 0]} color={P.warmLight} seg={10} lit={2.4} />
        </group>
      ))}

      {/* dartboard on the fireplace wall, south of the hearth */}
      <group position={[3.8, 1.5, 1.9]} rotation={[0, -Math.PI / 2, 0]}>
        <Cyl r={0.28} h={0.05} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.night} seg={16} />
        <Cyl r={0.17} h={0.06} pos={[0, 0, 0.0]} rot={[Math.PI / 2, 0, 0]} color={P.red} seg={16} />
        <Cyl r={0.06} h={0.07} pos={[0, 0, 0.0]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={12} />
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={PUB_COLLIDERS} />
    </group>
  )
}

