import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

// Centred on LAYOUT.kotatsu, no rotation. Everything stays low except the parasol over the table.
const MAT_W = 3.2
const MAT_D = 3.0
/** dark mat edging: a slab from the ground, top >= 10 mm above the snow decals (0.032) */
const EDGE_TOP = 0.045
/** straw mat top, raised 11 mm on the edging and still under the 0.06 m ground-step limit */
const MAT_TOP = 0.056
const QUILT_TOP = MAT_TOP + 0.3
const TABLE_TOP = QUILT_TOP + 0.05
const BOWL = { x: 0.3, z: 0.28 }
const MIKAN: V3[] = [
  [BOWL.x - 0.06, TABLE_TOP + 0.09, BOWL.z - 0.04],
  [BOWL.x + 0.06, TABLE_TOP + 0.09, BOWL.z - 0.03],
  [BOWL.x, TABLE_TOP + 0.09, BOWL.z + 0.07],
  [BOWL.x, TABLE_TOP + 0.15, BOWL.z],
]
const CUSHIONS = [
  { x: -1.15, z: 0, color: P.sageMist },
  { x: 1.15, z: 0, color: P.sageMist },
  { x: 0, z: -1.15, color: P.clay },
  { x: 0, z: 1.15, color: P.clay },
] as const
const ANDON = { x: 1.4, z: 1.3 }
// small and high so it does not hide whoever sits at the two back seats from the camera
const POLE_TOP = 2.6
const PARASOL = new THREE.ConeGeometry(0.78, 0.32, 16)

/** Kotatsu terrace: straw mat, quilted low table with a bowl of mikan, four cushions, a paper parasol and an andon lamp. */
export function Kotatsu() {
  const { x, z } = LAYOUT.kotatsu
  return (
    <group position={[x, 0, z]}>
      {/* straw mat on a slightly larger dark edging */}
      <Box size={[MAT_W, EDGE_TOP, MAT_D]} pos={[0, EDGE_TOP / 2, 0]} color={P.woodDark} receive />
      <Box size={[MAT_W - 0.16, MAT_TOP - EDGE_TOP, MAT_D - 0.16]} pos={[0, (MAT_TOP + EDGE_TOP) / 2, 0]} color={P.kraft} receive />

      {/* quilt with a clay band, wooden top */}
      <Box size={[1.6, 0.3, 1.6]} pos={[0, MAT_TOP + 0.15, 0]} color={P.indigo} receive />
      <Box size={[1.62, 0.06, 1.62]} pos={[0, MAT_TOP + 0.22, 0]} color={P.clay} />
      <Box size={[1.2, 0.05, 1.2]} pos={[0, TABLE_TOP - 0.025, 0]} color={P.wood} receive />

      {/* bowl of mikan */}
      <Cyl r={0.17} h={0.07} pos={[BOWL.x, TABLE_TOP + 0.035, BOWL.z]} color={P.cream} seg={12} />
      <Dots points={MIKAN} material={pencil(P.tangerine)} radius={0.055} />

      {/* cushions */}
      {CUSHIONS.map((c) => (
        <Box key={`${c.x},${c.z}`} size={[0.62, 0.045, 0.62]} pos={[c.x, MAT_TOP + 0.0225, c.z]} color={c.color} receive />
      ))}

      {/* paper parasol on a bamboo pole through the table */}
      <Cyl r={0.03} h={POLE_TOP - TABLE_TOP} pos={[0, (POLE_TOP + TABLE_TOP) / 2, 0]} color={P.bamboo} seg={6} />
      <mesh geometry={PARASOL} material={pencil(P.tangerine, { kind: 'paper' })} position={[0, POLE_TOP - 0.08, 0]} castShadow />
      <Cyl r={0.06} h={0.06} pos={[0, POLE_TOP + 0.1, 0]} color={P.cream} seg={8} />

      {/* andon: paper lamp in a wooden frame */}
      <group position={[ANDON.x, MAT_TOP, ANDON.z]}>
        <Box size={[0.32, 0.06, 0.32]} pos={[0, 0.03, 0]} color={P.woodDark} />
        <Box size={[0.26, 0.42, 0.26]} pos={[0, 0.27, 0]} color={P.beige} lit={1.8} />
        <Box size={[0.32, 0.04, 0.32]} pos={[0, 0.5, 0]} color={P.woodDark} />
      </group>

      <Collide x={x} z={z} r={0.75} />
      <Collide x={x + ANDON.x} z={z + ANDON.z} r={0.25} />
    </group>
  )
}
