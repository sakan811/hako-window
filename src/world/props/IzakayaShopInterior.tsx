import { P } from '../core/palette'
import { Box, Chochin, Cyl } from './parts'
import { LocalColliders } from './Enterable'

// Row-shop izakaya local frame (see Izakaya.tsx): footprint 4.0 x 3.6 (x +-2.0, z +-1.8), door in the +z wall at x = 0.
// Everything tall hugs the back (-z) wall and stays under 2.3 m; the camera side (+x / +z) stays open.
const SHOP_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // counter along the back wall, x -1.7..0.5 at z = -1.2
  ...[-1.6, -1.1, -0.6, -0.1, 0.4].map((lx) => [lx, -1.22, 0.28] as const),
  // sake barrel in the back-right corner
  [1.4, -1.2, 0.34],
  // the counter stool
  [-0.9, -0.5, 0.2],
]

const BOTTLES = [P.pine, P.indigo, P.cream, P.redDeep, P.gold, P.teal] as const

/** Walk-in shop interior: hinoki counter, a stool, a two-tier bottle shelf, a lit lantern and a sake barrel. */
export function IzakayaShopInterior({ x, z, rotY, variant }: { x: number; z: number; rotY: number; variant: number }) {
  return (
    <>
      <LocalColliders x={x} z={z} rotY={rotY} list={SHOP_COLLIDERS} />

      {/* counter with a lacquered top and a little grill tray */}
      <Box size={[2.3, 0.86, 0.5]} pos={[-0.6, 0.49, -1.22]} color={P.wood} receive />
      <Box size={[2.4, 0.06, 0.6]} pos={[-0.6, 0.95, -1.22]} color={P.woodDark} />
      <Box size={[0.7, 0.06, 0.3]} pos={[-1.2, 1.01, -1.22]} color={P.iron} />
      <Box size={[0.55, 0.02, 0.2]} pos={[-1.2, 1.05, -1.22]} color={P.tangerine} lit={1.7} />
      {[0.1, 0.4].map((cx, i) => (
        <Cyl key={cx} r={0.06} h={0.1} pos={[cx, 1.03, -1.15]} color={i ? P.tangerine : P.cream} seg={8} />
      ))}

      {/* bottle shelf on the back wall */}
      {[1.35, 1.8].map((sy, row) => (
        <group key={sy}>
          <Box size={[2.8, 0.05, 0.22]} pos={[-0.1, sy, -1.6]} color={P.woodDark} />
          {Array.from({ length: 8 }, (_, i) => (
            <Box key={i} size={[0.1, 0.3, 0.1]} pos={[-1.3 + i * 0.36 + row * 0.1, sy + 0.17, -1.6]} color={BOTTLES[(i + row + variant) % BOTTLES.length] ?? P.pine} />
          ))}
        </group>
      ))}

      {/* a woven rug before the counter */}
      <Box size={[1.7, 0.02, 1.1]} pos={[0.2, 0.08, 0.5]} color={P.indigo} receive />
      <Box size={[1.4, 0.02, 0.8]} pos={[0.2, 0.1, 0.5]} color={P.cream} />
      <Box size={[0.6, 0.02, 0.4]} pos={[0.2, 0.12, 0.5]} color={P.vermilion} />

      {/* counter stool */}
      <Cyl r={0.2} h={0.1} pos={[-0.9, 0.5, -0.5]} color={P.woodDark} seg={10} />
      <Cyl r={0.04} h={0.44} pos={[-0.9, 0.23, -0.5]} color={P.iron} seg={5} />

      {/* sake barrel */}
      <Cyl r={0.34} h={0.7} pos={[1.4, 0.4, -1.2]} color={P.wood} seg={12} />
      <Cyl r={0.35} h={0.05} pos={[1.4, 0.55, -1.2]} color={P.woodDark} seg={12} />
      <Cyl r={0.35} h={0.05} pos={[1.4, 0.2, -1.2]} color={P.woodDark} seg={12} />

      {/* a lantern hung over the counter lights the room */}
      <Chochin pos={[-0.4, 2.2, -0.7]} />
    </>
  )
}
