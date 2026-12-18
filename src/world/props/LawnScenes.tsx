import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { bermY } from '../scenery/util'
import { Box, Chochin, Cyl } from './parts'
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


/** A round evergreen shrub under a snow cap (foliage surface), optionally with a clay berry ring. */
function Shrub({ x, z, s = 1, berries = false }: { x: number; z: number; s?: number; berries?: boolean }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Cyl r={0.42} h={0.45} pos={[0, 0.22, 0]} color={P.pine} kind="foliage" seg={8} />
      <Cyl r={0.3} h={0.35} pos={[0, 0.6, 0]} color={P.pineLight} kind="foliage" seg={8} />
      <Cyl r={0.26} h={0.06} pos={[0, 0.8, 0]} color={P.snow} seg={8} />
      {berries &&
        [0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.26) * 0.36, 0.3 + (i % 2) * 0.12, Math.sin(i * 1.26) * 0.36]} material={pencil(P.clay)}>
            <sphereGeometry args={[0.05, 6, 4]} />
          </mesh>
        ))}
    </group>
  )
}

/** A small stone toro lantern with a glowing window and a snow cap. */
function StoneLantern({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <Box size={[0.5, 0.12, 0.5]} pos={[0, 0.06, 0]} color={P.stoneShade} />
      <Cyl r={0.1} h={0.55} pos={[0, 0.4, 0]} color={P.stone} seg={8} />
      <Box size={[0.3, 0.3, 0.3]} pos={[0, 0.85, 0]} color={P.warmLight} lit={2.2} />
      <Box size={[0.54, 0.09, 0.54]} pos={[0, 1.08, 0]} color={P.stone} />
      <Box size={[0.42, 0.05, 0.42]} pos={[0, 1.15, 0]} color={P.snow} />
    </group>
  )
}

/** A wooden crate with a snow-dusted lid and a clay or tangerine band, so it reads against the snow. */
function Crate({ x, z, rotY = 0, band = P.tangerine, h = 0.4 }: { x: number; z: number; rotY?: number; band?: string; h?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[0.6, h, 0.5]} pos={[0, h / 2, 0]} color={P.wood} />
      <Box size={[0.64, 0.06, 0.54]} pos={[0, h * 0.55, 0]} color={band} kind="paper" />
      <Box size={[0.56, 0.04, 0.46]} pos={[0, h + 0.02, 0]} color={P.snow} />
    </group>
  )
}

/** A snow-dusted two-wheeled hand cart with crates on it. Front faces +z. */
function HandCart({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Box size={[1.3, 0.1, 0.8]} pos={[0, 0.5, 0]} color={P.woodDark} />
      {[-0.4, 0.4].map((sx) => (
        <Cyl key={sx} r={0.3} h={0.06} pos={[sx, 0.3, 0.46]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={10} />
      ))}
      {[-0.65, 0.65].map((sx) => (
        <Box key={sx} size={[0.05, 0.35, 0.8]} pos={[sx, 0.72, 0]} color={P.wood} />
      ))}
      <Box size={[1.1, 0.35, 0.7]} pos={[0, 0.75, 0]} color={P.kraft} />
      <Box size={[1.1, 0.05, 0.7]} pos={[0, 0.95, 0]} color={P.snow} />
      <Box size={[1.4, 0.06, 0.06]} pos={[-1.0, 0.45, 0.3]} color={P.woodDark} />
      <Box size={[1.4, 0.06, 0.06]} pos={[-1.0, 0.45, -0.3]} color={P.woodDark} />
    </group>
  )
}

/** Flat stepping stones along a gentle curve from (x0, z0) to (x1, z1). */
function Stepping({ x0, z0, x1, z1, n }: { x0: number; z0: number; x1: number; z1: number; n: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1)
        return (
          <Box
            key={i}
            size={[0.55 + (i % 2) * 0.1, 0.06, 0.42]}
            pos={[x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * 0.25 * (i % 2 ? 1 : -1), 0.06 + (i % 3) * 0.012, z0 + (z1 - z0) * t]}
            rot={[0, 0.3 * (i % 3), 0]}
            color={i % 2 ? P.stone : P.stoneShade}
          />
        )
      })}
    </>
  )
}

