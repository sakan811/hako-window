import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { Box, Collide, Cyl, Chochin, localToWorld } from './parts'

// Gate-local frame: visitors walk along local z; the two posts stand at local x = +-HALF (2.5 m opening).
const HALF = 1.25

type Gate = (typeof LAYOUT.gates)[number]

function Posts({ g, r }: { g: Gate; r: number }) {
  return (
    <>
      {[-HALF, HALF].map((px) => {
        const [cx, cz] = localToWorld(g.x, g.z, g.rotY, px, 0)
        return <Collide key={px} x={cx} z={cz} r={r} />
      })}
    </>
  )
}

/** Lamp-lit hallway arch: stone piers, a cream beam and a warm lamp hanging over the promenade axis. */
function HallGate({ g }: { g: Gate }) {
  return (
    <group position={[g.x, 0, g.z]} rotation={[0, g.rotY, 0]}>
      {[-HALF, HALF].map((px) => (
        <group key={px}>
          <Box size={[0.6, 0.3, 0.6]} pos={[px, 0.15, 0]} color={P.stoneShade} />
          <Box size={[0.38, 2.9, 0.38]} pos={[px, 1.75, 0]} color={P.stone} />
          <Box size={[0.55, 0.14, 0.55]} pos={[px, 3.25, 0]} color={P.stoneShade} />
          <Box size={[0.2, 0.06, 0.2]} pos={[px, 3.4, 0]} color={P.snow} />
        </group>
      ))}
      <Box size={[2 * HALF + 0.7, 0.28, 0.34]} pos={[0, 3.12, 0]} color={P.cream} />
      <Box size={[2 * HALF + 0.9, 0.08, 0.42]} pos={[0, 3.3, 0]} color={P.snow} />
      <Box size={[0.07, 0.4, 0.07]} pos={[0, 2.78, 0]} color={P.iron} />
      <Cyl r={0.2} h={0.38} pos={[0, 2.45, 0]} color={P.warmLight} lit={2.2} seg={10} />
      <Cyl r={0.15} h={0.05} pos={[0, 2.68, 0]} color={P.iron} seg={10} />
      <Cyl r={0.15} h={0.05} pos={[0, 2.24, 0]} color={P.iron} seg={10} />
      <Posts g={g} r={0.2} />
    </group>
  )
}

/** London iron-railing arch: slim posts, a curved-look rail with finials, a lantern on a bracket. */
function LondonGate({ g }: { g: Gate }) {
  return (
    <group position={[g.x, 0, g.z]} rotation={[0, g.rotY, 0]}>
      {[-HALF, HALF].map((px) => (
        <group key={px}>
          <Box size={[0.5, 0.35, 0.5]} pos={[px, 0.175, 0]} color={P.stoneShade} />
          <Cyl r={0.12} h={3.0} pos={[px, 1.85, 0]} color={P.iron} seg={8} />
          <Cyl r={0.2} h={0.12} pos={[px, 3.4, 0]} color={P.iron} seg={8} />
          <Cyl r={0.08} h={0.3} pos={[px, 3.6, 0]} color={P.gold} seg={6} />
          <Box size={[0.3, 0.06, 0.3]} pos={[px, 3.46, 0]} color={P.snow} />
        </group>
      ))}
      {/* arch rail: flat top bar with a shallow rise in the middle and short balusters */}
      <Box size={[2 * HALF, 0.1, 0.1]} pos={[0, 3.2, 0]} color={P.iron} />
      <Box size={[1.2, 0.1, 0.1]} pos={[0, 3.45, 0]} color={P.iron} />
      <Box size={[0.8, 0.08, 0.1]} pos={[0, 3.62, 0]} color={P.iron} />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((bx) => (
        <Box key={bx} size={[0.05, 0.28, 0.05]} pos={[bx, 3.32, 0]} color={P.iron} />
      ))}
      {/* lantern hanging from the middle */}
      <Box size={[0.05, 0.4, 0.05]} pos={[0, 3.0, 0]} color={P.iron} />
      <Box size={[0.3, 0.38, 0.3]} pos={[0, 2.66, 0]} color={P.warmLight} lit={2.2} />
      <Box size={[0.38, 0.06, 0.38]} pos={[0, 2.88, 0]} color={P.iron} />
      <Box size={[0.38, 0.06, 0.38]} pos={[0, 2.44, 0]} color={P.iron} />
      <Box size={[1.1, 0.06, 0.12]} pos={[0, 3.7, 0]} color={P.snow} />
      <Posts g={g} r={0.25} />
    </group>
  )
}

/** Small timber gate: two wooden posts, two beams with a paper lantern between them. */
function TokyoGate({ g }: { g: Gate }) {
  return (
    <group position={[g.x, 0, g.z]} rotation={[0, g.rotY, 0]}>
      {[-HALF, HALF].map((px) => (
        <group key={px}>
          <Box size={[0.5, 0.25, 0.5]} pos={[px, 0.125, 0]} color={P.stoneShade} />
          <Box size={[0.28, 3.0, 0.28]} pos={[px, 1.75, 0]} color={P.woodDark} />
        </group>
      ))}
      <Box size={[2 * HALF + 0.8, 0.2, 0.26]} pos={[0, 3.1, 0]} color={P.woodDark} />
      <Box size={[2 * HALF + 1.3, 0.14, 0.44]} pos={[0, 3.34, 0]} color={P.wood} />
      <Box size={[2 * HALF + 1.4, 0.07, 0.5]} pos={[0, 3.46, 0]} color={P.snow} />
      <Box size={[2 * HALF - 0.3, 0.12, 0.2]} pos={[0, 2.55, 0]} color={P.clay} />
      <Box size={[0.06, 0.3, 0.06]} pos={[0, 2.85, 0]} color={P.iron} />
      <Chochin pos={[0, 2.28, 0]} />
      <Posts g={g} r={0.25} />
    </group>
  )
}

/** The six visitor entrances (LAYOUT.gates), themed by strip. */
export function EntranceGates({ bounds }: { bounds?: Bounds }) {
  return (
    <>
      {LAYOUT.gates.filter((g) => inBounds(bounds, g.x, g.z)).map((g) =>
        g.theme === 'hall' ? <HallGate key={g.id} g={g} /> : g.theme === 'london' ? <LondonGate key={g.id} g={g} /> : <TokyoGate key={g.id} g={g} />,
      )}
    </>
  )
}
