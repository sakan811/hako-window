import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: stall 1.8 m wide (x), 1.0 m deep (z), counter on the +z face.
const MIKAN: V3[] = [
  [-0.55, 1.07, 0.15],
  [-0.4, 1.1, 0.25],
  [-0.62, 1.1, 0.3],
  [-0.45, 1.15, 0.2],
  [0.4, 1.07, 0.2],
  [0.55, 1.1, 0.28],
  [0.48, 1.14, 0.15],
]
const GREENS: V3[] = [
  [-0.1, 1.07, 0.18],
  [0.0, 1.1, 0.25],
  [0.1, 1.07, 0.15],
  [0.0, 1.14, 0.2],
]
const STRIPES = 6
const STRIPE_W = 2.0 / STRIPES

/** Red-brick crate stall: clay brick plinth, stacked wooden crates of mikan and greens, tangerine awning. */
function CrateStall({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const cols = [-0.45, 0.45].map((lx) => localToWorld(x, z, rotY, lx, 0))
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[1.8, 0.8, 0.9]} pos={[0, 0.4, 0]} color={P.clay} receive />
      {[0.27, 0.54].map((y) => (
        <Box key={y} size={[1.82, 0.03, 0.92]} pos={[0, y, 0]} color={P.beige} />
      ))}
      <Box size={[1.9, 0.05, 1.0]} pos={[0, 0.83, 0]} color={P.beige} />
      {/* crates on the counter */}
      {[-0.5, 0, 0.5].map((cx) => (
        <Box key={cx} size={[0.46, 0.2, 0.5]} pos={[cx, 0.95, 0.2]} color={P.wood} />
      ))}
      <Dots points={MIKAN} material={pencil(P.tangerine)} radius={0.075} />
      <Dots points={GREENS} material={pencil(P.teaGreen)} radius={0.075} />
      {/* back shelf */}
      <Box size={[1.8, 0.7, 0.08]} pos={[0, 1.2, -0.42]} color={P.woodDark} />
      <Box size={[0.5, 0.44, 0.3]} pos={[-0.6, 1.075, -0.2]} color={P.wood} />
      {/* awning */}
      {[-0.9, 0.9].map((px) => (
        <Cyl key={px} r={0.03} h={1.3} pos={[px, 1.5, 0.4]} color={P.clay} seg={8} />
      ))}
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[STRIPE_W, 0.03, 1.3]}
          pos={[-1.0 + STRIPE_W * (i + 0.5), 2.1, 0]}
          rot={[0.12, 0, 0]}
          color={i % 2 === 0 ? P.tangerine : P.beige}
          kind="paper"
        />
      ))}
      <Box size={[0.4, 0.2, 0.03]} pos={[0.55, 1.75, 0.52]} color={P.tangerine} lit={1.6} />
      {cols.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.55} />
      ))}
    </group>
  )
}

export function CrateStalls() {
  return (
    <>
      {LAYOUT.crateStalls.map((s, i) => (
        <CrateStall key={i} x={s.x} z={s.z} rotY={s.rotY} />
      ))}
    </>
  )
}
