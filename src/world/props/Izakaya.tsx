import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Chochin, Collide, Cyl, localToWorld } from './parts'
import type { V3 } from './parts'
import { Enterable } from './Enterable'
import { IzakayaInterior } from './IzakayaInterior'

type Shop = (typeof LAYOUT.izakayas)[number]

// Wall, noren and sign colours, picked by variant % 4.
const WALLS = [P.wood, P.cream, P.woodDark, P.stone] as const
const NORENS = [P.indigo, P.clay, P.plum, P.coatGreen] as const
const SIGNS = [P.gold, P.teal, P.pink, P.bamboo] as const

// Izakaya-local frame: front wall at z = +1.8, floor at y = 0, ~3.8 m wide (x) x 3.6 m deep (z).
const PITCH = 0.28

/** Low wooden stool for the pavement seats. */
function Stool({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Cyl r={0.2} h={0.1} pos={[0, 0.45, 0]} color={P.woodDark} seg={10} />
      <Cyl r={0.04} h={0.42} pos={[0, 0.21, 0]} color={P.iron} seg={5} />
    </group>
  )
}

/** Small barrel table with a snowy top. */
function BarrelTable({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Cyl r={0.3} h={0.8} pos={[0, 0.4, 0]} color={P.woodDark} seg={10} />
      <Cyl r={0.34} h={0.05} pos={[0, 0.83, 0]} color={P.wood} seg={10} />
      <Cyl r={0.3} h={0.03} pos={[0, 0.87, 0]} color={P.snow} seg={10} />
    </group>
  )
}

