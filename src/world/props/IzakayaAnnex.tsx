import { P } from '../core/palette'
import { Box, Cyl } from './parts'
import { AnnexRoom } from './Annex'

const CUSHIONS = [P.clay, P.indigo, P.tangerine, P.clayLight] as const

/** The flagship izakaya's tatami room, beside the left wall (local x -8.3..-3.95): a raised mat floor, a low table, zabuton cushions and an alcove. */
export function IzakayaAnnex() {
  return (
    <AnnexRoom x0={-8.3} x1={-3.95} z0={-2.2} z1={2.2} floor={P.woodDark} wall={P.wood} trim={P.woodDark} open={['x1']}>
      {/* raised tatami platform with a dark border */}
      <Box size={[3.6, 0.14, 3.7]} pos={[-6.2, 0.13, 0]} color={P.woodDark} receive />
      <Box size={[3.4, 0.05, 3.5]} pos={[-6.2, 0.22, 0]} color={P.bamboo} receive />
      <Box size={[0.04, 0.02, 3.5]} pos={[-6.2, 0.25, 0]} color={P.pineLight} />
      <Box size={[3.4, 0.02, 0.04]} pos={[-6.2, 0.25, -0.9]} color={P.pineLight} />
      <Box size={[3.4, 0.02, 0.04]} pos={[-6.2, 0.25, 0.9]} color={P.pineLight} />

      {/* the low table: lacquered top, a teapot, cups and a sake flask */}
      <Box size={[1.5, 0.08, 0.9]} pos={[-6.2, 0.5, 0]} color={P.redDeep} receive />
      {[-0.6, 0.6].flatMap((dx) => [-0.32, 0.32].map((dz) => <Box key={`${dx}${dz}`} size={[0.1, 0.26, 0.1]} pos={[-6.2 + dx, 0.36, dz]} color={P.woodDark} />))}
      <Cyl r={0.13} h={0.16} pos={[-6.5, 0.62, -0.1]} color={P.teal} seg={10} />
      <Cyl r={0.06} h={0.18} pos={[-5.9, 0.63, 0.2]} color={P.cream} seg={8} />
      {[-0.15, 0.25].map((dz) => (
        <Cyl key={dz} r={0.06} h={0.06} pos={[-6.2, 0.58, dz]} color={P.snow} seg={8} />
      ))}

      {/* four zabuton cushions round the table */}
      {(
        [
          [-6.2, -1.0, 0],
          [-6.2, 1.0, 0],
          [-7.3, 0, Math.PI / 2],
          [-5.1, 0, Math.PI / 2],
        ] as const
      ).map(([cx, cz, ry], i) => (
        <Box key={i} size={[0.62, 0.09, 0.62]} pos={[cx, 0.3, cz]} rot={[0, ry + 0.1 * i, 0]} color={CUSHIONS[i]!} />
      ))}

      {/* a tokonoma alcove in the back-left corner: hanging scroll, a vase of pine and a glowing paper lantern */}
      <Box size={[1.3, 0.12, 0.7]} pos={[-7.6, 0.2, -1.8]} color={P.woodDark} />
      <Box size={[0.55, 1.3, 0.04]} pos={[-7.6, 1.15, -2.05]} color={P.cream} />
      <Box size={[0.64, 0.05, 0.06]} pos={[-7.6, 1.82, -2.05]} color={P.woodDark} />
      <Cyl r={0.1} h={0.3} pos={[-7.35, 0.4, -1.8]} color={P.indigo} seg={8} />
      <Cyl r={0.2} h={0.4} pos={[-7.35, 0.75, -1.8]} color={P.pine} seg={7} />
      <Cyl r={0.2} h={0.34} pos={[-4.4, 0.95, -1.6]} color={P.warmLight} lit={2} seg={10} />
      <Box size={[0.04, 1.4, 0.04]} pos={[-4.4, 1.9, -1.6]} color={P.iron} />

      {/* a sliding shoji screen closing the room off from the alley side */}
      <Box size={[0.08, 1.7, 2.2]} pos={[-8.1, 1.0, 0.9]} color={P.woodDark} />
      <Box size={[0.04, 1.5, 1.9]} pos={[-8.1, 1.0, 0.9]} color={P.cream} lit={0.8} />
    </AnnexRoom>
  )
}
