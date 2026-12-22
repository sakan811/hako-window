import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { SnowmanFigure } from './Snowman'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import { glow, pencil } from '../core/materials'
import type { V3 } from './parts'

const S = LAYOUT.streetscape
const BIKE_X = [-0.6, -0.2, 0.2, 0.6]

const FAR_WINDOWS: V3[] = [0, 1].map((i) => [-0.45 + i * 0.9, 0.9, 0.82] as V3)
const GLOW = glow(P.warmLight, 2)

function Shrub({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl r={0.7} h={0.55} pos={[0, 0.28, 0]} color={P.pine} kind="foliage" seg={9} />
      <Cyl r={0.5} h={0.3} pos={[0.05, 0.68, 0]} color={P.pineLight} kind="foliage" seg={9} />
      <Cyl r={0.52} h={0.14} pos={[0.05, 0.86, 0]} color={P.snow} seg={9} />
      <Collide x={x} z={z} r={0.55 * s} />
    </group>
  )
}

function Rock({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl r={0.65} h={0.5} pos={[0, 0.25, 0]} color={P.stoneShade} seg={7} />
      <Cyl r={0.45} h={0.2} pos={[0, 0.58, 0]} color={P.stone} seg={7} />
      <Cyl r={0.42} h={0.1} pos={[0, 0.72, 0]} color={P.snow} seg={7} />
      <Collide x={x} z={z} r={0.5 * s} />
    </group>
  )
}

function SnowPile({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl r={0.8} h={0.3} pos={[0, 0.15, 0]} color={P.snow} seg={9} />
      <Cyl r={0.5} h={0.28} pos={[0.1, 0.4, 0.05]} color={P.snow} seg={9} />
      <Cyl r={0.3} h={0.2} pos={[-0.05, 0.58, 0]} color={P.snow} seg={8} />
    </group>
  )
}

/** Plain park bench, seat facing local +z. */
export function Bench({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {[-0.75, 0.75].map((lx) => (
        <Box key={lx} size={[0.08, 0.45, 0.46]} pos={[lx, 0.225, 0]} color={P.iron} />
      ))}
      <Box size={[1.8, 0.07, 0.5]} pos={[0, 0.46, 0]} color={P.wood} />
      <Box size={[1.8, 0.4, 0.06]} pos={[0, 0.78, -0.24]} color={P.wood} />
      <Box size={[1.5, 0.05, 0.4]} pos={[0.1, 0.52, 0.02]} color={P.snow} />
      {[-0.45, 0.45].map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
        return <Collide key={lx} x={cx} z={cz} r={0.45} />
      })}
    </group>
  )
}

function Bin({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.28} h={0.8} pos={[0, 0.4, 0]} color={P.iron} seg={10} />
      <Cyl r={0.3} h={0.06} pos={[0, 0.83, 0]} color={P.clay} seg={10} />
      <Cyl r={0.26} h={0.06} pos={[0, 0.89, 0]} color={P.snow} seg={10} />
      <Collide x={x} z={z} r={0.3} />
    </group>
  )
}

function NewsStand({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const cols = [P.clay, P.beige, P.tangerine, P.sageMist]
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[1.5, 0.9, 0.7]} pos={[0, 0.45, 0]} color={P.woodDark} />
      <Box size={[1.4, 0.04, 0.5]} pos={[0, 0.95, 0.05]} color={P.wood} />
      {cols.map((c, i) => (
        <Box key={i} size={[0.28, 0.03, 0.3]} pos={[-0.5 + i * 0.33, 1.0, 0.1]} color={c} kind="paper" />
      ))}
      {[-0.7, 0.7].map((px) => (
        <Box key={px} size={[0.06, 1.7, 0.06]} pos={[px, 0.85, -0.3]} color={P.iron} />
      ))}
      <Box size={[1.7, 0.08, 1.0]} pos={[0, 1.72, -0.05]} color={P.clay} kind="paper" />
      <Box size={[1.6, 0.05, 0.9]} pos={[0, 1.79, -0.05]} color={P.snow} />
      <Box size={[1.2, 0.18, 0.03]} pos={[0, 1.55, 0.44]} color={P.warmLight} lit={1.6} />
      <Collide x={x} z={z} r={0.7} />
    </group>
  )
}

