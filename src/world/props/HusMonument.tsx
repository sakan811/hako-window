import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

// The Jan Hus monument in miniature: a rough stone plinth in three steps, a tall block carrying a robed bronze figure with
// a book held to the chest, and two small groups (the faithful and the exiles) at the foot. ~5.5 m. All four sides read the same.
const FOOT_HEADS: V3[] = [[-0.85, 2.1, 0.85], [0.85, 2.1, 0.85], [0.85, 2.1, -0.85], [-0.85, 2.1, -0.85]]

/** The monument in the middle of the Old Town Square, standing on the lane axis. */
export function HusMonument() {
  const { x, z } = LAYOUT.prague.hus
  return (
    <group position={[x, 0, z]}>
      <Box size={[3.6, 0.3, 3.6]} pos={[0, 0.15, 0]} color={P.stoneShade} receive />
      <Box size={[3.1, 0.3, 3.1]} pos={[0, 0.45, 0]} color={P.stone} receive />
      <Box size={[2.6, 0.5, 2.6]} pos={[0, 0.85, 0]} color={P.stoneShade} />
      {/* pedestal and its inscription band, snow on the ledges */}
      <Box size={[1.6, 1.9, 1.6]} pos={[0, 2.05, 0]} color={P.stone} />
      <Box size={[1.7, 0.16, 1.7]} pos={[0, 1.18, 0]} color={P.cream} />
      <Box size={[1.7, 0.16, 1.7]} pos={[0, 3.05, 0]} color={P.stoneShade} />
      <Box size={[1.2, 0.5, 0.04]} pos={[0, 2.2, 0.82]} color={P.gold} />
      <Box size={[0.04, 0.5, 1.2]} pos={[0.82, 2.2, 0]} color={P.gold} />
      <Box size={[2.2, 0.06, 2.2]} pos={[0, 1.13, 0]} color={P.snow} />
      {/* the bronze reformer: robe, cloak, head and hood, a book held to the chest */}
      <Cyl r={0.5} h={1.4} pos={[0, 3.85, 0]} color={P.iron} seg={8} />
      <Box size={[0.95, 1.0, 0.5]} pos={[0, 4.6, 0]} color={P.iron} />
      <Box size={[0.3, 0.3, 0.3]} pos={[0, 5.3, 0]} color={P.stoneShade} />
      <Box size={[0.42, 0.14, 0.42]} pos={[0, 5.5, 0]} color={P.iron} />
      <Box size={[0.42, 0.34, 0.1]} pos={[0.1, 4.7, 0.34]} color={P.woodDark} rot={[0.2, 0, 0.1]} />
      <Box size={[0.14, 0.1, 0.14]} pos={[0, 5.62, 0]} color={P.snow} />
      {/* groups at the foot: heads and shoulders on the lowest step */}
      <Dots points={FOOT_HEADS} material={pencil(P.skin)} radius={0.1} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box size={[0.5, 0.9, 0.4]} pos={[s * 0.85, 1.55, 0.85]} color={P.iron} />
          <Box size={[0.5, 0.9, 0.4]} pos={[-s * 0.85, 1.55, -0.85]} color={P.iron} />
        </group>
      ))}
      <Collide x={x} z={z} r={1.15} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Collide key={`${sx}${sz}`} x={x + sx * 1.1} z={z + sz * 1.1} r={0.85} />))}
    </group>
  )
}
