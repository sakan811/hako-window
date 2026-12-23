import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { PragueTree } from './PragueTree'

// Local frame: 2.6 m wide (x), 1.1 m deep (z), the counter faces +z. Christmas in Japan is a strawberry sponge cake.
const COUNTER_Y = 0.92
const POST_H = 2.3
const CAKE_XS = [-0.85, -0.05, 0.75]
const BERRIES: V3[] = CAKE_XS.flatMap((cx) =>
  Array.from({ length: 6 }, (_, i): V3 => {
    const a = (i / 6) * Math.PI * 2
    return [cx + Math.cos(a) * 0.17, COUNTER_Y + 0.36, 0.3 + Math.sin(a) * 0.17]
  }),
)
const BOXES: V3[] = [[-0.95, 0.24, -0.3], [-0.45, 0.24, -0.3], [-0.7, 0.62, -0.3], [0.5, 0.24, -0.3], [1.0, 0.24, -0.3]]
const BULBS: V3[] = Array.from({ length: 11 }, (_, i): V3 => {
  const u = i / 10
  return [-1.3 + u * 2.6, POST_H - 0.28 - Math.sin(u * Math.PI * 2) ** 2 * 0.12, 0.64]
})

/** The Christmas cake stall: strawberry sponges on stands, ribboned cake boxes, a striped awning and a small lit tree. */
export function CakeStall() {
  const { x, z, rotY } = LAYOUT.cakeStall
  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        <Box size={[2.6, COUNTER_Y - 0.06, 0.6]} pos={[0, (COUNTER_Y - 0.06) / 2, 0.25]} color={P.red} receive />
        <Box size={[2.7, 0.06, 0.72]} pos={[0, COUNTER_Y - 0.03, 0.25]} color={P.cream} receive />
        <Box size={[2.6, 0.12, 0.02]} pos={[0, 0.62, 0.565]} color={P.snow} kind="paper" />
        {[-1.28, 1.28].map((px) => (
          <group key={px}>
            <Box size={[0.08, POST_H, 0.08]} pos={[px, POST_H / 2, 0.5]} color={P.woodDark} />
            <Box size={[0.08, POST_H + 0.25, 0.08]} pos={[px, (POST_H + 0.25) / 2, -0.5]} color={P.woodDark} />
          </group>
        ))}
        {/* striped awning sloping to the front */}
        <group position={[0, POST_H + 0.12, 0]} rotation={[0.22, 0, 0]}>
          {Array.from({ length: 7 }, (_, i) => (
            <Box key={i} size={[0.4, 0.05, 1.4]} pos={[-1.2 + i * 0.4, 0, 0]} color={i % 2 ? P.cream : P.red} kind="paper" />
          ))}
        </group>
        <Dots points={BULBS} material={pencil(P.gold)} radius={0.03} />
        <Lights />
        {CAKE_XS.map((cx) => (
          <group key={cx} position={[cx, COUNTER_Y, 0.3]}>
            <Cyl r={0.08} h={0.1} pos={[0, 0.05, 0]} color={P.gold} seg={10} />
            <Cyl r={0.29} h={0.03} pos={[0, 0.11, 0]} color={P.gold} seg={18} />
            <Cyl r={0.24} h={0.1} pos={[0, 0.17, 0]} color={P.snow} seg={18} />
            <Cyl r={0.245} h={0.03} pos={[0, 0.225, 0]} color={P.red} seg={18} />
            <Cyl r={0.24} h={0.09} pos={[0, 0.28, 0]} color={P.snow} seg={18} />
          </group>
        ))}
        <Dots points={BERRIES} material={pencil(P.red)} radius={0.05} />
        {/* cake boxes behind the counter, tied with ribbon */}
        {BOXES.map(([bx, by, bz], i) => (
          <group key={i} position={[bx, by, bz]}>
            <Box size={[0.42, 0.36, 0.4]} pos={[0, 0, 0]} color={i % 2 ? P.pink : P.cream} />
            <Box size={[0.07, 0.38, 0.42]} pos={[0, 0, 0]} color={P.red} />
          </group>
        ))}
        {[-0.85, 0, 0.85].map((lx) => {
          const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
          return <Collide key={lx} x={cx} z={cz} r={0.72} />
        })}
      </group>
      <PragueTree at={LAYOUT.cakeTree} scale={0.35} />
    </>
  )
}

/** Warm bulbs under the awning. */
function Lights() {
  return (
    <>
      {[-0.8, 0, 0.8].map((lx) => (
        <Cyl key={lx} r={0.09} h={0.16} pos={[lx, POST_H - 0.12, 0.3]} color={P.warmLight} lit={2.2} seg={10} />
      ))}
    </>
  )
}
