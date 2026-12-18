import { IzakayaAnnex } from './IzakayaAnnex'
import { IzakayaShopAnnex } from './MoreAnnexes'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Chochin, Collide, Cyl, localToWorld } from './parts'
import type { V3 } from './parts'
import { Enterable } from './Enterable'
import { useRabbit } from '../core/rabbit'
import { IzakayaInterior } from './IzakayaInterior'
import { IzakayaShopInterior } from './IzakayaShopInterior'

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

/** One Omoide-yokocho style bar, now walk-in: a small cut-away shopfront with a counter, stool and bottle shelf inside. */
function Izakaya({ x, z, rotY, variant, index }: Shop & { index: number }) {
  const here = useRabbit((s) => s.inside === `izakaya-${index}`)
  const v = variant % 4
  const wall = WALLS[v] ?? P.wood
  const noren = NORENS[v] ?? P.indigo
  const sign = SIGNS[v] ?? P.gold
  const W = 4.0
  const D = 3.6
  const WALL_H = 3.0
  // outside seating sits to the left of the door so the doorway stays clear: one stool and the barrel table
  const outside = [
    { at: localToWorld(x, z, rotY, -1.6, 2.8), r: 0.22 },
    { at: localToWorld(x, z, rotY, 1.7, 2.9), r: 0.36 },
  ]

  const roof = (
    <>
      {/* snowy tiled roof: two pitched slopes, a filler under them, and a fascia at the eave */}
      <Box size={[W - 0.1, 0.6, D - 0.1]} pos={[0, WALL_H + 0.3, 0]} color={wall} />
      <Box size={[W + 0.5, 0.14, 2.3]} pos={[0, WALL_H + 0.32, 1.05]} rot={[PITCH, 0, 0]} color={P.roof} />
      <Box size={[W + 0.5, 0.14, 2.3]} pos={[0, WALL_H + 0.32, -1.05]} rot={[-PITCH, 0, 0]} color={P.roof} />
      <Box size={[W + 0.4, 0.08, 2.2]} pos={[0, WALL_H + 0.43, 1.08]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.4, 0.08, 2.2]} pos={[0, WALL_H + 0.43, -1.08]} rot={[-PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.4, 0.14, 0.1]} pos={[0, WALL_H - 0.04, D / 2 + 0.3]} color={P.woodDark} />
      {/* paper lanterns either side of the door */}
      <Chochin pos={[-1.5, 2.45, D / 2 + 0.3]} />
      <Chochin pos={[1.5, 2.45, D / 2 + 0.3]} />
      {/* vertical glowing signboard plank projecting from the front right */}
      <Box size={[0.06, 1.2, 0.5]} pos={[W / 2 + 0.02, 2.0, D / 2 + 0.25]} color={sign} lit={1.8} />
      <Box size={[0.03, 0.9, 0.08]} pos={[W / 2 + 0.06, 2.0, D / 2 + 0.25]} color={P.iron} />
    </>
  )

  return (
    <Enterable
      id={`izakaya-${index}`}
      x={x}
      z={z}
      rotY={rotY}
      W={W}
      D={D}
      wallH={WALL_H}
      doorW={2.0}
      wall={wall}
      trim={P.woodDark}
      plinth={P.stoneShade}
      floor={P.floorWood}
      windows={{ left: [0], right: [0] }}
      flicker
      door="noren"
      doorColor={noren}
      roof={roof}
      interior={<IzakayaShopInterior x={x} z={z} rotY={rotY} variant={variant} />}
      annex={<IzakayaShopAnnex variant={variant} />}
    >
      {/* outside seating */}
      {!here && <Stool pos={[-1.6, 0, 2.8]} />}
      {!here && <BarrelTable pos={[1.7, 0, 2.9]} />}
      {outside.map(({ at: [cx, cz], r }, i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </Enterable>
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
      id="flagshipIzakaya"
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
      annex={<IzakayaAnnex />}
    />
  )
}

/** Izakaya row from LAYOUT.izakayas plus the walk-in flagship izakaya. */
export function Izakayas() {
  return (
    <>
      <FlagshipIzakaya />
      {LAYOUT.izakayas.map((shop, i) => (
        <Izakaya key={i} index={i} {...shop} />
      ))}
    </>
  )
}
