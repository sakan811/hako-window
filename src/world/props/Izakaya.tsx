import { useMemo } from 'react'
import { IzakayaAnnex } from './IzakayaAnnex'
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

const WALL_T = 0.3
const DOOR_H = 2.3
const WALL_R = 0.3

function wallChain(ax: number, az: number, bx: number, bz: number, maxStep = 0.7): [number, number][] {
  const len = Math.hypot(bx - ax, bz - az)
  const n = Math.max(1, Math.ceil(len / maxStep))
  return Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n])
}

/** One Omoide-yokocho style bar as a closed exterior storefront box (the flagship izakaya is the enterable one). */
function Izakaya({ x, z, rotY, variant }: Shop) {
  const v = variant % 4
  const wall = WALLS[v] ?? P.wood
  const noren = NORENS[v] ?? P.indigo
  const sign = SIGNS[v] ?? P.gold
  const W = 4.0
  const D = 3.6
  const WALL_H = 3.0
  const halfW = W / 2
  const halfD = D / 2
  const doorW = 2.0
  const pw = (doorW - 0.14) / 3

  const colliders = useMemo(() => {
    const local = [
      ...wallChain(-halfW, -halfD, halfW, -halfD),
      ...wallChain(-halfW, -halfD, -halfW, halfD),
      ...wallChain(halfW, -halfD, halfW, halfD),
      ...wallChain(-halfW, halfD, halfW, halfD),
    ]
    const seen = new Set<string>()
    return local
      .map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
      .filter(([wx, wz]) => {
        const k = `${wx.toFixed(2)},${wz.toFixed(2)}`
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
  }, [x, z, rotY, halfW, halfD])

  // outside seating sits to the left of the door so the doorway stays clear: one stool and the barrel table
  const outside = [
    { at: localToWorld(x, z, rotY, -1.6, 2.8), r: 0.22 },
    { at: localToWorld(x, z, rotY, 1.7, 2.9), r: 0.36 },
  ]

  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* doorstep and main solid box */}
        <Box size={[doorW + 0.5, 0.08, 0.6]} pos={[0, 0.04, halfD + 0.4]} color={P.stone} receive />
        <Box size={[W, WALL_H, D]} pos={[0, WALL_H / 2, 0]} color={wall} receive />
        <Box size={[W + 0.08, 0.4, D + 0.08]} pos={[0, 0.2, 0]} color={P.stoneShade} />
        <Box size={[W + 0.08, 0.16, D + 0.08]} pos={[0, WALL_H - 0.08, 0]} color={P.woodDark} />

        {/* corner posts */}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <Box key={`${sx}${sz}`} size={[0.4, WALL_H + 0.06, 0.4]} pos={[sx * halfW, (WALL_H + 0.06) / 2, sz * halfD]} color={P.woodDark} />
          )),
        )}

        {/* warm doorway recess and parting noren curtain */}
        <Box size={[doorW, DOOR_H, 0.08]} pos={[0, DOOR_H / 2, halfD + 0.02]} color={P.warmLight} lit={0.95} />
        <Box size={[doorW + 0.4, 0.22, WALL_T + 0.12]} pos={[0, DOOR_H + 0.11, halfD]} color={P.woodDark} />
        <Box size={[0.16, DOOR_H, WALL_T + 0.1]} pos={[-doorW / 2, DOOR_H / 2, halfD]} color={P.woodDark} />
        <Box size={[0.16, DOOR_H, WALL_T + 0.1]} pos={[doorW / 2, DOOR_H / 2, halfD]} color={P.woodDark} />
        <group position={[0, DOOR_H - 0.04, halfD + WALL_T / 2 + 0.08]}>
          <Cyl r={0.025} h={doorW + 0.2} pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={6} />
          {[-(pw + 0.04), 0, pw + 0.04].map((ox) => (
            <group key={ox} position={[ox, 0, 0]}>
              <Box size={[pw, 0.72, 0.03]} pos={[0, -0.36, 0]} color={noren} kind="paper" />
              <Box size={[0.14, 0.14, 0.036]} pos={[0, -0.36, 0.01]} color={P.cream} />
            </group>
          ))}
        </group>

        {/* side windows */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * halfW, 1.75, 0]} rotation={[0, (side * Math.PI) / 2, 0]}>
            <Box size={[1.3, 1.2, WALL_T + 0.1]} pos={[0, 0, 0]} color={P.woodDark} />
            <Box size={[1.05, 0.95, WALL_T + 0.14]} pos={[0, 0, 0]} color={P.warmLight} lit={1.35} />
            <Box size={[0.07, 0.95, WALL_T + 0.18]} pos={[0, 0, 0]} color={P.woodDark} />
            <Box size={[1.05, 0.07, WALL_T + 0.18]} pos={[0, 0, 0]} color={P.woodDark} />
            <Box size={[1.5, 0.1, 0.34]} pos={[0, -0.65, WALL_T / 2 + 0.1]} color={P.snow} />
          </group>
        ))}

        {/* snowy tiled roof: two pitched slopes, a filler under them, and a fascia at the eave */}
        <Box size={[W - 0.1, 0.6, D - 0.1]} pos={[0, WALL_H + 0.3, 0]} color={wall} />
        <Box size={[W + 0.5, 0.14, 2.3]} pos={[0, WALL_H + 0.32, 1.05]} rot={[PITCH, 0, 0]} color={P.roof} />
        <Box size={[W + 0.5, 0.14, 2.3]} pos={[0, WALL_H + 0.32, -1.05]} rot={[-PITCH, 0, 0]} color={P.roof} />
        <Box size={[W + 0.4, 0.08, 2.2]} pos={[0, WALL_H + 0.43, 1.08]} rot={[PITCH, 0, 0]} color={P.snow} />
        <Box size={[W + 0.4, 0.08, 2.2]} pos={[0, WALL_H + 0.43, -1.08]} rot={[-PITCH, 0, 0]} color={P.snow} />
        <Box size={[W + 0.4, 0.14, 0.1]} pos={[0, WALL_H - 0.04, halfD + 0.3]} color={P.woodDark} />

        {/* paper lanterns either side of the door */}
        <Chochin pos={[-1.5, 2.45, halfD + 0.3]} />
        <Chochin pos={[1.5, 2.45, halfD + 0.3]} />

        {/* vertical glowing signboard plank projecting from the front right */}
        <Box size={[0.06, 1.2, 0.5]} pos={[halfW + 0.02, 2.0, halfD + 0.25]} color={sign} lit={1.8} />
        <Box size={[0.03, 0.9, 0.08]} pos={[halfW + 0.06, 2.0, halfD + 0.25]} color={P.iron} />

        {/* outside seating */}
        <Stool pos={[-1.6, 0, 2.8]} />
        <BarrelTable pos={[1.7, 0, 2.9]} />
      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={WALL_R} />
      ))}
      {/* a closed box: the middle is solid too, not a sealed pocket of floor */}
      <Collide x={x} z={z} r={1.5} />
      {outside.map(({ at: [cx, cz], r }, i) => (
        <Collide key={`out-${i}`} x={cx} z={cz} r={r} />
      ))}
    </>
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
        <Izakaya key={i} {...shop} />
      ))}
    </>
  )
}
