import { P } from '../core/palette'
import { Box, Cyl } from './parts'
import { LocalColliders } from './Enterable'

// WarmingHut-local frame (see WarmingHut.tsx): footprint 4.8 x 4.0 (x +-2.4, z +-2.0), door in +z wall at x = 0.
// Tall furniture sits against the -z and -x back walls (<= 2.25 m); camera-side (+x / +z) stays open.
const HUT_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // potbelly stove + firewood stack against -z wall
  [0.9, -1.45, 0.45],
  [1.85, -1.55, 0.3],
  // cocoa & mug table against -z wall
  [-1.35, -1.55, 0.38],
  // indoor bench along the -x side
  [-1.45, 0.45, 0.35],
]

/** Cozy rink-side lodge interior: potbelly stove, firewood, cocoa counter, skate rack, rug and bench. */
export function WarmingHutInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group>
      {/* woven rug in the centre (layered >= 12 mm above floor top 0.06) */}
      <Box size={[2.2, 0.015, 1.6]} pos={[0.05, 0.072, 0.1]} color={P.redDeep} receive />
      <Box size={[1.85, 0.015, 1.25]} pos={[0.05, 0.086, 0.1]} color={P.cream} receive />

      {/* cast-iron potbelly stove on a stone hearth pad against the -z wall */}
      <group position={[0.9, 0, -1.45]}>
        <Box size={[1.1, 0.05, 0.85]} pos={[0, 0.085, 0]} color={P.stoneShade} receive />
        <Cyl r={0.34} h={0.95} pos={[0, 0.62, 0]} color={P.iron} seg={12} />
        <Cyl r={0.38} h={0.07} pos={[0, 1.12, 0]} color={P.iron} seg={12} />
        {/* glowing ember firebox facing +z */}
        <Box size={[0.36, 0.34, 0.08]} pos={[0, 0.56, 0.31]} color={P.ember} lit={2.8} />
        <Box size={[0.24, 0.2, 0.06]} pos={[0, 0.56, 0.34]} color={P.flame} lit={3.2} />
        {/* stove flue pipe (kept below 2.25 m) */}
        <Cyl r={0.09} h={1.08} pos={[0, 1.68, -0.05]} color={P.iron} seg={10} />
        {/* copper kettle on top */}
        <Cyl r={0.12} h={0.16} pos={[0.14, 1.23, 0.06]} color={P.carrot} seg={10} />
      </group>

      {/* firewood stack beside the stove */}
      <group position={[1.85, 0, -1.55]}>
        <Box size={[0.56, 0.06, 0.38]} pos={[0, 0.1, 0]} color={P.iron} />
        {[-0.14, 0, 0.14].map((lx) => (
          <Cyl key={`b${lx}`} r={0.065} h={0.34} pos={[lx, 0.2, 0]} rot={[Math.PI / 2, 0, 0]} color={P.woodDark} seg={8} />
        ))}
        {[-0.07, 0.07].map((lx) => (
          <Cyl key={`t${lx}`} r={0.065} h={0.34} pos={[lx, 0.32, 0]} rot={[Math.PI / 2, 0, 0]} color={P.wood} seg={8} />
        ))}
      </group>

      {/* hot cocoa & thermos table against the back-left (-z) wall */}
      <group position={[-1.35, 0, -1.55]}>
        <Box size={[1.25, 0.78, 0.55]} pos={[0, 0.45, 0]} color={P.woodDark} />
        <Box size={[1.32, 0.06, 0.62]} pos={[0, 0.87, 0]} color={P.wood} receive />
        {/* thermos, mugs and warm lantern */}
        <Cyl r={0.09} h={0.32} pos={[-0.38, 1.06, 0]} color={P.red} seg={10} />
        <Cyl r={0.06} h={0.12} pos={[-0.1, 0.96, 0.08]} color={P.cream} seg={8} />
        <Cyl r={0.06} h={0.12} pos={[0.08, 0.96, -0.04]} color={P.teal} seg={8} />
        <Box size={[0.16, 0.24, 0.16]} pos={[0.42, 1.02, 0]} color={P.warmLight} lit={2.4} />
        <Box size={[0.2, 0.04, 0.2]} pos={[0.42, 1.15, 0]} color={P.iron} />
      </group>

      {/* slim skate-drying rack mounted flat on the -x wall */}
      <group position={[-2.14, 0, -0.35]}>
        <Box size={[0.06, 1.1, 1.1]} pos={[0, 0.85, 0]} color={P.woodDark} />
        {[0.55, 1.0].map((sy) => (
          <group key={sy}>
            <Box size={[0.24, 0.04, 1.0]} pos={[0.12, sy, 0]} color={P.wood} />
            <Box size={[0.14, 0.14, 0.22]} pos={[0.12, sy + 0.09, -0.25]} color={P.cream} />
            <Box size={[0.14, 0.14, 0.22]} pos={[0.12, sy + 0.09, 0.25]} color={P.coatBlue} />
          </group>
        ))}
      </group>

      {/* indoor wooden bench facing +x toward the stove */}
      <group position={[-1.45, 0, 0.45]}>
        <Box size={[0.46, 0.06, 1.25]} pos={[0, 0.45, 0]} color={P.wood} receive />
        <Box size={[0.38, 0.04, 1.1]} pos={[0, 0.5, 0]} color={P.red} />
        {[-0.48, 0.48].map((lz) => (
          <Box key={lz} size={[0.38, 0.42, 0.08]} pos={[0, 0.24, lz]} color={P.woodDark} />
        ))}
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={HUT_COLLIDERS} />
    </group>
  )
}
