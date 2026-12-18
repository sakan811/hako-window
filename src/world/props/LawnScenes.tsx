import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { bermY } from '../scenery/util'
import { Box, Cyl } from './parts'
import { PocketBench } from './PocketProps'

const K = LAYOUT.lawnScenes

/** Stands a scene (all scenes sit outside the walkable world, so none registers a collider) on the soft berm of the base-board margin (sunk a little so slopes never show a gap). */
function OnLawn({ x, z, children }: { x: number; z: number; children: React.ReactNode }) {
  return (
    <group position={[x, bermY(x, z) - 0.04, z]} scale={1.4}>
      <group position={[-x, 0, -z]}>{children}</group>
    </group>
  )
}

/** A snowy picnic spot: a clay and cream rug, a bench behind it, a basket and a lantern post. */
function Picnic({ x, z }: { x: number; z: number }) {
  return (
    <OnLawn x={x} z={z}>
      <Box size={[2.2, 0.03, 1.6]} pos={[x, 0.03, z + 0.3]} color={P.clay} kind="paper" />
      <Box size={[1.9, 0.03, 1.3]} pos={[x, 0.06, z + 0.3]} color={P.cream} kind="paper" />
      <Box size={[0.5, 0.2, 0.36]} pos={[x + 0.35, 0.18, z + 0.4]} color={P.kraft} />
      <Box size={[0.54, 0.04, 0.4]} pos={[x + 0.35, 0.3, z + 0.4]} color={P.snow} />
      <Cyl r={0.08} h={0.12} pos={[x - 0.4, 0.14, z + 0.2]} color={P.tangerine} seg={8} />
      <PocketBench x={x} z={z - 0.9} rotY={0} cups={false} solid={false} />
      {/* lantern post */}
      <Cyl r={0.05} h={1.7} pos={[x + 1.6, 0.85, z - 0.9]} color={P.iron} seg={6} />
      <Box size={[0.28, 0.3, 0.28]} pos={[x + 1.6, 1.8, z - 0.9]} color={P.warmLight} lit={2.2} />
      <Box size={[0.4, 0.06, 0.4]} pos={[x + 1.6, 2.0, z - 0.9]} color={P.iron} />
      <Box size={[0.34, 0.04, 0.34]} pos={[x + 1.6, 2.06, z - 0.9]} color={P.snow} />
    </OnLawn>
  )
}

/** A pile of wooden sledges leaning on a rail, with a snow drift under them. */
function Sledges({ x, z }: { x: number; z: number }) {
  return (
    <OnLawn x={x} z={z}>
      <Box size={[2.0, 0.5, 0.9]} pos={[x, 0.15, z - 0.2]} color={P.snow} />
      {[0, 1, 2].map((i) => (
        <group key={i} position={[x - 0.6 + i * 0.6, 0.5, z]} rotation={[-0.9, 0, 0]}>
          <Box size={[0.42, 0.05, 1.3]} pos={[0, 0, 0]} color={i === 1 ? P.clay : P.wood} />
          <Box size={[0.05, 0.06, 1.4]} pos={[-0.18, -0.07, 0]} color={P.iron} />
          <Box size={[0.05, 0.06, 1.4]} pos={[0.18, -0.07, 0]} color={P.iron} />
        </group>
      ))}
      <Box size={[2.2, 0.06, 0.08]} pos={[x, 0.85, z - 0.55]} color={P.woodDark} />
      {[-1.0, 1.0].map((dx) => (
        <Box key={dx} size={[0.08, 0.9, 0.08]} pos={[x + dx, 0.45, z - 0.55]} color={P.woodDark} />
      ))}
    </OnLawn>
  )
}

/** A stacked log pile with a chopping stump and an axe. */
function Woodpile({ x, z }: { x: number; z: number }) {
  return (
    <OnLawn x={x} z={z}>
      {[0, 1, 2].map((row) =>
        Array.from({ length: 4 - row }, (_, i) => (
          <Cyl key={`${row}${i}`} r={0.14} h={1.3} pos={[x - 0.45 * (3 - row) / 2 + i * 0.3 - 0.2 + row * 0.15, 0.16 + row * 0.26, z - 0.3]} rot={[Math.PI / 2, 0, 0]} color={row % 2 ? P.wood : P.woodDark} seg={8} />
        )),
      )}
      <Box size={[1.3, 0.05, 0.3]} pos={[x, 0.76, z - 0.3]} color={P.snow} />
      <Cyl r={0.28} h={0.4} pos={[x + 1.1, 0.2, z + 0.5]} color={P.wood} seg={9} />
      <Cyl r={0.26} h={0.03} pos={[x + 1.1, 0.42, z + 0.5]} color={P.snow} seg={9} />
      <Box size={[0.05, 0.5, 0.05]} pos={[x + 1.1, 0.6, z + 0.5]} rot={[0, 0, 0.3]} color={P.woodDark} />
      <Box size={[0.2, 0.14, 0.04]} pos={[x + 1.2, 0.8, z + 0.5]} color={P.iron} />
    </OnLawn>
  )
}