/** One Omoide-yokocho style bar: plaster/wood box, snowy tiled eave, lit shoji door under a noren. */
function Izakaya({ x, z, rotY, variant }: Shop) {
  const v = variant % 4
  const wall = WALLS[v] ?? P.wood
  const noren = NORENS[v] ?? P.indigo
  const sign = SIGNS[v] ?? P.gold
  // two rows of circles: the back half and the glass front (z = +1.8), so nobody stands inside the shopfront
  const colliders = [-0.6, 1.0].flatMap((lz) => [-1.3, 0, 1.3].map((lx) => ({ at: localToWorld(x, z, rotY, lx, lz), r: 0.8 })))
  // outside seating: two stools and the barrel table
  colliders.push(
    { at: localToWorld(x, z, rotY, -1.1, 2.6), r: 0.22 },
    { at: localToWorld(x, z, rotY, -0.4, 2.75), r: 0.22 },
    { at: localToWorld(x, z, rotY, 0.8, 2.7), r: 0.36 },
  )

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* floor and walls: front opening 2.6 m wide, pillars either side */}
      <Box size={[3.8, 0.12, 3.6]} pos={[0, 0.06, 0]} color={P.woodDark} receive />
      <Box size={[3.8, 3.4, 0.12]} pos={[0, 1.7, -1.74]} color={wall} />
      <Box size={[0.12, 3.4, 3.6]} pos={[-1.9, 1.7, 0]} color={wall} />
      <Box size={[0.12, 3.4, 3.6]} pos={[1.9, 1.7, 0]} color={wall} />
      <Box size={[0.6, 3.4, 0.12]} pos={[-1.6, 1.7, 1.74]} color={P.woodDark} />
      <Box size={[0.6, 3.4, 0.12]} pos={[1.6, 1.7, 1.74]} color={P.woodDark} />
      <Box size={[2.6, 1.1, 0.12]} pos={[0, 2.85, 1.74]} color={wall} />

      {/* sliding door: warm paper panes behind a wooden grid */}
      <Box size={[2.6, 2.2, 0.04]} pos={[0, 1.2, 1.74]} color={P.warmLight} lit={1.6} />
      {[-0.65, 0, 0.65].map((dx) => (
        <Box key={dx} size={[0.06, 2.2, 0.06]} pos={[dx, 1.2, 1.8]} color={P.woodDark} />
      ))}
      {[0.7, 1.6].map((dy) => (
        <Box key={dy} size={[2.6, 0.06, 0.06]} pos={[0, dy, 1.8]} color={P.woodDark} />
      ))}

      {/* indigo noren hung from a rod across the doorway */}
      <Cyl r={0.025} h={2.6} pos={[0, 2.28, 1.92]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={5} />
      {[-0.85, 0, 0.85].map((nx) => (
        <group key={nx}>
          <Box size={[0.78, 0.7, 0.03]} pos={[nx, 1.95, 1.92]} color={noren} kind="paper" />
          <Box size={[0.14, 0.14, 0.035]} pos={[nx, 1.95, 1.94]} color={P.beige} kind="paper" />
        </group>
      ))}

      {/* snowy tiled roof: two pitched slopes, a filler under them, and a fascia at the eave */}
      <Box size={[3.7, 0.6, 3.5]} pos={[0, 3.7, 0]} color={wall} />
      <Box size={[4.3, 0.14, 2.3]} pos={[0, 3.72, 1.05]} rot={[PITCH, 0, 0]} color={P.roof} />
      <Box size={[4.3, 0.14, 2.3]} pos={[0, 3.72, -1.05]} rot={[-PITCH, 0, 0]} color={P.roof} />
      <Box size={[4.2, 0.08, 2.2]} pos={[0, 3.83, 1.08]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[4.2, 0.08, 2.2]} pos={[0, 3.83, -1.08]} rot={[-PITCH, 0, 0]} color={P.snow} />
      <Box size={[4.2, 0.14, 0.1]} pos={[0, 3.36, 2.1]} color={P.woodDark} />

      {/* paper lanterns either side of the door */}
      <Chochin pos={[-1.55, 2.9, 2.1]} />
      <Chochin pos={[1.55, 2.9, 2.1]} />

      {/* vertical glowing signboard plank projecting from the front right */}
      <Box size={[0.06, 1.2, 0.5]} pos={[1.9, 2.1, 2.05]} color={sign} lit={1.8} />
      <Box size={[0.03, 0.9, 0.08]} pos={[1.94, 2.1, 2.05]} color={P.iron} />

      {/* outside seating */}
      <Stool pos={[-1.1, 0, 2.6]} />
      <Stool pos={[-0.4, 0, 2.75]} />
      <BarrelTable pos={[0.8, 0, 2.7]} />

      {colliders.map(({ at: [cx, cz], r }, i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </group>
  )
}

/** Walk-in flagship izakaya in the middle of Row A: parting indigo noren, hinoki counter, yakitori grill and sake shelves. */
function FlagshipIzakaya() {
  const { x, z, rotY } = LAYOUT.flagshipIzakaya
  const W = 7.6
  const D = 4.4
  const WALL_H = 2.8
  const roof = (
    <>
      {/* pitched tiled roof with snow */}
      <Box size={[W - 0.1, 0.55, D - 0.1]} pos={[0, WALL_H + 0.28, 0]} color={P.wood} />
      <Box size={[W + 0.5, 0.14, D * 0.62]} pos={[0, WALL_H + 0.34, D * 0.28]} rot={[PITCH, 0, 0]} color={P.roof} />
      <Box size={[W + 0.5, 0.14, D * 0.62]} pos={[0, WALL_H + 0.34, -D * 0.28]} rot={[-PITCH, 0, 0]} color={P.roof} />
      <Box size={[W + 0.35, 0.08, D * 0.58]} pos={[0, WALL_H + 0.45, D * 0.29]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.35, 0.08, D * 0.58]} pos={[0, WALL_H + 0.45, -D * 0.29]} rot={[-PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.4, 0.14, 0.12]} pos={[0, WALL_H - 0.04, D / 2 + 0.32]} color={P.woodDark} />
      {/* warm glowing roof signboard */}
      <Box size={[2.2, 0.55, 0.1]} pos={[0, WALL_H + 0.62, D / 2 + 0.1]} color={P.woodDark} />
      <Box size={[2.0, 0.4, 0.12]} pos={[0, WALL_H + 0.62, D / 2 + 0.12]} color={P.gold} lit={1.8} />
      {/* paper lanterns flanking the doorway + vertical signboard (in roof so they lift away cleanly when cut away) */}
      <Chochin pos={[-1.45, 2.3, D / 2 + 0.32]} />
      <Chochin pos={[1.45, 2.3, D / 2 + 0.32]} />
      <Box size={[0.06, 1.2, 0.46]} pos={[W / 2 + 0.02, 2.0, D / 2 + 0.25]} color={P.tangerine} lit={1.9} />
      <Box size={[0.03, 0.9, 0.08]} pos={[W / 2 + 0.06, 2.0, D / 2 + 0.25]} color={P.iron} />
    </>
  )
  return (
    <Enterable
      x={x}
      z={z}
      rotY={rotY}
      W={W}
      D={D}
      wallH={WALL_H}
      doorW={2.0}
      wall={P.wood}
      trim={P.woodDark}
      plinth={P.stoneShade}
      floor={P.floorWood}
      windows={{ front: [-2.4, 2.4] }}
      flicker
      door="noren"
      doorColor={P.indigo}
      roof={roof}
      interior={<IzakayaInterior x={x} z={z} rotY={rotY} />}
    />
  )
}

/** Izakaya row from LAYOUT.izakayas plus the walk-in flagship izakaya. */
export function Izakayas() {
  return (
    <>
      <FlagshipIzakaya />
      {LAYOUT.izakayas.map((shop, i) => (
        <Izakaya key={i} {...shop} />
      ))}
    </>
  )
}