/** A small snowman in a clay scarf and tangerine bobble hat, so the lawn has a warm spot of colour. */
function LawnSnowman({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.32, 0]} material={pencil(P.snow)} castShadow>
        <sphereGeometry args={[0.34, 10, 8]} />
      </mesh>
      <mesh position={[0, 0.82, 0]} material={pencil(P.snow)} castShadow>
        <sphereGeometry args={[0.24, 10, 8]} />
      </mesh>
      <Cyl r={0.26} h={0.07} pos={[0, 0.64, 0]} color={P.clay} kind="paper" seg={10} />
      <Box size={[0.07, 0.3, 0.05]} pos={[0.2, 0.5, 0.18]} color={P.clay} kind="paper" />
      <Cyl r={0.2} h={0.1} pos={[0, 1.06, 0]} color={P.tangerine} kind="paper" seg={8} />
      <mesh position={[0, 1.18, 0]} material={pencil(P.tangerine, { kind: 'paper' })}>
        <sphereGeometry args={[0.07, 6, 4]} />
      </mesh>
      <Box size={[0.04, 0.04, 0.14]} pos={[0, 0.83, 0.27]} color={P.tangerine} />
    </group>
  )
}

/** A tall pole with a clay pennant and a tangerine tail, visible from the default camera over the pines. */
function Pennant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.04} h={2.6} pos={[0, 1.3, 0]} color={P.woodDark} seg={6} />
      <Box size={[0.7, 0.4, 0.03]} pos={[0.37, 2.3, 0]} color={P.clay} kind="paper" />
      <Box size={[0.5, 0.18, 0.03]} pos={[0.95, 2.3, 0]} color={P.tangerine} kind="paper" />
      <Cyl r={0.08} h={0.06} pos={[0, 2.62, 0]} color={P.snow} seg={6} />
    </group>
  )
}

/** A tangerine paper parasol on a pole, leaning over the picnic rug. */
function Parasol({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.03} h={1.5} pos={[0, 0.75, 0]} color={P.bamboo} seg={6} />
      <mesh position={[0, 1.55, 0]} material={pencil(P.tangerine, { kind: 'paper' })} castShadow>
        <coneGeometry args={[0.85, 0.35, 10]} />
      </mesh>
      <mesh position={[0, 1.68, 0]} material={pencil(P.clay, { kind: 'paper' })}>
        <sphereGeometry args={[0.07, 6, 4]} />
      </mesh>
    </group>
  )
}

/** A miniature clay-red torii (two posts, a kasagi beam and a nuki bar) standing behind the jizo row as their backdrop. */
function MiniTorii({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {[-0.65, 0.65].map((dx) => (
        <Cyl key={dx} r={0.07} h={1.6} pos={[dx, 0.8, 0]} color={P.clay} seg={8} />
      ))}
      <Box size={[1.7, 0.1, 0.16]} pos={[0, 1.68, 0]} color={P.clay} />
      <Box size={[1.4, 0.08, 0.1]} pos={[0, 1.32, 0]} color={P.clayDeep} />
      <Box size={[1.8, 0.04, 0.2]} pos={[0, 1.75, 0]} color={P.snow} />
    </group>
  )
}

/** A pole hung with two paper lanterns (chochin) in tangerine that glow warm. */
function LanternPole({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.045} h={2.0} pos={[0, 1.0, 0]} color={P.woodDark} seg={6} />
      <Box size={[0.9, 0.05, 0.05]} pos={[0, 1.95, 0]} color={P.woodDark} />
      <Chochin pos={[-0.35, 1.7, 0]} />
      <Chochin pos={[0.35, 1.7, 0]} />
    </group>
  )
}