/** Three jizo statues in snow caps and red bibs on a stone step, with a pair of offering cups. */
function Jizo({ x, z }: { x: number; z: number }) {
  return (
    <OnLawn x={x} z={z}>
      <Box size={[3.0, 0.14, 0.9]} pos={[x, 0.07, z]} color={P.stoneShade} />
      {[-1, 0, 1].map((i) => {
        const s = i === 0 ? 1 : 0.8
        return (
          <group key={i} position={[x + i * 0.95, 0.14, z + 0.05]} scale={s}>
            <Cyl r={0.25} h={0.5} pos={[0, 0.25, 0]} color={P.stone} seg={8} />
            <Cyl r={0.19} h={0.05} pos={[0, 0.52, 0]} color={P.red} seg={8} kind="paper" />
            <Cyl r={0.15} h={0.3} pos={[0, 0.72, 0]} color={P.stone} seg={8} />
            <Cyl r={0.2} h={0.08} pos={[0, 0.9, 0]} color={P.snow} seg={8} />
            <Box size={[0.2, 0.18, 0.04]} pos={[0, 0.5, 0.2]} color={P.red} kind="paper" />
          </group>
        )
      })}
      <Cyl r={0.07} h={0.08} pos={[x - 0.45, 0.18, z + 0.3]} color={P.cream} seg={8} />
      <Cyl r={0.07} h={0.08} pos={[x + 0.45, 0.18, z + 0.3]} color={P.cream} seg={8} />
    </OnLawn>
  )
}

/** A low bamboo fence along a short stepping-stone path, with a bamboo-leaf tuft at one end. */
function BambooPath({ x, z }: { x: number; z: number }) {
  return (
    <OnLawn x={x} z={z}>
      {Array.from({ length: 9 }, (_, i) => (
        <Cyl key={i} r={0.045} h={1.0 + (i % 3) * 0.06} pos={[x - 2 + i * 0.5, 0.5, z - 1.0]} color={P.bamboo} seg={6} />
      ))}
      {[0.3, 0.75].map((y) => (
        <Box key={y} size={[4.4, 0.05, 0.06]} pos={[x, y, z - 0.94]} color={P.woodDark} />
      ))}
      <Box size={[4.4, 0.04, 0.12]} pos={[x, 1.08, z - 1.0]} color={P.snow} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Box key={i} size={[0.55, 0.06, 0.45]} pos={[x - 1.6 + i * 0.8, 0.1, z + 0.2 + (i % 2) * 0.15]} color={P.stoneShade} />
      ))}
    </OnLawn>
  )
}

/** A bench with two cups of tea next to a stone lantern. */
function TeaCorner({ x, z }: { x: number; z: number }) {
  return (
    <OnLawn x={x} z={z}>
      <PocketBench x={x} z={z} rotY={0} cups solid={false} />
      <group position={[x + 1.8, 0, z - 0.1]}>
        <Box size={[0.6, 0.15, 0.6]} pos={[0, 0.075, 0]} color={P.stoneShade} />
        <Cyl r={0.12} h={0.75} pos={[0, 0.52, 0]} color={P.stone} seg={8} />
        <Box size={[0.34, 0.36, 0.34]} pos={[0, 1.17, 0]} color={P.warmLight} lit={2.2} />
        <Box size={[0.64, 0.1, 0.64]} pos={[0, 1.45, 0]} color={P.stone} />
        <Box size={[0.5, 0.05, 0.5]} pos={[0, 1.53, 0]} color={P.snow} />
        <mesh position={[0, 1.62, 0]} material={glow(P.goldLight, 1)}>
          <sphereGeometry args={[0.05, 6, 4]} />
        </mesh>
      </group>
    </OnLawn>
  )
}

/** Corner-lawn set pieces: London (south-west) and Tokyo (south-east) margins of the base board. */
export function LawnScenes() {
  return (
    <>
      <Picnic {...K.picnic} />
      <Sledges {...K.sledges} />
      <Woodpile {...K.woodpile} />
      <Jizo {...K.jizo} />
      <BambooPath {...K.bambooPath} />
      <TeaCorner {...K.teaCorner} />
    </>
  )
}
