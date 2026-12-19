import { Sway } from './Motion'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { BOOTH_R, Box, boothRing, Chochin, Collide, Cyl, Dots, StallShutter } from './parts'
import type { V3 } from './parts'
import { stallKey } from './shutterState'
import { YataiInterior } from './StallInterior'

type Kind = (typeof LAYOUT.yatai)[number]['kind']

// Yatai-local frame: customers stand at +z, the open counter faces +z. Floor at y = 0.
const TAKO: V3[] = [-0.35, -0.2, -0.05, 0.1, 0.25, 0.4].flatMap((x) =>
  [0.42, 0.6].map((z) => [x, 1.09, z] as V3),
)
const SKEWERS: V3[] = Array.from({ length: 6 }, (_, i) => [-0.7 + i * 0.28, 1.14, 0.55] as V3)
const ODEN: V3[] = [
  [-0.62, 1.3, 0.52],
  [-0.45, 1.3, 0.68],
  [-0.78, 1.3, 0.66],
  [-0.55, 1.32, 0.78],
]
const LUCKY_A: V3[] = [[-0.9, 1.2, 0.5], [-0.3, 1.2, 0.5], [0.3, 1.2, 0.5]]
const LUCKY_B: V3[] = [[-0.6, 1.17, 0.62], [0.0, 1.17, 0.62], [-0.6, 1.17, 0.4]]
const LUCKY_C: V3[] = [[-0.9, 1.4, 0.5], [-0.3, 1.4, 0.5], [0.3, 1.38, 0.52]]
const LUCKY_TIES: V3[] = [...LUCKY_A, ...LUCKY_C].map(([x, y, z]) => [x, y + 0.17, z] as V3)
const VALANCE: Record<Kind, string> = {
  takoyaki: P.tangerine,
  yakitori: P.clay,
  taiyaki: P.sageMist,
  oden: P.clayLight,
  mochi: P.teaGreen,
  fukubukuro: P.vermilion,
}
const NOREN_X =[-1.05, -0.35, 0.35, 1.05]
const NOREN_COLORS = [P.indigo, P.indigo, P.indigo, P.indigo]

/** Street-food stall: wooden cart under a snowy roof, indigo noren curtain, tangerine lanterns and a banner. */
function Yatai({ x, z, rotY, kind }: { x: number; z: number; rotY: number; kind: Kind }) {
  // ring round the counter, back wall and posts: the cook stands inside (local (0, 0.05)), see characters/staffData.ts
  const colliders = boothRing(x, z, rotY, 1.3, 0.95, -0.88)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[2.7, 0.12, 1.9]} pos={[0, 0.06, 0]} color={P.woodDark} receive />
      {/* back wall and four corner posts */}
      <Box size={[2.6, 2.1, 0.1]} pos={[0, 1.1, -0.85]} color={P.wood} />
      <Box size={[0.1, 1.2, 1.7]} pos={[-1.28, 0.7, 0]} color={P.wood} />
      <Box size={[0.1, 1.2, 1.7]} pos={[1.28, 0.7, 0]} color={P.wood} />
      {[-1.28, 1.28].flatMap((px) =>
        [-0.85, 0.85].map((pz) => <Box key={`${px}${pz}`} size={[0.12, 2.3, 0.12]} pos={[px, 1.2, pz]} color={P.woodDark} />),
      )}

      {/* snowy roof with a deep front eave */}
      <Box size={[3.1, 0.14, 2.3]} pos={[0, 2.4, 0.05]} color={P.roof} />
      <Box size={[2.9, 0.08, 2.1]} pos={[0, 2.52, 0.05]} color={P.snow} />
      <Box size={[3.1, 0.18, 0.12]} pos={[0, 2.3, 1.2]} color={P.woodDark} />

      {/* roof valance, tinted per stall so the rows read differently */}
      <Box size={[1.9, 0.14, 0.03]} pos={[0, 2.2, 1.27]} color={VALANCE[kind]} kind="paper" />
      {/* indigo noren curtain: four panels with a pale mark */}
      {NOREN_X.map((nx, i) => (
        <Sway key={nx} pivot={[nx, 2.26, 1.12]} rx={0.05} gustRx={0.3} speed={1.7} phase={i * 0.8}>
          <Box size={[0.66, 0.56, 0.03]} pos={[nx, 1.98, 1.12]} color={NOREN_COLORS[i] ?? P.indigo} kind="paper" />
          <Box size={[0.16, 0.16, 0.035]} pos={[nx, 2.0, 1.14]} color={P.beige} kind="paper" />
        </Sway>
      ))}

      {/* counter */}
      <Box size={[2.6, 0.08, 0.7]} pos={[0, 0.98, 0.6]} color={P.wood} />
      <Box size={[2.5, 0.84, 0.08]} pos={[0, 0.5, 0.92]} color={P.wood} receive />
      <Box size={[2.52, 0.03, 0.02]} pos={[0, 0.3, 0.97]} color={P.woodDark} />
      <StallShutter stallKey={stallKey(x, z)} width={2.42} height={1.19} topY={2.21} z={1.0} />

      <YataiInterior kind={kind} />
      <Goods kind={kind} />

      {/* lanterns at the front corners, banner pole at the right */}
      <Sway pivot={[-1.2, 2.05, 1.12]} rx={0.04} rz={0.05} gustRx={0.1} gustRz={0.14} speed={1.2} phase={0.5}>
        <Chochin pos={[-1.2, 1.85, 1.12]} />
      </Sway>
      <Sway pivot={[1.2, 2.05, 1.12]} rx={0.04} rz={0.05} gustRx={0.1} gustRz={0.14} speed={1.2} phase={2.4}>
        <Chochin pos={[1.2, 1.85, 1.12]} />
      </Sway>
      <Cyl r={0.025} h={2.6} pos={[1.55, 1.4, 1.0]} color={P.woodDark} seg={5} />
      <Box size={[0.04, 1.5, 0.36]} pos={[1.55, 1.85, 1.2]} color={kind === 'oden' || kind === 'yakitori' ? P.clay : P.indigo} kind="paper" />
      <Box size={[0.05, 0.9, 0.2]} pos={[1.55, 1.9, 1.2]} color={P.beige} kind="paper" />

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={BOOTH_R} />
      ))}
    </group>
  )
}

