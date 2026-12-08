import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: the cart is 1.5 m long (x) and 0.8 m deep (z), its painted front faces +z.
// The chestnut drum sits on the +x end, where buyers stand; the push handles stick out at -x.
const STRIPES = 5
const STRIPE_W = 1.6 / STRIPES
const CHESTNUTS: V3[] = [
  [0.38, 1.25, -0.08],
  [0.5, 1.26, 0.05],
  [0.42, 1.27, 0.12],
  [0.56, 1.25, -0.05],
  [0.46, 1.28, -0.02],
  [0.34, 1.25, 0.08],
]
// paper cones of chestnuts waiting on the counter ledge
const CONES: V3[] = [
  [-0.45, 1.12, 0.28],
  [-0.25, 1.12, 0.3],
  [-0.05, 1.12, 0.28],
]
const CONE_NUTS: V3[] = CONES.map(([x, y, z]) => [x, y + 0.1, z] as V3)

/** Hot-chestnut cart: clay body on two wheels, a glowing iron drum with a chimney pipe, paper cones and a striped hood. */
export function ChestnutCart() {
  const { x, z, rotY } = LAYOUT.chestnutCart
  const a = localToWorld(x, z, rotY, -0.4, 0)
  const b = localToWorld(x, z, rotY, 0.4, 0)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* body on two wheels */}
      <Box size={[1.3, 0.5, 0.7]} pos={[0, 0.75, 0]} color={P.clay} receive />
      <Box size={[1.36, 0.05, 0.76]} pos={[0, 1.02, 0]} color={P.woodDark} />
      <Box size={[0.9, 0.24, 0.02]} pos={[-0.15, 0.78, 0.36]} color={P.cream} />
      <Box size={[0.9, 0.04, 0.025]} pos={[-0.15, 0.64, 0.365]} color={P.tangerine} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Cyl r={0.3} h={0.06} pos={[-0.2, 0.3, s * 0.42]} rot={[Math.PI / 2, 0, 0]} color={P.woodDark} seg={14} />
          <Cyl r={0.06} h={0.08} pos={[-0.2, 0.3, s * 0.46]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={8} />
        </group>
      ))}
      <Cyl r={0.025} h={0.9} pos={[-0.2, 0.3, 0]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={6} />
      {/* a leg under the drum end and the push handles */}
      <Box size={[0.06, 0.5, 0.06]} pos={[0.55, 0.25, 0]} color={P.woodDark} />
      {[-1, 1].map((s) => (
        <Box key={`h${s}`} size={[0.45, 0.04, 0.04]} pos={[-0.85, 0.95, s * 0.28]} rot={[0, 0, -0.2]} color={P.woodDark} />
      ))}
      {/* chestnut drum: iron pan with glowing coals beneath and a little chimney pipe */}
      <Cyl r={0.3} h={0.14} pos={[0.45, 1.12, 0]} color={P.iron} seg={14} />
      <Cyl r={0.26} h={0.02} pos={[0.45, 1.2, 0]} color={P.tangerine} seg={14} lit={2.3} />
      <Dots points={CHESTNUTS} material={pencil(P.cocoa)} radius={0.045} />
      <Cyl r={0.05} h={0.6} pos={[0.45, 1.52, -0.25]} color={P.iron} seg={8} />
      <Cyl r={0.07} h={0.05} pos={[0.45, 1.84, -0.25]} color={P.iron} seg={8} />
      {/* paper cones of chestnuts on the counter */}
      {CONES.map((p) => (
        <mesh key={p[0]} position={p} rotation={[Math.PI, 0, 0]} material={pencil(P.kraft, { kind: 'paper' })} castShadow>
          <coneGeometry args={[0.07, 0.18, 8]} />
        </mesh>
      ))}
      <Dots points={CONE_NUTS} material={pencil(P.cocoa)} radius={0.045} />
      {/* striped hood on two poles at the back */}
      {[-0.6, 0.15].map((px) => (
        <Cyl key={px} r={0.025} h={1.1} pos={[px, 1.55, -0.32]} color={P.woodDark} seg={6} />
      ))}
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[STRIPE_W, 0.03, 0.8]}
          pos={[-0.9 + STRIPE_W * (i + 0.5), 2.08, -0.05]}
          rot={[-0.22, 0, 0]}
          color={i % 2 === 0 ? P.tangerine : P.beige}
          kind="paper"
        />
      ))}
      {/* a paper lantern hanging from the hood's front edge */}
      <Cyl r={0.01} h={0.26} pos={[-0.55, 2.0, 0.3]} color={P.iron} seg={4} />
      <mesh position={[-0.55, 1.8, 0.3]} material={glow(P.tangerine, 2.2)}>
        <sphereGeometry args={[0.09, 8, 6]} />
      </mesh>
      <Collide x={a[0]} z={a[1]} r={0.45} />
      <Collide x={b[0]} z={b[1]} r={0.45} />
    </group>
  )
}
