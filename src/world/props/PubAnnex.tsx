import { P } from '../core/palette'
import { Box, Cyl } from './parts'
import { AnnexRoom } from './Annex'

/** The pub's kitchen and cellar, beside the left wall (pub-local x -9.2..-4.15): a range, a prep table, barrels, a bottle rack and the pub cat's basket. */
export function PubAnnex() {
  return (
    <AnnexRoom x0={-9.2} x1={-4.15} z0={-3} z1={3} floor={P.stone} wall={P.cream} trim={P.woodDark} open={['x1']}>
      {/* cast-iron range against the back wall, with a pot, a kettle and a glowing firebox */}
      <Box size={[1.6, 0.9, 0.75]} pos={[-5.6, 0.51, -2.45]} color={P.iron} />
      <Box size={[1.7, 0.06, 0.85]} pos={[-5.6, 0.99, -2.45]} color={P.woodDark} />
      <Box size={[0.5, 0.3, 0.04]} pos={[-5.9, 0.4, -2.05]} color={P.ember} lit={2.2} />
      <Cyl r={0.26} h={0.3} pos={[-5.95, 1.17, -2.45]} color={P.iron} seg={10} />
      <Cyl r={0.2} h={0.26} pos={[-5.3, 1.15, -2.45]} color={P.stoneShade} seg={10} />
      <Box size={[0.24, 1.4, 0.24]} pos={[-5.2, 1.7, -2.75]} color={P.iron} />

      {/* a rail of hanging copper pans on the back wall */}
      <Box size={[2.6, 0.05, 0.05]} pos={[-7.4, 1.55, -2.85]} color={P.iron} />
      {[-8.4, -7.8, -7.2, -6.6].map((px, i) => (
        <Cyl key={px} r={0.2 - (i % 2) * 0.03} h={0.04} pos={[px, 1.3, -2.8]} rot={[Math.PI / 2, 0, 0]} color={P.carrot} seg={10} />
      ))}

      {/* prep table with a chopping board, a bowl and a loaf */}
      <Box size={[1.7, 0.1, 0.8]} pos={[-7.3, 0.93, -0.9]} color={P.wood} receive />
      {[-0.7, 0.7].flatMap((dx) => [-0.3, 0.3].map((dz) => <Box key={`${dx}${dz}`} size={[0.1, 0.87, 0.1]} pos={[-7.3 + dx, 0.5, -0.9 + dz]} color={P.woodDark} />))}
      <Box size={[0.6, 0.04, 0.4]} pos={[-7.6, 1.0, -0.9]} color={P.kraft} />
      <Cyl r={0.2} h={0.14} pos={[-6.85, 1.06, -0.8]} color={P.cream} seg={10} />
      <Box size={[0.4, 0.14, 0.18]} pos={[-7.25, 1.1, -0.9]} color={P.carrot} />

      {/* cellar corner: three barrels, a keg rack, a trapdoor and a stack of crates */}
      {[
        [-8.5, 1.5],
        [-7.75, 2.1],
        [-8.6, 2.3],
      ].map(([bx = 0, bz = 0]) => (
        <group key={`${bx}${bz}`}>
          <Cyl r={0.4} h={0.85} pos={[bx, 0.48, bz]} color={P.wood} seg={12} />
          <Cyl r={0.42} h={0.06} pos={[bx, 0.25, bz]} color={P.iron} seg={12} />
          <Cyl r={0.42} h={0.06} pos={[bx, 0.72, bz]} color={P.iron} seg={12} />
        </group>
      ))}
      <Box size={[1.1, 0.06, 1.0]} pos={[-6.3, 0.09, 1.5]} color={P.woodDark} />
      <Cyl r={0.08} h={0.04} pos={[-6.3, 0.14, 1.5]} color={P.gold} seg={8} />
      <Box size={[0.6, 0.5, 0.6]} pos={[-5.0, 0.31, 2.4]} color={P.kraft} />
      <Box size={[0.55, 0.45, 0.55]} pos={[-5.05, 0.78, 2.4]} color={P.wood} />
      <Box size={[0.58, 0.45, 0.58]} pos={[-5.7, 0.29, 2.5]} color={P.wood} />

      {/* bottle rack on the left wall */}
      <Box size={[0.22, 1.5, 1.8]} pos={[-9.0, 0.81, 0.2]} color={P.woodDark} />
      {[0.5, 1.0, 1.45].flatMap((y) =>
        [-0.55, -0.15, 0.25, 0.65].map((dz, i) => <Box key={`${y}${dz}`} size={[0.14, 0.14, 0.14]} pos={[-8.85, y + 0.06, 0.2 + dz]} color={[P.pine, P.redDeep, P.gold, P.teal][i % 4]!} />),
      )}

      {/* the pub cat's basket */}
      <Cyl r={0.38} h={0.16} pos={[-4.8, 0.14, -1.3]} color={P.kraft} seg={12} />
      <Cyl r={0.3} h={0.1} pos={[-4.8, 0.2, -1.3]} color={P.clay} seg={12} />
      <Cyl r={0.2} h={0.12} pos={[-4.8, 0.3, -1.3]} color={P.fur} seg={10} />

      {/* a warm hanging lamp over the table */}
      <Box size={[0.04, 0.7, 0.04]} pos={[-7.3, 2.3, -0.9]} color={P.iron} />
      <Cyl r={0.2} h={0.24} pos={[-7.3, 1.85, -0.9]} color={P.warmLight} lit={2} seg={10} />
      {/* a staff table set for supper with stools, a deck of cards and a pie, a dartboard and a basket of firewood */}
      <Cyl r={0.5} h={0.07} pos={[-6.2, 0.75, 0.3]} color={P.wood} seg={14} />
      <Cyl r={0.06} h={0.7} pos={[-6.2, 0.38, 0.3]} color={P.woodDark} seg={6} />
      {[[-6.9, 0.3], [-5.5, 0.4], [-6.2, 1.0]].map(([sx = 0, sz = 0]) => (
        <group key={`${sx}${sz}`}>
          <Cyl r={0.2} h={0.06} pos={[sx, 0.5, sz]} color={P.woodDark} seg={8} />
          <Cyl r={0.04} h={0.46} pos={[sx, 0.25, sz]} color={P.woodDark} seg={6} />
        </group>
      ))}
      <Cyl r={0.2} h={0.1} pos={[-6.2, 0.84, 0.3]} color={P.kraft} seg={10} />
      <Box size={[0.14, 0.02, 0.1]} pos={[-6.5, 0.8, 0.5]} color={P.cream} rot={[0, 0.3, 0]} />
      <Box size={[0.14, 0.02, 0.1]} pos={[-6.4, 0.81, 0.55]} color={P.red} rot={[0, -0.2, 0]} />
      <Cyl r={0.3} h={0.04} pos={[-9.05, 1.4, -1.8]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={16} />
      <Cyl r={0.2} h={0.05} pos={[-9.0, 1.4, -1.8]} rot={[0, 0, Math.PI / 2]} color={P.red} seg={16} />
      <Cyl r={0.06} h={0.06} pos={[-8.95, 1.4, -1.8]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={8} />
      <Cyl r={0.3} h={0.35} pos={[-4.7, 0.2, 1.2]} color={P.kraft} seg={10} />
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} r={0.06} h={0.6} pos={[-4.8 + i * 0.1, 0.5, 1.2]} rot={[0.2, 0, i * 0.3]} color={P.wood} seg={6} />
      ))}
      {/* drying herbs and a string of onions from the beam, and a sack of potatoes */}
      <Box size={[1.6, 0.05, 0.05]} pos={[-4.7, 1.8, -2.0]} color={P.woodDark} />
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} r={0.07} h={0.3} pos={[-5.2 + i * 0.35, 1.6, -2.0]} color={[P.pineLight, P.tangerine, P.pine, P.beige][i]!} seg={6} />
      ))}
      <Cyl r={0.3} h={0.5} pos={[-9.0, 0.3, -2.5]} color={P.kraft} seg={10} />
    </AnnexRoom>
  )
}