function Goods({ kind }: { kind: Kind }) {
  switch (kind) {
    case 'takoyaki':
      return (
        <>
          <Box size={[1.1, 0.1, 0.6]} pos={[0, 1.07, 0.5]} color={P.iron} />
          <Dots points={TAKO} material={pencil(P.carrot)} radius={0.06} />
          <Box size={[0.5, 0.2, 0.3]} pos={[-0.9, 1.12, 0.5]} color={P.cream} />
        </>
      )
    case 'oden':
      return (
        <>
          <Cyl r={0.42} h={0.36} pos={[-0.6, 1.2, 0.55]} color={P.iron} seg={14} />
          <Cyl r={0.36} h={0.02} pos={[-0.6, 1.39, 0.55]} color={P.goldLight} lit={1.1} seg={14} />
          <Dots points={ODEN} material={pencil(P.cream)} radius={0.1} />
          <Box size={[0.6, 0.18, 0.4]} pos={[0.5, 1.1, 0.5]} color={P.cream} />
          <Box size={[0.5, 0.2, 0.4]} pos={[1.0, 1.1, 0.5]} color={P.coatMustard} />
        </>
      )
    case 'yakitori':
      return (
        <>
          <Box size={[1.6, 0.2, 0.38]} pos={[-0.1, 1.1, 0.5]} color={P.iron} />
          <Box size={[1.4, 0.03, 0.26]} pos={[-0.1, 1.215, 0.5]} color={P.tangerine} lit={2.2} />
          <Dots points={SKEWERS} material={pencil(P.cocoa)} radius={0.07} />
          <Box size={[0.4, 0.3, 0.3]} pos={[1.0, 1.17, 0.5]} color={P.woodDark} />
        </>
      )
    case 'taiyaki':
      return (
        <>
          <Box size={[1.2, 0.14, 0.5]} pos={[-0.3, 1.09, 0.5]} color={P.iron} />
          {[-0.65, -0.3, 0.05].map((tx) => (
            <Box key={tx} size={[0.26, 0.1, 0.14]} pos={[tx, 1.2, 0.5]} color={P.gold} />
          ))}
          <Box size={[0.5, 0.16, 0.4]} pos={[0.8, 1.06, 0.5]} color={P.cream} />
          <Box size={[0.3, 0.16, 0.3]} pos={[1.1, 1.06, 0.5]} color={P.pink} />
        </>
      )
    case 'mochi':
      return (
        <>
          {[-0.9, -0.35, 0.2, 0.75].map((mx, i) => (
            <group key={mx}>
              <Box size={[0.46, 0.14, 0.34]} pos={[mx, 1.05, 0.5]} color={P.woodDark} />
              <Box size={[0.34, 0.1, 0.26]} pos={[mx, 1.17, 0.5]} color={[P.cream, P.pink, P.bamboo, P.cream][i] ?? P.cream} />
            </group>
          ))}
          <Cyl r={0.1} h={0.02} pos={[1.1, 1.03, 0.5]} color={P.warmLight} lit={1.0} seg={8} />
        </>
      )
    case 'fukubukuro':
      return (
        <>
          {/* New Year lucky bags (fukubukuro): cloth bags in clay, tangerine and sage piled on the counter, gold-tied, with a price card */}
          <Dots points={LUCKY_A} material={pencil(P.clay)} radius={0.17} />
          <Dots points={LUCKY_B} material={pencil(P.tangerine)} radius={0.15} />
          <Dots points={LUCKY_C} material={pencil(P.sageMist)} radius={0.14} />
          <Dots points={LUCKY_TIES} material={pencil(P.gold)} radius={0.05} />
          <Box size={[0.4, 0.14, 0.03]} pos={[0.95, 1.1, 0.7]} color={P.beige} kind="paper" />
        </>
      )
  }
}

/** Street-food stalls from LAYOUT.yatai. */
export function YataiStalls() {
  return (
    <>
      {LAYOUT.yatai.map((y, i) => (
        <Yatai key={i} {...y} />
      ))}
    </>
  )
}
