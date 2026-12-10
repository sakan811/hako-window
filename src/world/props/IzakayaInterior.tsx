import { P } from '../core/palette'
import { Box, Chochin, Cyl } from './parts'
import { LocalColliders } from './Enterable'

// Flagship Izakaya local frame (see Izakaya.tsx): footprint 7.6 x 4.4 (x +-3.8, z +-2.2), door in +z wall at x = 0.
// Tall furniture sits against the -z and -x back walls (<= 2.2 m); camera-side (+x / +z) stays open.
const IZAKAYA_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // hinoki counter along x -2.7..1.3 at z = -0.85
  ...[-2.5, -1.9, -1.3, -0.7, -0.1, 0.5, 1.1].map((lx) => [lx, -0.85, 0.35] as const),
  // three wooden counter stools
  [-2.1, -0.15, 0.2],
  [-0.9, -0.15, 0.2],
  [0.5, -0.15, 0.2],
  // sake barrel in the back-right corner
  [2.9, -1.5, 0.38],
]

const BOTTLE_COLORS = [P.pine, P.indigo, P.cream, P.redDeep, P.gold, P.teal] as const
const BOTTLES = [0.65, 1.25].flatMap((sy, row) =>
  Array.from({ length: 8 }, (_, i) => ({
    x: -2.6 + i * 0.52 + (row % 2) * 0.1,
    y: sy,
    c: BOTTLE_COLORS[(i * 2 + row) % BOTTLE_COLORS.length] ?? P.pine,
  })),
)

/** Omoide-yokocho walk-in izakaya interior: hinoki counter, charcoal yakitori grill, sake shelves, stools and lanterns. */
export function IzakayaInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group>
      {/* woven tatami-style runner mat on the open aisle */}
      <Box size={[3.8, 0.015, 1.3]} pos={[0, 0.072, 0.85]} color={P.sage} receive />
      <Box size={[3.6, 0.015, 1.1]} pos={[0, 0.086, 0.85]} color={P.beige} receive />

      {/* hinoki wood counter with yakitori charcoal grill and sake flasks */}
      <Box size={[4.3, 0.94, 0.52]} pos={[-0.7, 0.53, -0.85]} color={P.woodDark} />
      <Box size={[4.45, 0.07, 0.64]} pos={[-0.7, 1.03, -0.85]} color={P.wood} receive />

      {/* charcoal yakitori grill on the left side of the counter */}
      <group position={[-1.75, 1.07, -0.85]}>
        <Box size={[1.05, 0.18, 0.42]} pos={[0, 0.09, 0]} color={P.iron} />
        <Box size={[0.88, 0.05, 0.28]} pos={[0, 0.19, 0]} color={P.ember} lit={2.8} />
        <Box size={[0.52, 0.04, 0.16]} pos={[0, 0.22, 0]} color={P.flame} lit={3.0} />
        {[-0.25, 0, 0.25].map((sx) => (
          <Cyl key={sx} r={0.018} h={0.34} pos={[sx, 0.26, 0]} rot={[Math.PI / 2, 0, 0.15]} color={P.carrot} seg={6} />
        ))}
      </group>

      {/* sake flasks (tokkuri), cups and warm dishes on the counter */}
      {[-0.4, 0.55].map((sx, i) => (
        <group key={sx} position={[sx, 1.07, -0.82]}>
          <Cyl r={0.055} h={0.18} pos={[0, 0.09, 0]} color={i === 0 ? P.cream : P.indigo} seg={8} />
          <Cyl r={0.032} h={0.05} pos={[0.14, 0.025, 0.06]} color={P.cream} seg={8} />
          <Cyl r={0.032} h={0.05} pos={[-0.14, 0.025, 0.08]} color={P.cream} seg={8} />
        </group>
      ))}
      <Box size={[0.36, 0.04, 0.26]} pos={[0.08, 1.09, -0.82]} color={P.redDeep} />
      <Box size={[0.22, 0.06, 0.16]} pos={[0.08, 1.13, -0.82]} color={P.beige} />

      {/* counter stools */}
      {[-2.1, -0.9, 0.5].map((sx) => (
        <group key={sx} position={[sx, 0, -0.15]}>
          <Cyl r={0.21} h={0.06} pos={[0, 0.46, 0]} color={P.wood} seg={10} />
          <Cyl r={0.17} h={0.03} pos={[0, 0.5, 0]} color={P.vermilion} seg={10} />
          <Cyl r={0.045} h={0.42} pos={[0, 0.23, 0]} color={P.woodDark} seg={6} />
        </group>
      ))}

      {/* back (-z) wall: sake bottle shelves, wooden menu plaques (fuda), and glowing wall lanterns */}
      {[0.6, 1.2].map((sy) => (
        <Box key={sy} size={[4.8, 0.06, 0.28]} pos={[-0.7, sy, -1.92]} color={P.woodDark} />
      ))}
      {BOTTLES.map((b, i) => (
        <Cyl key={i} r={0.06} h={0.34} pos={[b.x, b.y + 0.17, -1.92]} color={b.c} seg={6} />
      ))}
      {/* wooden menu plaques on the back-right wall */}
      {[1.65, 2.0, 2.35, 2.7].map((mx, i) => (
        <Box key={mx} size={[0.24, 0.65, 0.04]} pos={[mx, 1.55, -2.0]} color={i % 2 === 0 ? P.cream : P.beige} />
      ))}
      <Chochin pos={[-2.9, 1.85, -1.78]} />
      <Chochin pos={[1.35, 1.85, -1.78]} />

      {/* decorative komodaru sake barrel in the back-right corner */}
      <group position={[2.9, 0, -1.5]}>
        <Cyl r={0.36} h={0.78} pos={[0, 0.45, 0]} color={P.cream} seg={12} />
        <Cyl r={0.37} h={0.08} pos={[0, 0.25, 0]} color={P.indigo} seg={12} />
        <Cyl r={0.37} h={0.08} pos={[0, 0.65, 0]} color={P.vermilion} seg={12} />
        <Cyl r={0.34} h={0.04} pos={[0, 0.85, 0]} color={P.wood} seg={12} />
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={IZAKAYA_COLLIDERS} />
    </group>
  )
}
