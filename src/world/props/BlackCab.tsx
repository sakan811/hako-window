import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Collide, Cyl, localToWorld } from './parts'

// Cab-local frame: long axis along x (front bumper at +x), floor at y = 0, centred on the body.
const HALF_PI = Math.PI / 2
const HALF_LEN = 2.2
const HALF_W = 0.9
const WHEEL_R = 0.36
const WHEEL_XS = [-1.4, 1.4]
const WHEEL_ZS = [-0.8, 0.8]
const COLLIDER_XS = [-1.4, 0, 1.4] as const

/** London black cab, parked. Glowing cabin windows and an amber TAXI sign, with a thin snow layer on roof and bonnet. */
export function BlackCabs() {
  return (
    <>
      {LAYOUT.blackCabs.map((c, i) => (
        <BlackCab key={i} x={c.x} z={c.z} rotY={c.rotY} />
      ))}
    </>
  )
}

function BlackCab({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* lower body and bonnet */}
      <Box size={[HALF_LEN * 2, 0.7, HALF_W * 2]} pos={[0, 0.75, 0]} color={P.iron} receive />
      <Box size={[1.2, 0.25, 1.6]} pos={[1.55, 1.225, 0]} color={P.iron} />
      <Box size={[1.15, 0.04, 1.5]} pos={[1.55, 1.36, 0]} color={P.snow} />

      {/* greenhouse (cabin) with stepped roof and snow */}
      <Box size={[2.5, 0.65, 1.6]} pos={[-0.2, 1.5, 0]} color={P.iron} />
      <Box size={[2.2, 0.06, 1.46]} pos={[-0.2, 1.86, 0]} color={P.iron} />
      <Box size={[2.1, 0.04, 1.4]} pos={[-0.2, 1.91, 0]} color={P.snow} />
      <Box size={[0.03, 0.5, 1.3]} pos={[1.07, 1.5, 0]} color={P.roofBlue} />

      {/* warm glowing side and rear windows */}
      {[-1, 1].map((s) => (
        <Box key={s} size={[2.0, 0.5, 0.03]} pos={[-0.2, 1.5, s * (HALF_W - 0.08)]} color={P.warmLight} lit={1.3} />
      ))}
      <Box size={[0.03, 0.45, 1.2]} pos={[-1.46, 1.5, 0]} color={P.warmLight} lit={1.2} />

      {/* amber TAXI roof sign */}
      <Box size={[0.8, 0.2, 0.3]} pos={[-0.2, 2.03, 0]} color={P.gold} lit={2.6} />

      {/* round headlamps, chrome grille, red tail lamps */}
      {[-0.6, 0.6].map((s) => (
        <Cyl key={s} r={0.11} h={0.05} pos={[HALF_LEN + 0.02, 0.98, s]} rot={[0, 0, HALF_PI]} color={P.warmLight} lit={2.4} seg={12} />
      ))}
      <Box size={[0.04, 0.35, 0.9]} pos={[HALF_LEN + 0.01, 0.85, 0]} color={P.stoneShade} />
      {[-0.7, 0.7].map((s) => (
        <Cyl key={s} r={0.08} h={0.04} pos={[-HALF_LEN - 0.01, 0.85, s]} rot={[0, 0, HALF_PI]} color={P.red} lit={1.2} seg={8} />
      ))}

      {/* four wheels with chrome hubs */}
      {WHEEL_XS.flatMap((wx) =>
        WHEEL_ZS.flatMap((wz) => [
          <Cyl key={`w${wx}${wz}`} r={WHEEL_R} h={0.28} pos={[wx, WHEEL_R, wz]} rot={[HALF_PI, 0, 0]} color={P.iron} seg={12} />,
          <Cyl key={`h${wx}${wz}`} r={0.16} h={0.3} pos={[wx, WHEEL_R, wz]} rot={[HALF_PI, 0, 0]} color={P.stoneShade} seg={8} />,
        ]),
      )}

      {COLLIDER_XS.map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
        return <Collide key={lx} x={cx} z={cz} r={1.0} />
      })}
    </group>
  )
}
