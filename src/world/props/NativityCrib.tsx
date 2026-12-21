import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// A little nativity crib: a timber stable open to the front (+z) with a thatched, snowy roof, Mary, Joseph and a glowing baby in
// the manger, an ox and a donkey, three sheep and a star over the ridge. Local frame: centre of the footprint, front on +z.
const SLOPE = 0.62
const HEADS: V3[] = [[-0.45, 0.98, 0.1], [0.5, 1.02, 0.12]]
const SHEEP: V3[] = [[-0.55, 0.17, 0.95], [-0.2, 0.17, 1.1], [0.3, 0.17, 0.98]]
const SHEEP_HEADS: V3[] = SHEEP.map(([a, b, c]) => [a + 0.02, b + 0.02, c + 0.2] as V3)
const STAR_Y = 3.1

/** Nativity crib (a landmark of every Strasbourg Christmas market); Prague has its own, `at` = LAYOUT.prague.crib. */
export function NativityCrib({ at = LAYOUT.strasbourg.crib }: { at?: { x: number; z: number; rotY: number } }) {
  const { x, z, rotY } = at
  const cols = [localToWorld(x, z, rotY, -0.65, 0.1), localToWorld(x, z, rotY, 0.65, 0.1)]
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[2.6, 0.1, 2.0]} pos={[0, 0.05, 0.1]} color={P.woodDark} receive />
      {/* posts, back wall and side rails */}
      {[-1.15, 1.15].flatMap((px) => [-0.7, 0.8].map((pz) => <Box key={`${px}${pz}`} size={[0.12, 2.0, 0.12]} pos={[px, 1.0, pz]} color={P.wood} />))}
      <Box size={[2.4, 1.8, 0.1]} pos={[0, 1.0, -0.72]} color={P.wood} />
      <Box size={[0.08, 0.8, 1.4]} pos={[-1.15, 0.5, 0.05]} color={P.woodDark} />
      <Box size={[0.08, 0.8, 1.4]} pos={[1.15, 0.5, 0.05]} color={P.woodDark} />
      {/* thatched, snowy roof */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[1.7, 0.12, 2.2]} pos={[s * 0.68, 2.3, 0.05]} rot={[0, 0, -s * SLOPE]} color={P.kraft} />
          <Box size={[1.2, 0.08, 2.2]} pos={[s * 0.62, 2.45, 0.05]} rot={[0, 0, -s * SLOPE]} color={P.snow} />
        </group>
      ))}
      {/* manger with the glowing child, Mary and Joseph kneeling either side */}
      <Box size={[0.7, 0.24, 0.36]} pos={[0, 0.3, 0.1]} color={P.woodDark} />
      <Box size={[0.58, 0.1, 0.26]} pos={[0, 0.46, 0.1]} color={P.cream} lit={1.6} />
      <Cyl r={0.2} h={0.55} pos={[-0.45, 0.4, 0.1]} color={P.coatBlue} seg={8} />
      <Cyl r={0.2} h={0.55} pos={[0.5, 0.4, 0.12]} color={P.clayLight} seg={8} />
      <Dots points={HEADS} material={pencil(P.skin)} radius={0.1} />
      <Box size={[0.2, 0.02, 0.2]} pos={[-0.45, 1.1, 0.1]} color={P.cream} />
      <Box size={[0.24, 0.04, 0.24]} pos={[0.5, 1.15, 0.12]} color={P.woodDark} />
      {/* ox and donkey behind the manger */}
      <Box size={[0.5, 0.4, 0.8]} pos={[-0.85, 0.5, -0.35]} color={P.fur} />
      <Box size={[0.22, 0.24, 0.26]} pos={[-0.85, 0.74, 0.1]} color={P.fur} />
      <Box size={[0.4, 0.34, 0.7]} pos={[0.85, 0.46, -0.38]} color={P.stoneShade} />
      <Box size={[0.18, 0.24, 0.24]} pos={[0.85, 0.7, 0.04]} color={P.stoneShade} />
      {/* sheep on the straw in front */}
      <Dots points={SHEEP} material={pencil(P.snow)} radius={0.17} />
      <Dots points={SHEEP_HEADS} material={pencil(P.iron)} radius={0.07} />
      {/* the star */}
      <Box size={[0.06, 0.5, 0.06]} pos={[0, 2.85, 0]} color={P.goldLight} lit={2.4} />
      <Box size={[0.5, 0.06, 0.06]} pos={[0, STAR_Y - 0.1, 0]} color={P.goldLight} lit={2.4} />
      {cols.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.85} />
      ))}
    </group>
  )
}