/** Two pinwheels (kazaguruma) in tangerine and clay, standing in the snow. */
function Pinwheels({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {[0, 1].map((i) => (
        <group key={i} position={[i * 0.45, 0, i * 0.15]}>
          <Cyl r={0.02} h={0.8} pos={[0, 0.4, 0]} color={P.bamboo} seg={5} />
          <Box size={[0.34, 0.34, 0.02]} pos={[0, 0.85, 0.02]} rot={[0, 0, i * 0.5]} color={i ? P.clay : P.tangerine} kind="paper" />
          <Box size={[0.34, 0.34, 0.02]} pos={[0, 0.85, 0.04]} rot={[0, 0, Math.PI / 4 + i * 0.5]} color={i ? P.tangerine : P.clay} kind="paper" />
        </group>
      ))}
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
      <Shrub x={x - 1.7} z={z - 0.9} s={1.2} berries />
      <Shrub x={x - 2.3} z={z - 0.2} s={0.8} />
      <Shrub x={x + 2.2} z={z + 0.4} s={0.9} berries />
      <Crate x={x + 1.4} z={z + 0.7} rotY={0.3} band={P.clay} />
      <Crate x={x + 1.45} z={z + 0.7} rotY={0.1} band={P.tangerine} h={0.3} />
      <StoneLantern x={x - 1.3} z={z + 1.2} s={0.8} />
      <Stepping x0={x - 0.5} z0={z + 2.4} x1={x + 0.4} z1={z + 1.2} n={3} />
      <Parasol x={x - 0.9} z={z + 0.1} />
      <LawnSnowman x={x + 1.9} z={z + 1.6} s={0.9} />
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
      <Shrub x={x - 1.9} z={z - 0.2} s={1.1} berries />
      <Shrub x={x + 1.9} z={z - 0.4} s={0.9} />
      <HandCart x={x + 0.2} z={z + 1.5} />
      <Crate x={x - 1.3} z={z + 1.2} rotY={-0.3} band={P.clay} />
      <StoneLantern x={x + 2.6} z={z + 0.8} s={0.75} />
      <Pennant x={x - 1.4} z={z + 0.4} />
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
      <Shrub x={x - 1.4} z={z - 0.1} s={1.1} />
      <Crate x={x - 0.6} z={z + 0.9} rotY={0.2} band={P.tangerine} />
      <Crate x={x - 0.55} z={z + 0.9} rotY={-0.2} band={P.clay} h={0.3} />
      <Box size={[0.5, 0.2, 0.3]} pos={[x + 0.3, 0.1, z + 1.1]} rot={[0, 0.4, 0]} color={P.wood} />
      <Box size={[0.5, 0.04, 0.3]} pos={[x + 0.3, 0.22, z + 1.1]} rot={[0, 0.4, 0]} color={P.snow} />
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
      {/* approach path of stepping stones, a red-banded offering box and flanking lanterns and shrubs */}
      <Stepping x0={x - 0.2} z0={z + 2.8} x1={x} z1={z + 0.8} n={5} />
      <StoneLantern x={x - 2.0} z={z + 0.5} />
      <StoneLantern x={x + 2.0} z={z + 0.5} />
      <Shrub x={x - 2.6} z={z - 0.3} s={1.2} berries />
      <Shrub x={x + 2.7} z={z - 0.4} s={1.0} />
      <Shrub x={x + 1.6} z={z - 0.9} s={0.8} />
      <Box size={[0.5, 0.35, 0.3]} pos={[x + 1.5, 0.18, z + 1.4]} color={P.wood} />
      <Box size={[0.54, 0.06, 0.34]} pos={[x + 1.5, 0.38, z + 1.4]} color={P.red} kind="paper" />
      <MiniTorii x={x} z={z - 1.5} />
      <LanternPole x={x - 1.9} z={z + 1.7} />
      <Pinwheels x={x + 2.4} z={z + 1.9} />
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
      <Shrub x={x - 2.5} z={z + 0.3} s={1.0} berries />
      <Shrub x={x + 2.5} z={z + 0.2} s={1.1} />
      <Crate x={x + 1.9} z={z + 1.1} rotY={0.25} band={P.clay} />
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
      <Shrub x={x - 1.6} z={z - 0.2} s={1.1} berries />
      <Shrub x={x + 2.8} z={z - 0.1} s={0.9} />
      <StoneLantern x={x - 2.6} z={z + 0.6} s={0.7} />
      <Stepping x0={x - 0.4} z0={z + 2.3} x1={x} z1={z + 1.0} n={3} />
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
