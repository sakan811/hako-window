import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { SnowmanFigure } from './Snowman'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

const K = LAYOUT.pockets
const SCARVES = { tangerine: P.tangerine, indigo: P.indigo, gold: P.gold } as const
const COALS: V3[] = [
  [-0.12, 0.92, 0.1],
  [0.0, 0.93, 0.14],
  [0.12, 0.92, 0.08],
]
const CHESTNUTS: V3[] = [
  [-0.08, 1.4, 0.0],
  [0.06, 1.41, 0.04],
  [0.0, 1.42, -0.05],
]

/** A park bench with a snowy seat; the Tokyo one carries two paper cups of hot tea. Fronts face local +z. */
export function PocketBench({ x, z, rotY, cups, solid = true }: { x: number; z: number; rotY: number; cups: boolean; solid?: boolean }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {[-0.75, 0.75].map((lx) => (
        <Box key={lx} size={[0.08, 0.45, 0.46]} pos={[lx, 0.225, 0]} color={P.iron} />
      ))}
      <Box size={[1.8, 0.07, 0.5]} pos={[0, 0.46, 0]} color={P.wood} receive />
      <Box size={[1.8, 0.4, 0.06]} pos={[0, 0.78, -0.24]} rot={[-0.12, 0, 0]} color={P.wood} />
      <Box size={[1.84, 0.05, 0.1]} pos={[0, 1.0, -0.27]} color={P.woodDark} />
      <Box size={[1.7, 0.04, 0.12]} pos={[0, 1.04, -0.27]} color={P.snow} />
      {cups ? (
        [-0.25, 0.3].map((lx) => (
          <group key={lx}>
            <Cyl r={0.06} h={0.1} pos={[lx, 0.55, 0.04]} color={P.cream} seg={8} />
            <Cyl r={0.05} h={0.02} pos={[lx, 0.61, 0.04]} color={P.clay} seg={8} />
          </group>
        ))
      ) : (
        <Box size={[1.5, 0.05, 0.4]} pos={[0.1, 0.52, 0.02]} color={P.snow} />
      )}
      {solid &&
        [-0.45, 0.45].map((lx) => {
          const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
          return <Collide key={lx} x={cx} z={cz} r={0.45} />
        })}
    </group>
  )
}

/** A clay planter with a snow cap and a clipped evergreen. */
function Planter({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Box size={[0.9, 0.5, 0.9]} pos={[0, 0.25, 0]} color={P.clay} />
      <Box size={[0.98, 0.07, 0.98]} pos={[0, 0.53, 0]} color={P.clayLight} />
      <Box size={[0.8, 0.05, 0.8]} pos={[0, 0.58, 0]} color={P.snow} />
      <Cyl r={0.34} h={0.4} pos={[0, 0.8, 0]} color={P.pine} kind="foliage" seg={8} />
      <Cyl r={0.22} h={0.3} pos={[0, 1.12, 0]} color={P.pineLight} kind="foliage" seg={8} />
      <Cyl r={0.2} h={0.06} pos={[0, 1.3, 0]} color={P.snow} seg={8} />
      <Collide x={x} z={z} r={0.45} />
    </group>
  )
}

/** A roasting drum of chestnuts on a stand over glowing coals, with a chimney and a snow-topped hood. Front faces +z. */
function ChestnutRoaster({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {[-0.4, 0.4].flatMap((sx) => [-0.25, 0.25].map((sz) => <Box key={`${sx}${sz}`} size={[0.07, 0.7, 0.07]} pos={[sx, 0.35, sz]} color={P.iron} />))}
      <Box size={[0.95, 0.06, 0.6]} pos={[0, 0.7, 0]} color={P.woodDark} />
      <Box size={[0.8, 0.14, 0.45]} pos={[0, 0.8, 0]} color={P.iron} />
      <Dots points={COALS} material={glow(P.ember, 2.2)} radius={0.07} />
      <Cyl r={0.26} h={0.7} pos={[0, 1.15, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={12} />
      <Cyl r={0.2} h={0.05} pos={[0.36, 1.15, 0]} rot={[0, 0, Math.PI / 2]} color={P.clay} seg={12} />
      <Dots points={CHESTNUTS} material={pencil(P.cocoa)} radius={0.05} />
      <Cyl r={0.06} h={0.7} pos={[-0.3, 1.65, -0.15]} color={P.iron} seg={6} />
      <Cyl r={0.09} h={0.04} pos={[-0.3, 2.02, -0.15]} color={P.snow} seg={6} />
      <Box size={[0.9, 0.04, 0.5]} pos={[0, 1.55, 0.05]} rot={[0.15, 0, 0]} color={P.clay} kind="paper" />
      <Box size={[0.9, 0.04, 0.36]} pos={[0, 1.6, 0.0]} rot={[0.15, 0, 0]} color={P.snow} />
      <Box size={[0.5, 0.03, 0.18]} pos={[0, 0.75, 0.34]} color={P.cream} kind="paper" />
      <Collide x={x} z={z} r={0.6} />
    </group>
  )
}

/** Small set pieces on formerly empty grass in the London and Tokyo strips (LAYOUT.pockets). */
export function PocketProps() {
  const roaster = K.chestnutRoaster
  const east = K.eastSnowman
  return (
    <>
      {K.benches.map((b, i) => (
        <PocketBench key={i} {...b} />
      ))}
      {K.planters.map((p, i) => (
        <Planter key={i} x={p.x} z={p.z} />
      ))}
      {K.snowKids.map((k, i) => (
        <SnowmanFigure key={i} x={k.x} z={k.z} s={k.s} scarf={SCARVES[k.scarf]} hat={k.hat} r={0.4 * (k.s / 0.62) + 0.1} />
      ))}
      <ChestnutRoaster x={roaster.x} z={roaster.z} rotY={roaster.rotY} />
      <SnowmanFigure x={east.x} z={east.z} s={east.s} scarf={P.clay} hat="bobble" r={0.5} />
    </>
  )
}
