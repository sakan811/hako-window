import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Collide, Cyl } from './parts'

const H = 2.3 // wall height
const HALF = 0.42 // half footprint of the glazed body

/** One glazed face of the booth: a grid of red bars (glass is the glowing core behind it). Faces +z locally. */
function Face({ rotY }: { rotY: number }) {
  return (
    <group rotation={[0, rotY, 0]}>
      {[0.55, 1.0, 1.45, 1.9].map((y) => (
        <Box key={y} size={[0.84, 0.05, 0.03]} pos={[0, y, HALF + 0.01]} color={P.red} />
      ))}
      {[-0.2, 0.2].map((x) => (
        <Box key={x} size={[0.04, 1.6, 0.03]} pos={[x, 1.2, HALF + 0.01]} color={P.red} />
      ))}
      {/* solid lower panel */}
      <Box size={[0.86, 0.4, 0.05]} pos={[0, 0.3, HALF]} color={P.red} />
    </group>
  )
}

/** Red K6-style telephone box: glowing glazed body, domed crown with a lit sign band. */
function PhoneBox({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[1.0, 0.1, 1.0]} pos={[0, 0.05, 0]} color={P.stoneShade} receive />
      {/* glowing interior seen through the panes */}
      <Box size={[0.8, H - 0.3, 0.8]} pos={[0, 0.1 + (H - 0.3) / 2 + 0.2, 0]} color={P.warmLight} lit={1.3} />
      {/* corner posts */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Box key={`${sx}${sz}`} size={[0.1, H, 0.1]} pos={[sx * HALF, 0.1 + H / 2, sz * HALF]} color={P.red} />
        )),
      )}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((r) => (
        <Face key={r} rotY={r} />
      ))}
      {/* crown: stepped roof, lit sign band, snow */}
      <Box size={[1.06, 0.12, 1.06]} pos={[0, H + 0.16, 0]} color={P.red} />
      <Box size={[0.9, 0.18, 0.9]} pos={[0, H + 0.31, 0]} color={P.cream} lit={0.9} />
      <Box size={[0.78, 0.1, 0.78]} pos={[0, H + 0.45, 0]} color={P.red} />
      <Box size={[0.5, 0.08, 0.5]} pos={[0, H + 0.54, 0]} color={P.red} />
      <Box size={[0.8, 0.05, 0.8]} pos={[0, H + 0.6, 0]} color={P.snow} />
      <Collide x={x} z={z} r={0.55} />
    </group>
  )
}

/** Royal Mail-style pillar box: red drum, domed cap, dark posting slot. */
function PillarBox({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.4} h={0.14} pos={[0, 0.07, 0]} color={P.iron} seg={14} />
      <Cyl r={0.32} h={1.3} pos={[0, 0.79, 0]} color={P.red} seg={14} />
      <Cyl r={0.36} h={0.16} pos={[0, 1.52, 0]} color={P.redDeep} seg={14} />
      <Cyl r={0.26} h={0.14} pos={[0, 1.67, 0]} color={P.red} seg={14} />
      <Cyl r={0.34} h={0.04} pos={[0, 1.12, 0]} color={P.gold} seg={14} />
      <Box size={[0.3, 0.07, 0.1]} pos={[0, 1.3, 0.32]} color={P.iron} />
      <Cyl r={0.2} h={0.05} pos={[0, 1.77, 0]} color={P.snow} seg={10} />
      <Collide x={x} z={z} r={0.4} />
    </group>
  )
}

/** Red telephone boxes and pillar boxes from LAYOUT. */
export function PostalProps() {
  return (
    <>
      {LAYOUT.phoneBoxes.map((b, i) => (
        <PhoneBox key={`phone-${i}`} x={b.x} z={b.z} rotY={b.rotY} />
      ))}
      {LAYOUT.pillarBoxes.map((b, i) => (
        <PillarBox key={`pillar-${i}`} x={b.x} z={b.z} />
      ))}
    </>
  )
}
