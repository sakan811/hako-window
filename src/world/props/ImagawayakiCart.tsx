import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: length along x (2.5 m), depth along z (2 m), counter on the +z face.
const WHEEL_XS = [-0.85, 0.85] as const
const POLES: V3[] = [
  [-1.2, 1.625, 0.95],
  [1.2, 1.625, 0.95],
  [-1.2, 1.625, -0.95],
]
const STRIPE_COUNT = 8
const STRIPE_W = 2.5 / STRIPE_COUNT
const STEAM: V3[] = [
  [-0.45, 1.5, 0.55],
  [-0.2, 1.62, 0.7],
  [-0.38, 1.74, 0.6],
  [-0.12, 1.86, 0.5],
  [-0.3, 1.95, 0.7],
]
const CAKE_YS = [1.29, 1.355, 1.42, 1.485] as const

/** Two-wheeled imagawayaki cart: wooden cabinet, griddle with ember strip, cake stack, striped awning, lantern, nobori flag. */
export function ImagawayakiCart() {
  const { x, z, rotY } = LAYOUT.imagawayakiCart
  const [c1x, c1z] = localToWorld(x, z, rotY, -0.8, 0)
  const [c2x, c2z] = localToWorld(x, z, rotY, 0.8, 0)
  // centre circle so the counter front (ember strip, griddle lip) between the wheels is solid too
  const [c3x, c3z] = localToWorld(x, z, rotY, 0, 0.2)
  const steamMat = pencil(P.snow)

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* cabinet body and counter */}
      <Box size={[2.5, 0.5, 1.9]} pos={[0, 0.95, 0]} color={P.wood} receive />
      <Box size={[2.56, 0.06, 1.96]} pos={[0, 1.23, 0]} color={P.stone} />
      <Box size={[1.3, 0.04, 0.5]} pos={[-0.3, 1.26, 0.6]} color={P.iron} />
      {/* ember strip under the griddle lip, on the counter front */}
      <Box size={[1.3, 0.05, 0.03]} pos={[-0.3, 1.15, 0.955]} color={P.tangerine} lit={2.5} />

      {/* stack of round cakes */}
      {CAKE_YS.map((y) => (
        <Cyl key={y} r={0.14} h={0.06} pos={[0.85, y, 0.6]} color={P.gold} seg={14} />
      ))}

      {/* wheels on a short axle */}
      <Cyl r={0.03} h={1.7} pos={[0, 0.34, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={8} />
      {WHEEL_XS.map((wx) => (
        <Cyl key={wx} r={0.34} h={0.12} pos={[wx, 0.34, 0]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={14} />
      ))}

      {/* corner poles */}
      {POLES.map(([px, py, pz]) => (
        <Cyl key={`${px},${pz}`} r={0.03} h={0.85} pos={[px, py, pz]} color={P.woodDark} seg={8} />
      ))}

      {/* striped awning, lower at the front */}
      {Array.from({ length: STRIPE_COUNT }, (_, i) => (
        <Box
          key={i}
          size={[STRIPE_W, 0.03, 2.3]}
          pos={[-1.25 + STRIPE_W * (i + 0.5), 2.05, 0]}
          rot={[0.12, 0, 0]}
          color={i % 2 === 0 ? P.indigo : P.beige}
          kind="paper"
        />
      ))}

      {/* hanging paper lantern */}
      <Cyl r={0.008} h={0.14} pos={[-0.9, 1.78, 1.1]} color={P.iron} seg={4} />
      <Cyl r={0.14} h={0.24} pos={[-0.9, 1.6, 1.1]} color={P.tangerine} seg={12} lit={2.3} />

      {/* nobori flag on the back-right corner */}
      <Cyl r={0.025} h={1.8} pos={[1.2, 2.1, -0.95]} color={P.woodDark} seg={8} />
      <Box size={[0.5, 0.34, 0.02]} pos={[1.48, 2.7, -0.95]} color={P.clay} kind="paper" />

      {/* steam over the griddle */}
      <Dots points={STEAM} material={steamMat} radius={0.07} />

      <Collide x={c1x} z={c1z} r={0.7} />
      <Collide x={c2x} z={c2z} r={0.7} />
      <Collide x={c3x} z={c3z} r={0.65} />
    </group>
  )
}