function Busker({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Cyl r={0.2} h={0.5} pos={[0, 0.25, 0]} color={P.wood} seg={8} />
      <Box size={[0.9, 0.12, 0.5]} pos={[0.2, 0.06, 0.9]} color={P.woodDark} />
      <Box size={[0.7, 0.05, 0.36]} pos={[0.2, 0.14, 0.9]} color={P.clay} />
      <Dots points={[[0.05, 0.19, 0.88], [0.25, 0.19, 0.95], [0.4, 0.19, 0.85]]} material={pencil(P.gold)} radius={0.05} />
      <Box size={[0.35, 0.4, 0.3]} pos={[-0.8, 0.2, 0.3]} color={P.iron} />
      <Box size={[0.28, 0.06, 0.02]} pos={[-0.8, 0.3, 0.46]} color={P.warmLight} lit={1.4} />
      <Collide x={x} z={z} r={0.3} />
    </group>
  )
}

function BikeRack({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {BIKE_X.map((bx) => (
        <group key={bx}>
          <Box size={[0.05, 0.6, 0.05]} pos={[bx, 0.3, 0]} color={P.iron} />
          <Box size={[0.05, 0.05, 0.5]} pos={[bx, 0.6, 0]} color={P.iron} />
        </group>
      ))}
      <Box size={[1.7, 0.03, 0.25]} pos={[0, 0.02, 0]} color={P.stoneShade} />
      {/* one parked bike with a snowy saddle */}
      <Box size={[0.06, 0.06, 1.3]} pos={[-0.4, 0.45, 0]} color={P.clay} />
      <Box size={[0.08, 0.04, 0.2]} pos={[-0.4, 0.66, -0.4]} color={P.snow} />
      <Cyl r={0.3} h={0.04} pos={[-0.4, 0.3, 0.55]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={12} />
      <Cyl r={0.3} h={0.04} pos={[-0.4, 0.3, -0.55]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={12} />
      <Collide x={x} z={z} r={0.5} />
    </group>
  )
}

function Cottage({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Box size={[2.2, 1.4, 1.6]} pos={[0, 0.7, 0]} color={P.cream} />
      <Box size={[2.5, 0.2, 1.9]} pos={[0, 1.5, 0]} color={P.roof} />
      <Box size={[2.3, 0.15, 1.7]} pos={[0, 1.67, 0]} color={P.snow} />
      <Dots points={FAR_WINDOWS} material={GLOW} radius={0.2} />
      <Box size={[0.4, 0.4, 0.04]} pos={[-0.45, 0.9, 0.81]} color={P.warmLight} lit={1.8} />
      <Box size={[0.4, 0.4, 0.04]} pos={[0.45, 0.9, 0.81]} color={P.warmLight} lit={1.8} />
      <Box size={[0.04, 0.4, 0.4]} pos={[1.11, 0.9, 0]} color={P.warmLight} lit={1.8} />
      <Box size={[0.3, 0.7, 0.04]} pos={[0, 0.35, 0.82]} color={P.woodDark} />
    </group>
  )
}

function FarPine({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl r={0.15} h={0.8} pos={[0, 0.4, 0]} color={P.woodDark} seg={5} />
      <Cyl r={1.0} h={1.1} pos={[0, 1.2, 0]} color={P.pine} kind="foliage" seg={8} />
      <Cyl r={0.7} h={1.0} pos={[0, 2.1, 0]} color={P.pineLight} kind="foliage" seg={8} />
      <Cyl r={0.4} h={0.9} pos={[0, 2.9, 0]} color={P.pine} kind="foliage" seg={8} />
      <Cyl r={0.42} h={0.14} pos={[0, 3.4, 0]} color={P.snow} seg={8} />
    </group>
  )
}

/** South-east snow garden (Tokyo): raked gravel, stepping stones, rocks, a stone basin, a low bamboo fence and a bench. */
export function SnowGarden() {
  const g = S.gravel
  return (
    <>
      {/* raked gravel bed with rake lines, stepping stones and the garden dressing */}
      <Box size={[3.4, 0.03, 2.2]} pos={[g.x, 0.06, g.z]} color={P.stone} receive />
      {[-0.8, -0.4, 0, 0.4, 0.8].map((dz) => (
        <Box key={dz} size={[3.2, 0.015, 0.04]} pos={[g.x, 0.085, g.z + dz]} color={P.stoneShade} />
      ))}
      {S.steppingStones.map((s, i) => (
        <Cyl key={i} r={0.32} h={0.05} pos={[s.x, 0.06, s.z]} color={P.stoneShade} seg={8} receive />
      ))}
      {S.gardenRocks.map((r, i) => (
        <Rock key={i} {...r} />
      ))}
      {S.gardenShrubs.map((r, i) => (
        <Shrub key={i} {...r} />
      ))}
      {/* stone basin and a low bamboo fence run along the south edge of the lawn */}
      <group position={[S.gardenBasin.x, 0, S.gardenBasin.z]}>
        <Cyl r={0.5} h={0.34} pos={[0, 0.17, 0]} color={P.stoneShade} seg={8} />
        <Cyl r={0.38} h={0.05} pos={[0, 0.34, 0]} color={P.water} seg={8} />
        <Cyl r={0.5} h={0.06} pos={[0, 0.37, 0]} color={P.snow} seg={8} />
      </group>
      <Collide x={S.gardenBasin.x} z={S.gardenBasin.z} r={0.5} />
      {[30, 30.8, 31.6, 32.4, 33.2, 34, 34.8, 35.6].map((x) => (
        <group key={x}>
          <Cyl r={0.05} h={0.9} pos={[x, 0.45, 40.4]} color={P.cream} seg={5} />
          <Collide x={x} z={40.4} r={0.3} />
        </group>
      ))}
      <Box size={[6, 0.05, 0.06]} pos={[32.8, 0.7, 40.4]} color={P.wood} />
      <Bench {...S.gardenBench} />
      <BikeRack {...S.bikeRack} />
      <SnowmanFigure x={S.gardenSnowman.x} z={S.gardenSnowman.z} s={0.8} hat="bobble" scarf={P.clay} r={0.45} />
    </>
  )
}

/** London riverside street furniture: benches, a news stand, bins, a busker's pitch and shovelled snow; `bounds` keeps only what stands on that section's slab. */
export function RiversideFurniture({ bounds }: { bounds?: Bounds }) {
  const on = (s: { x: number; z: number }) => inBounds(bounds, s.x, s.z)
  return (
    <>
      {S.benches.filter(on).map((b, i) => (
        <Bench key={i} {...b} />
      ))}
      {on(S.newsStand) && <NewsStand {...S.newsStand} />}
      {S.bins.filter(on).map((b, i) => (
        <Bin key={i} {...b} />
      ))}
      {on(S.busker) && <Busker {...S.busker} />}
      {S.snowPiles.filter(on).map((p, i) => (
        <SnowPile key={i} {...p} />
      ))}
    </>
  )
}

/** Small far-bank set pieces north of the river (no colliders). */
export function FarBankSetPieces() {
  const lampPts: V3[] = S.farLampXs.map((x) => [x, 1.5, S.farLampZ] as V3)
  return (
    <>
      <Dots points={lampPts} material={GLOW} radius={0.14} />
      {S.farLampXs.map((x) => (
        <Cyl key={x} r={0.04} h={1.5} pos={[x, 0.75, S.farLampZ]} color={P.iron} seg={5} />
      ))}
      {S.farCottages.map((c, i) => (
        <Cottage key={i} {...c} />
      ))}
      {S.farPines.map((p, i) => (
        <FarPine key={i} {...p} />
      ))}
    </>
  )
}
