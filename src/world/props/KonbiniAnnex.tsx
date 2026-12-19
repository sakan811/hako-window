import { P } from '../core/palette'
import { Box, Cyl } from './parts'
import { AnnexRoom } from './Annex'

const CARTONS = [P.kraft, P.carrot, P.teal, P.cream, P.tangerine, P.sage] as const

/** The konbini's stockroom, beside the left wall (konbini-local x -9.2..-4.15): shelving of cartons, a pallet, a cooler and the staff corner. */
export function KonbiniAnnex() {
  return (
    <AnnexRoom x0={-9.2} x1={-4.15} z0={-3} z1={3} floor={P.stone} wall={P.coolLight} trim={P.iron} open={['x1']}>
      {/* steel shelving along the back wall, three tiers of cartons */}
      <Box size={[4.4, 0.06, 0.7]} pos={[-6.9, 0.45, -2.5]} color={P.iron} />
      <Box size={[4.4, 0.06, 0.7]} pos={[-6.9, 0.95, -2.5]} color={P.iron} />
      <Box size={[4.4, 0.06, 0.7]} pos={[-6.9, 1.45, -2.5]} color={P.iron} />
      {[-9.0, -4.8].map((px) => (
        <Box key={px} size={[0.08, 1.5, 0.7]} pos={[px, 0.8, -2.5]} color={P.iron} />
      ))}
      {[0.5, 1.0, 1.5].flatMap((y, row) =>
        Array.from({ length: 6 }, (_, i) => (
          <Box key={`${row}${i}`} size={[0.55, 0.36, 0.5]} pos={[-8.5 + i * 0.72, y + 0.21, -2.5]} color={CARTONS[(i + row * 2) % CARTONS.length]!} />
        )),
      )}

      {/* pallet with a stack of boxes and a hand trolley */}
      <Box size={[1.2, 0.12, 1.0]} pos={[-6.9, 0.12, 0.9]} color={P.wood} receive />
      <Box size={[1.0, 0.5, 0.8]} pos={[-6.9, 0.43, 0.9]} color={P.kraft} />
      <Box size={[0.9, 0.45, 0.7]} pos={[-6.9, 0.9, 0.9]} color={P.carrot} />
      <Box size={[0.9, 0.04, 0.9]} pos={[-6.9, 1.16, 0.9]} color={P.snow} />
      <Box size={[0.08, 1.2, 0.5]} pos={[-5.2, 0.7, 0.6]} color={P.iron} rot={[0, 0, -0.12]} />
      <Box size={[0.5, 0.05, 0.5]} pos={[-5.0, 0.1, 0.6]} color={P.iron} />

      {/* the drinks cooler against the left wall, with a glowing door */}
      <Box size={[0.8, 1.7, 1.4]} pos={[-8.8, 0.91, 1.7]} color={P.coolLight} />
      <Box size={[0.04, 1.4, 1.1]} pos={[-8.38, 1.0, 1.7]} color={P.teal} lit={0.9} />

      {/* staff corner: a small table with a kettle and onigiri, and a noticeboard */}
      <Box size={[1.1, 0.08, 0.7]} pos={[-5.5, 0.72, 2.3]} color={P.wood} receive />
      {[-0.45, 0.45].map((dx) => (
        <Box key={dx} size={[0.08, 0.66, 0.08]} pos={[-5.5 + dx, 0.39, 2.3]} color={P.woodDark} />
      ))}
      <Cyl r={0.16} h={0.22} pos={[-5.8, 0.87, 2.3]} color={P.iron} seg={10} />
      <Box size={[0.2, 0.16, 0.2]} pos={[-5.3, 0.84, 2.3]} color={P.snow} rot={[0, 0.5, 0]} />
      <Box size={[0.2, 0.16, 0.2]} pos={[-5.05, 0.84, 2.35]} color={P.snow} rot={[0, -0.3, 0]} />
      <Box size={[1.3, 0.85, 0.05]} pos={[-4.9, 1.4, 2.95]} color={P.kraft} />
      {[-0.4, 0, 0.4].map((dx, i) => (
        <Box key={dx} size={[0.3, 0.38, 0.02]} pos={[-4.9 + dx, 1.42, 2.9]} color={[P.cream, P.tangerine, P.teaGreen][i]!} />
      ))}

      {/* mop and bucket, and a cold fluorescent tube */}
      <Cyl r={0.2} h={0.3} pos={[-9.0, 0.21, -1.0]} color={P.teal} seg={10} />
      <Box size={[0.05, 1.5, 0.05]} pos={[-9.0, 0.85, -1.0]} color={P.woodDark} rot={[0, 0, 0.1]} />
      <Box size={[1.6, 0.06, 0.12]} pos={[-6.9, 2.4, 0.2]} color={P.coolLight} lit={2.1} />
      {/* a free-standing snack aisle with boxed biscuits, a rice-sack stack and a shipping label printer */}
      <Box size={[0.5, 1.3, 2.0]} pos={[-7.4, 0.7, 1.6]} color={P.iron} />
      {[0.4, 0.8, 1.2].flatMap((y, row) =>
        [0.9, 1.5, 2.1].map((z, i) => <Box key={`${y}${z}`} size={[0.4, 0.22, 0.38]} pos={[-7.4, y + 0.1, z - 0.3]} color={CARTONS[(i + row) % CARTONS.length]!} />),
      )}
      {[0, 1].map((i) => (
        <Cyl key={i} r={0.3} h={0.6} pos={[-5.7 + i * 0.65, 0.36, -1.6]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={10} />
      ))}
      <Cyl r={0.3} h={0.6} pos={[-5.4, 0.96, -1.6]} rot={[0, 0, Math.PI / 2]} color={P.beige} seg={10} />
      <Box size={[0.7, 0.9, 0.5]} pos={[-4.8, 0.48, -0.4]} color={P.woodDark} />
      <Box size={[0.4, 0.18, 0.3]} pos={[-4.8, 1.02, -0.4]} color={P.cream} />
      <Box size={[0.3, 0.04, 0.2]} pos={[-4.8, 1.14, -0.2]} color={P.snow} />
      {/* staff lockers, a wall clock and a ladder */}
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.5, 1.3, 0.4]} pos={[-8.7 + i * 0.55, 0.7, -0.2]} color={[P.teal, P.coolLight, P.teal][i]!} />
      ))}
      <Cyl r={0.22} h={0.05} pos={[-8.2, 1.6, -0.2]} rot={[Math.PI / 2, 0, 0]} color={P.cream} seg={14} />
      <Box size={[0.06, 1.7, 0.4]} pos={[-5.0, 0.9, 1.2]} color={P.woodDark} rot={[0.12, 0, 0]} />
      <Box size={[0.06, 1.7, 0.4]} pos={[-4.7, 0.9, 1.2]} color={P.woodDark} rot={[0.12, 0, 0]} />
      {[0.4, 0.8, 1.2].map((y) => <Box key={y} size={[0.4, 0.04, 0.06]} pos={[-4.85, y, 1.2]} color={P.wood} />)}
      {/* the fluorescent tube hangs from two chains */}
      {[-7.6, -6.2].map((cx) => <Box key={cx} size={[0.03, 0.6, 0.03]} pos={[cx, 2.7, 0.2]} color={P.iron} />)}
    </AnnexRoom>
  )
}
