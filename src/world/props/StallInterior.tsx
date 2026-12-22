import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Cyl, Dots } from './parts'
import type { V3 } from './parts'

/**
 * Back rooms for the open-fronted booths (Winter Wonderland chalets and Nakamise yatai). Both are drawn in the stall's
 * local frame (front/counter at +z, back wall at -z) and sit behind the counter, so they read from the default camera
 * and, zoomed in, show the stock, the stove and the keeper's stool. Purely visual: the stall's own colliders cover them.
 */

export type ChaletKind = 'toys' | 'scarves' | 'sweets' | 'wine'
export type YataiKind = 'takoyaki' | 'yakitori' | 'taiyaki' | 'oden' | 'mochi' | 'fukubukuro'

const SHELF_Y = [0.62, 1.12, 1.62] as const
const SHELF_X = [-1.0, -0.5, 0, 0.5, 1.0] as const

/** Stock on the three back shelves, per chalet kind: colour of the boxes/jars lined along each shelf. */
const CHALET_STOCK: Record<ChaletKind, readonly [string, string, string]> = {
  toys: [P.teal, P.gold, P.dustyGreen],
  scarves: [P.tangerine, P.pink, P.coatGreen],
  sweets: [P.pink, P.cream, P.gold],
  wine: [P.clayDeep, P.woodDark, P.cream],
}

const EMBERS: V3[] = [
  [-0.12, 0.36, 0],
  [0.1, 0.36, 0.05],
  [0, 0.36, -0.1],
]

/** Chalet back room: three shelves of stock on the back wall, crates, a stove with a kettle, a stool and a hanging lamp. */
export function ChaletInterior({ kind }: { kind: ChaletKind }) {
  const stock = CHALET_STOCK[kind]
  return (
    <>
      {SHELF_Y.map((y, row) => (
        <group key={y}>
          <Box size={[2.7, 0.05, 0.24]} pos={[0, y, -0.74]} color={P.woodDark} />
          {SHELF_X.map((x, i) => (
            <Box
              key={x}
              size={[0.3, row === 2 ? 0.22 : 0.3, 0.2]}
              pos={[x + (i % 2 ? 0.04 : -0.04), y + (row === 2 ? 0.135 : 0.175), -0.74]}
              color={stock[(i + row) % 3] ?? P.cream}
            />
          ))}
        </group>
      ))}

      {/* stacked stock crates in the back corners, and a sack */}
      <Box size={[0.5, 0.4, 0.4]} pos={[-1.15, 0.3, -0.5]} color={P.wood} />
      <Box size={[0.46, 0.34, 0.36]} pos={[-1.12, 0.67, -0.5]} color={P.woodDark} />
      <Box size={[0.44, 0.34, 0.36]} pos={[1.15, 0.27, -0.52]} color={P.wood} />
      <Cyl r={0.17} h={0.4} pos={[0.78, 0.3, -0.55]} color={P.beige} seg={8} />

      {/* keeper's stool and a small stove with a kettle (a tangerine glow through the grate) */}
      <Cyl r={0.17} h={0.06} pos={[-0.45, 0.46, 0.1]} color={P.woodDark} seg={8} />
      <Cyl r={0.03} h={0.36} pos={[-0.45, 0.28, 0.1]} color={P.iron} seg={5} />
      <group position={[0.35, 0.1, -0.15]}>
        <Box size={[0.42, 0.34, 0.34]} pos={[0, 0.17, 0]} color={P.iron} />
        <Box size={[0.3, 0.03, 0.24]} pos={[0, 0.355, 0]} color={P.tangerine} lit={1.6} />
        <Cyl r={0.1} h={0.16} pos={[0, 0.46, 0]} color={P.clay} seg={8} />
        <Dots points={EMBERS} material={pencil(P.tangerine)} radius={0.03} />
      </group>

      {/* hanging lamp under the ridge: the room glows */}
      <Cyl r={0.01} h={0.4} pos={[0, 2.38, -0.3]} color={P.woodDark} seg={4} />
      <Box size={[0.2, 0.22, 0.2]} pos={[0, 2.1, -0.3]} color={P.warmLight} lit={1.9} />
    </>
  )
}

const YATAI_STOCK: Record<YataiKind, readonly [string, string]> = {
  takoyaki: [P.cream, P.carrot],
  yakitori: [P.cocoa, P.woodDark],
  taiyaki: [P.gold, P.pink],
  oden: [P.cream, P.coatMustard],
  mochi: [P.cream, P.bamboo],
  fukubukuro: [P.clay, P.sageMist],
}

/** Yatai back room: two shelves along the back wall, a charcoal brazier behind the counter, a stool and a utensil rail. */
export function YataiInterior({ kind }: { kind: YataiKind }) {
  const [a, b] = YATAI_STOCK[kind]
  return (
    <>
      {[0.95, 1.55].map((y, row) => (
        <group key={y}>
          <Box size={[2.4, 0.05, 0.22]} pos={[0, y, -0.72]} color={P.woodDark} />
          {[-0.9, -0.45, 0, 0.45, 0.9].map((x, i) => (
            <group key={x}>
              <Box size={[0.26, 0.2, 0.18]} pos={[x, y + 0.125, -0.72]} color={(i + row) % 2 ? a : b} />
              {row === 1 && i % 2 === 0 && <Cyl r={0.06} h={0.3} pos={[x + 0.14, y + 0.2, -0.72]} color={P.cream} seg={6} />}
            </group>
          ))}
        </group>
      ))}

      {/* utensil rail with a ladle and tongs */}
      <Cyl r={0.015} h={1.6} pos={[0, 2.0, -0.76]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={5} />
      {[-0.5, -0.1, 0.35, 0.7].map((x, i) => (
        <Box key={x} size={[0.04, 0.34 + (i % 2) * 0.08, 0.03]} pos={[x, 1.8, -0.74]} color={P.iron} />
      ))}

      {/* charcoal brazier behind the counter, with embers */}
      <Cyl r={0.26} h={0.3} pos={[0.55, 0.27, -0.25]} color={P.iron} seg={10} />
      <Cyl r={0.2} h={0.02} pos={[0.55, 0.43, -0.25]} color={P.tangerine} lit={2.0} seg={10} />

      {/* keeper's stool and a crate of stock */}
      <Cyl r={0.17} h={0.06} pos={[-0.7, 0.42, -0.1]} color={P.woodDark} seg={8} />
      <Cyl r={0.03} h={0.3} pos={[-0.7, 0.25, -0.1]} color={P.iron} seg={5} />
      <Box size={[0.5, 0.34, 0.4]} pos={[-1.0, 0.29, -0.5]} color={P.wood} />
    </>
  )
}
