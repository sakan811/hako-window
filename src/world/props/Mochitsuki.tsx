import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { Sway } from './Motion'

// Local frame: front on +z (the pounder stands at local z -1.4 behind the mortar, facing the front).
// Pieces run along local x: steamer (-x), mortar (centre), mallet and trestle (+x). A tangerine/beige curtain hangs high behind.
const MORTAR_R = 0.45
const MORTAR_H = 0.55
const STEAMER = { x: -1.3, z: -0.2 }
const TRESTLE = { x: 1.6, z: -0.1, w: 1.4, d: 0.6, h: 0.8 }
const POLES = [
  { x: -2.1, z: -0.9 },
  { x: 2.2, z: -0.9 },
] as const
const POLE_H = 2.6
const CURTAIN_STRIPES = 12
const CURTAIN_W = (POLES[1].x - POLES[0].x) / CURTAIN_STRIPES
const BLOB = new THREE.SphereGeometry(0.26, 12, 8)

const tray = (dx: number, dz: number): V3 => [TRESTLE.x + dx, TRESTLE.h + 0.1, TRESTLE.z + dz]
const MOCHI_CREAM: V3[] = [tray(-0.42, -0.1), tray(-0.28, 0.08), tray(-0.14, -0.1), tray(0.0, 0.08)]
const MOCHI_PINK: V3[] = [tray(0.14, -0.1), tray(0.28, 0.08), tray(-0.42, 0.08)]
const MOCHI_GREEN: V3[] = [tray(0.42, -0.1), tray(0.42, 0.08), tray(0.14, 0.08)]
const STEAM: V3[] = [
  [STEAMER.x, 0.85, STEAMER.z],
  [STEAMER.x + 0.06, 1.05, STEAMER.z + 0.03],
  [STEAMER.x - 0.04, 1.25, STEAMER.z - 0.02],
]

/** Mochitsuki corner: usu mortar with a mochi blob, a leaning kine mallet, a trestle of mochi, a steamer and a kohaku curtain. */
export function Mochitsuki() {
  const { x, z, rotY } = LAYOUT.mochitsuki
  const colliders = [
    [...localToWorld(x, z, rotY, 0, 0), 0.55] as const,
    [...localToWorld(x, z, rotY, STEAMER.x, STEAMER.z), 0.4] as const,
    [...localToWorld(x, z, rotY, TRESTLE.x - 0.35, TRESTLE.z), 0.45] as const,
    [...localToWorld(x, z, rotY, TRESTLE.x + 0.35, TRESTLE.z), 0.45] as const,
    ...POLES.map((p) => [...localToWorld(x, z, rotY, p.x, p.z), 0.15] as const),
  ]
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* usu: dark wooden mortar with an iron hoop and a white mochi blob */}
      <Cyl r={MORTAR_R} h={MORTAR_H} pos={[0, MORTAR_H / 2, 0]} color={P.woodDark} seg={14} />
      <Cyl r={MORTAR_R + 0.01} h={0.05} pos={[0, 0.4, 0]} color={P.iron} seg={14} />
      <mesh geometry={BLOB} material={pencil(P.cream)} position={[0, MORTAR_H, 0]} scale={[1, 0.42, 1]} castShadow />

      {/* kine: mallet stood on its head against the mortar */}
      <group position={[0.52, 0, 0]} rotation={[0, 0, -0.12]}>
        <Cyl r={0.11} h={0.34} pos={[0, 0.12, 0]} rot={[Math.PI / 2, 0, 0]} color={P.woodDark} seg={10} />
        <Cyl r={0.03} h={1.0} pos={[0, 0.72, 0]} color={P.wood} seg={6} />
      </group>

      {/* trestle with a tray of mochi */}
      <Box size={[TRESTLE.w, 0.05, TRESTLE.d]} pos={[TRESTLE.x, TRESTLE.h - 0.025, TRESTLE.z]} color={P.wood} receive />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <Box
            key={`${sx},${sz}`}
            size={[0.05, TRESTLE.h - 0.025, 0.05]}
            pos={[TRESTLE.x + sx * (TRESTLE.w / 2 - 0.08), (TRESTLE.h - 0.025) / 2, TRESTLE.z + sz * (TRESTLE.d / 2 - 0.06)]}
            color={P.woodDark}
          />
        )),
      )}
      <Box size={[1.1, 0.04, 0.42]} pos={[TRESTLE.x, TRESTLE.h + 0.02, TRESTLE.z]} color={P.woodDark} />
      <Dots points={MOCHI_CREAM} material={pencil(P.cream)} radius={0.06} />
      <Dots points={MOCHI_PINK} material={pencil(P.pink)} radius={0.06} />
      <Dots points={MOCHI_GREEN} material={pencil(P.teaGreen)} radius={0.06} />

      {/* steamer stack on an iron brazier */}
      <group position={[STEAMER.x, 0, STEAMER.z]}>
        <Cyl r={0.3} h={0.3} pos={[0, 0.15, 0]} color={P.iron} seg={12} />
        <Box size={[0.3, 0.06, 0.02]} pos={[0, 0.12, 0.3]} color={P.tangerine} lit={2.2} />
        <Cyl r={0.28} h={0.18} pos={[0, 0.39, 0]} color={P.wood} seg={12} />
        <Cyl r={0.28} h={0.18} pos={[0, 0.57, 0]} color={P.wood} seg={12} />
        <Cyl r={0.29} h={0.04} pos={[0, 0.68, 0]} color={P.woodDark} seg={12} />
      </group>
      <Dots points={STEAM} material={pencil(P.snow)} radius={0.08} />

      {/* kohaku curtain hung high between two poles */}
      {POLES.map((p) => (
        <Cyl key={p.x} r={0.04} h={POLE_H} pos={[p.x, POLE_H / 2, p.z]} color={P.woodDark} seg={8} />
      ))}
      <Cyl r={0.012} h={POLES[1].x - POLES[0].x} pos={[(POLES[0].x + POLES[1].x) / 2, 2.48, POLES[0].z]} rot={[0, 0, Math.PI / 2]} color={P.kraft} seg={4} />
      {Array.from({ length: CURTAIN_STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[CURTAIN_W, 0.55, 0.02]}
          pos={[POLES[0].x + CURTAIN_W * (i + 0.5), 2.2, POLES[0].z]}
          color={i % 2 === 0 ? P.tangerine : P.beige}
          kind="paper"
        />
      ))}

      {/* one lantern hanging off the +x pole */}
      <Box size={[0.04, 0.04, 0.4]} pos={[POLES[1].x, 1.95, POLES[1].z + 0.2]} color={P.woodDark} />
      <Sway pivot={[POLES[1].x, 1.93, POLES[1].z + 0.36]} rx={0.06} rz={0.05} gustRx={0.1} phase={4.1}>
        <Cyl r={0.006} h={0.12} pos={[POLES[1].x, 1.87, POLES[1].z + 0.36]} color={P.iron} seg={4} />
        <Cyl r={0.09} h={0.03} pos={[POLES[1].x, 1.8, POLES[1].z + 0.36]} color={P.iron} seg={10} />
        <Cyl r={0.11} h={0.2} pos={[POLES[1].x, 1.685, POLES[1].z + 0.36]} color={P.warmLight} lit={2.2} seg={10} />
        <Cyl r={0.09} h={0.03} pos={[POLES[1].x, 1.57, POLES[1].z + 0.36]} color={P.iron} seg={10} />
      </Sway>

      {colliders.map(([cx, cz, cr], i) => (
        <Collide key={i} x={cx} z={cz} r={cr} />
      ))}
    </group>
  )
}
