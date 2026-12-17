import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { KonbiniAnnex } from './KonbiniAnnex'
import { Enterable } from './Enterable'
import { KonbiniInterior } from './KonbiniInterior'

// Konbini-local frame: 8 m wide (x) x 6 m deep (z), glowing shop front and open door at +z, floor at y = 0.
const W = 8
const D = 6
const WALL_H = 2.6
const SIGN_STRIPES = [
  { y: 2.82, c: P.bamboo },
  { y: 3.08, c: P.carrot },
  { y: 3.34, c: P.coatBlue },
] as const

/** Walk-in convenience store: shelves, coolers and a checkout inside; the roof and sign band lift away while you're in. */
export function Konbini() {
  const { x, z, rotY } = LAYOUT.konbini
  const A = D / 2 + 0.9 // apron offset in front of the door wall
  const outside = [
    { at: localToWorld(x, z, rotY, -2.6, A), r: 0.55 },
    { at: localToWorld(x, z, rotY, 2.6, A - 0.1), r: 0.35 },
    { at: localToWorld(x, z, rotY, 3.5, A + 0.2), r: 0.65 },
    { at: localToWorld(x, z, rotY, 4.3, A + 0.2), r: 0.4 },
  ]
  const roof = (
    <>
      {/* sign band across the top with three glowing stripes */}
      <Box size={[W, 1.1, 0.15]} pos={[0, 3.15, D / 2 + 0.05]} color={P.cream} />
      {SIGN_STRIPES.map((s) => (
        <Box key={s.y} size={[W - 0.1, 0.14, 0.04]} pos={[0, s.y, D / 2 + 0.14]} color={s.c} lit={1.5} />
      ))}
      {/* flat roof with snow */}
      <Box size={[W + 0.2, 0.18, D + 0.2]} pos={[0, WALL_H + 0.09, 0]} color={P.roof} />
      <Box size={[W + 0.1, 0.06, D + 0.1]} pos={[0, WALL_H + 0.21, 0]} color={P.snow} />
    </>
  )
  return (
    <>
      <Enterable
        id="konbini"
        x={x}
        z={z}
        rotY={rotY}
        W={W}
        D={D}
        wallH={WALL_H}
        wall={P.cream}
        trim={P.iron}
        plinth={P.stone}
        floor={P.stone}
        pane={P.coolLight}
        windows={{ front: [-2.7, 2.7], right: [-1.6, 1.6] }}
        flicker
        door="slide"
        roof={roof}
        interior={<KonbiniInterior x={x} z={z} rotY={rotY} />}
        annex={<KonbiniAnnex />}
      >
        {/* outside: bench, bin and a stack of snowy crates */}
        <Box size={[1.6, 0.08, 0.4]} pos={[-2.6, 0.45, A]} color={P.wood} receive />
        <Box size={[1.5, 0.03, 0.36]} pos={[-2.6, 0.5, A]} color={P.snow} />
        {[-3.2, -2.0].map((bx) => (
          <Box key={bx} size={[0.08, 0.45, 0.4]} pos={[bx, 0.22, A]} color={P.woodDark} />
        ))}
        <Cyl r={0.25} h={0.8} pos={[2.6, 0.4, A - 0.1]} color={P.teal} seg={10} />
        <Cyl r={0.27} h={0.06} pos={[2.6, 0.83, A - 0.1]} color={P.iron} seg={10} />
        <Box size={[0.7, 0.5, 0.7]} pos={[3.5, 0.25, A + 0.2]} color={P.wood} />
        <Box size={[0.62, 0.45, 0.62]} pos={[3.5, 0.72, A + 0.2]} color={P.woodDark} />
        <Box size={[0.66, 0.04, 0.66]} pos={[3.5, 0.97, A + 0.2]} color={P.snow} />
        <Box size={[0.7, 0.5, 0.7]} pos={[4.3, 0.25, A + 0.2]} color={P.woodDark} />
      </Enterable>
      {outside.map(({ at: [cx, cz], r }, i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </>
  )
}
