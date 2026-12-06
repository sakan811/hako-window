import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: cart is 2.0 m wide (x) and 1.2 m deep (z); counter and brazier on the +z face.
const STRIPES = 6
const STRIPE_W = 2.2 / STRIPES
const CHESTNUTS: V3[] = [
  [-0.25, 1.37, 0.2],
  [-0.1, 1.4, 0.3],
  [0.05, 1.37, 0.22],
  [-0.2, 1.42, 0.35],
  [0.0, 1.43, 0.15],
]
const STEAM: V3[] = [
  [0.62, 1.55, 0.2],
  [0.66, 1.7, 0.22],
  [0.6, 1.85, 0.18],
]

/** Chestnut and mulled-wine brazier cart: clay body, glowing coals, a wine pot and a striped tangerine awning. */
export function BrazierCart() {
  const { x, z, rotY } = LAYOUT.brazierCart
  const [c1x, c1z] = localToWorld(x, z, rotY, -0.55, 0)
  const [c2x, c2z] = localToWorld(x, z, rotY, 0.55, 0)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[1.9, 0.6, 1.1]} pos={[0, 0.8, 0]} color={P.clay} receive />
      <Box size={[1.96, 0.05, 1.16]} pos={[0, 1.13, 0]} color={P.beige} />
      <Box size={[1.94, 0.03, 1.14]} pos={[0, 0.62, 0]} color={P.woodDark} />
      {[-1, 1].map((sx) => (
        <Cyl key={sx} r={0.32} h={0.1} pos={[sx * 1.0, 0.32, 0]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={14} />
      ))}
      <Cyl r={0.03} h={2.0} pos={[0, 0.32, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={8} />
      {/* handle bars at the back */}
      <Box size={[1.7, 0.05, 0.05]} pos={[0, 1.0, -0.7]} color={P.woodDark} />
      {/* chestnut brazier: iron drum with glowing coals and roasting chestnuts */}
      <Cyl r={0.4} h={0.2} pos={[-0.3, 1.25, 0.2]} color={P.iron} seg={14} />
      <Cyl r={0.34} h={0.03} pos={[-0.3, 1.34, 0.2]} color={P.tangerine} seg={14} lit={2.4} />
      <Dots points={CHESTNUTS} material={pencil(P.cocoa)} radius={0.05} />
      {/* mulled-wine pot */}
      <Cyl r={0.2} h={0.3} pos={[0.62, 1.3, 0.2]} color={P.iron} seg={12} />
      <Cyl r={0.16} h={0.02} pos={[0.62, 1.46, 0.2]} color={P.clay} seg={12} lit={1.3} />
      <Dots points={STEAM} material={pencil(P.beige)} radius={0.06} />
      {/* awning */}
      {[-0.95, 0.95].map((px) => (
        <Cyl key={px} r={0.03} h={1.0} pos={[px, 1.65, 0.5]} color={P.woodDark} seg={8} />
      ))}
      {[-0.95, 0.95].map((px) => (
        <Cyl key={`b${px}`} r={0.03} h={1.2} pos={[px, 1.75, -0.5]} color={P.woodDark} seg={8} />
      ))}
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[STRIPE_W, 0.03, 1.5]}
          pos={[-1.1 + STRIPE_W * (i + 0.5), 2.2, 0]}
          rot={[0.14, 0, 0]}
          color={i % 2 === 0 ? P.tangerine : P.beige}
          kind="paper"
        />
      ))}
      <Cyl r={0.01} h={0.14} pos={[-0.6, 2.05, 0.62]} color={P.iron} seg={4} />
      <mesh position={[-0.6, 1.92, 0.62]} material={glow(P.tangerine, 2.2)}>
        <sphereGeometry args={[0.1, 8, 6]} />
      </mesh>
      <Collide x={c1x} z={c1z} r={0.65} />
      <Collide x={c2x} z={c2z} r={0.65} />
    </group>
  )
}
