import * as THREE from 'three'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { BOOTH_R, Box, boothRing, Collide, Cyl, Dots, StallShutter } from './parts'
import type { V3 } from './parts'
import { stallKey } from './shutterState'
import { ChaletInterior } from './StallInterior'

interface MarketStallProps {
  x: number
  z: number
  rotY: number
  variant: number
  fair?: boolean
}

// Stall-local frame: the open counter faces +Z. Floor at y=0, eaves at y=2.
const EAVE_Y = 2.0
const RIDGE_Y = 3.1
const SLOPE = Math.atan2(RIDGE_Y - EAVE_Y, 1.8)
const STRIPES = 6

const KINDS = ['toys', 'scarves', 'sweets', 'wine'] as const
type Kind = (typeof KINDS)[number]

const PLUSH_BODIES: V3[] = [
  [0.1, 1.11, 0.4],
  [0.35, 1.11, 0.6],
  [0.75, 1.11, 0.3],
]
const PLUSH_HEADS: V3[] = PLUSH_BODIES.map(([x, y, z]) => [x, y + 0.19, z] as V3)
const CANDY_PINK: V3[] = [
  [-0.9, 1.22, 0.62],
  [-0.45, 1.22, 0.6],
]
const CANDY_TEAL: V3[] = [
  [0.05, 1.22, 0.6],
  [0.5, 1.22, 0.62],
]
const EAVE_BULBS: V3[] = [1, -1].flatMap((s) =>
  Array.from({ length: 9 }, (_, i) => [s * 1.78, 1.92, -1 + i * 0.25] as V3),
)
const SCARF_COLORS = [P.tangerine, P.teal, P.coatMustard, P.pink, P.coatGreen]
const CUPS: V3[] = [
  [0.6, 1.045, 0.3],
  [0.85, 1.045, 0.45],
  [0.6, 1.045, 0.6],
]

// Shared across all MarketStall instances (avoids 12 duplicate ExtrudeGeometry + TubeGeometry buffers).
const GABLE_GEO = (() => {
  const s = new THREE.Shape()
  s.moveTo(-1.5, 0)
  s.lineTo(1.5, 0)
  s.lineTo(0, RIDGE_Y - EAVE_Y)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false })
})()
const GARLAND_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.4, 1.98, 1.1),
  new THREE.Vector3(-0.7, 1.82, 1.14),
  new THREE.Vector3(0, 1.76, 1.15),
  new THREE.Vector3(0.7, 1.82, 1.14),
  new THREE.Vector3(1.4, 1.98, 1.1),
])
const GARLAND_GEO = new THREE.TubeGeometry(GARLAND_CURVE, 24, 0.06, 6, false)
const GARLAND_BERRIES: V3[] = Array.from({ length: 7 }, (_, i) => {
  const p = GARLAND_CURVE.getPoint((i + 1) / 8)
  return [p.x, p.y - 0.02, p.z + 0.05] as V3
})

export function MarketStall({ x, z, rotY, variant, fair = false }: MarketStallProps) {
  const kind: Kind = KINDS[((variant % KINDS.length) + KINDS.length) % KINDS.length]
  const gableGeo = GABLE_GEO
  const garlandGeo = GARLAND_GEO
  const berries = GARLAND_BERRIES

  // ring round the counter, back wall and posts: the keeper stands inside (local (0, 0.05)), see characters/staffData.ts
  const colliders = boothRing(x, z, rotY, 1.45, 0.9, -0.92)

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* floor + walls */}
      <Box size={[3.0, 0.1, 2.0]} pos={[0, 0.05, 0]} color={P.woodDark} receive />
      <Box size={[3.0, 2.0, 0.12]} pos={[0, 1.0, -0.94]} color={P.wood} />
      <Box size={[0.12, 2.0, 2.0]} pos={[-1.44, 1.0, 0]} color={P.wood} />
      <Box size={[0.12, 2.0, 2.0]} pos={[1.44, 1.0, 0]} color={P.wood} />
      {[0.4, 0.8, 1.2, 1.6].map((y) => (
        <group key={y}>
          <Box size={[2.9, 0.035, 0.03]} pos={[0, y, -1.01]} color={P.woodDark} />
          <Box size={[0.03, 0.035, 1.96]} pos={[-1.51, y, 0]} color={P.woodDark} />
          <Box size={[0.03, 0.035, 1.96]} pos={[1.51, y, 0]} color={P.woodDark} />
        </group>
      ))}

      {/* gable ends (triangles facing front and back) */}
      <mesh geometry={gableGeo} material={pencil(P.cream)} position={[0, EAVE_Y, 0.9]} castShadow />
      <mesh geometry={gableGeo} material={pencil(P.cream)} position={[0, EAVE_Y, -1.0]} castShadow />

      {/* slate-blue tiled roof, two slopes with tile rows and a ridge */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[2.2, 0.1, 2.3]} pos={[s * 0.9, 2.55, 0]} rot={[0, 0, -s * SLOPE]} color={P.roofBlue} />
          {[0.2, 0.4, 0.6, 0.8].map((t) => (
            <Box
              key={t}
              size={[0.05, 0.05, 2.28]}
              pos={[s * 1.8 * t + s * 0.07 * Math.sin(SLOPE), RIDGE_Y - 1.1 * t + 0.07 * Math.cos(SLOPE), 0]}
              rot={[0, 0, -s * SLOPE]}
              color={P.roof}
            />
          ))}
        </group>
      ))}
      {/* snow settled along the upper half of each slope */}
      {[1, -1].map((s) => (
        <Box
          key={`snow${s}`}
          size={[1.3, 0.07, 2.2]}
          pos={[s * (1.8 * 0.31 + 0.1 * Math.sin(SLOPE)), RIDGE_Y - 1.1 * 0.31 + 0.1 * Math.cos(SLOPE), 0]}
          rot={[0, 0, -s * SLOPE]}
          color={P.snow}
        />
      ))}
      <Box size={[0.16, 0.12, 2.3]} pos={[0, RIDGE_Y + 0.02, 0]} color={P.roof} />

      {/* warm fairy bulbs along the eaves */}
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.0)} radius={0.05} />

      {/* counter */}
      <Box size={[2.9, 0.08, 0.55]} pos={[0, 0.94, 0.5]} color={P.wood} />
      <Box size={[2.8, 0.82, 0.1]} pos={[0, 0.47, 0.78]} color={P.wood} receive />
      {[0.3, 0.6].map((y) => (
        <Box key={y} size={[2.82, 0.03, 0.02]} pos={[0, y, 0.84]} color={P.woodDark} />
      ))}

      <ChaletInterior kind={kind} />
      <Goods kind={kind} />

      {/* front beam, pine garland with berries, hanging sign */}
      <Box size={[3.1, 0.12, 0.14]} pos={[0, 2.04, 1.0]} color={P.woodDark} />
      <StallShutter stallKey={stallKey(x, z)} width={2.74} height={1.0} topY={1.98} z={0.88} />
      <mesh geometry={garlandGeo} material={pencil(P.pine, { kind: 'foliage' })} castShadow />
      <Dots points={berries} material={pencil(P.tangerine)} radius={0.045} />
      <Box size={[0.66, 0.34, 0.03]} pos={[-0.9, 1.5, 1.0]} color={P.woodDark} />
      <Box size={[0.6, 0.28, 0.04]} pos={[-0.9, 1.5, 1.03]} color={P.cream} />
      <Box size={[0.015, 0.3, 0.015]} pos={[-1.0, 1.8, 1.02]} color={P.woodDark} />
      <Box size={[0.015, 0.3, 0.015]} pos={[-0.8, 1.8, 1.02]} color={P.woodDark} />

      {/* fair stalls: striped tangerine/beige awning over the opening */}
      {fair &&
        Array.from({ length: STRIPES }, (_, i) => (
          <Box
            key={i}
            size={[0.5, 0.05, 1.1]}
            pos={[i * 0.5 - 1.25, 1.73, 1.495]}
            rot={[Math.atan(0.52 / 0.93), 0, 0]}
            color={i % 2 === 0 ? P.tangerine : P.beige}
            kind="paper"
          />
        ))}

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={BOOTH_R} />
      ))}
    </group>
  )
}

function Goods({ kind }: { kind: Kind }) {
  switch (kind) {
    case 'toys':
      return (
        <>
          <Box size={[0.4, 0.16, 0.3]} pos={[-0.9, 1.06, 0.45]} color={P.teal} />
          <Box size={[0.3, 0.16, 0.26]} pos={[-0.92, 1.24, 0.45]} color={P.gold} />
          <Box size={[0.36, 0.2, 0.3]} pos={[-0.2, 1.08, 0.5]} color={P.purple} />
          <Box size={[0.3, 0.18, 0.28]} pos={[0.5, 1.07, 0.42]} color={P.cream} />
          <Dots points={PLUSH_BODIES} material={pencil(P.clay)} radius={0.13} />
          <Dots points={PLUSH_HEADS} material={pencil(P.beige)} radius={0.075} />
        </>
      )
    case 'scarves':
      return (
        <>
          <Box size={[2.6, 0.05, 0.05]} pos={[0, 1.74, 0.4]} color={P.woodDark} />
          {SCARF_COLORS.map((c, i) => (
            <Box key={i} size={[0.16, 0.75, 0.03]} pos={[-1.1 + i * 0.45, 1.36, 0.42]} color={c} />
          ))}
          <Box size={[0.4, 0.16, 0.4]} pos={[1.1, 1.06, 0.5]} color={P.clay} />
          <Box size={[0.34, 0.14, 0.36]} pos={[1.1, 1.22, 0.5]} color={P.beige} />
        </>
      )
    case 'sweets':
      return (
        <>
          <Box size={[0.42, 0.16, 0.3]} pos={[-1.0, 1.06, 0.45]} color={P.pink} />
          <Box size={[0.42, 0.16, 0.3]} pos={[-0.5, 1.06, 0.45]} color={P.cream} />
          <Box size={[0.42, 0.16, 0.3]} pos={[0.0, 1.06, 0.45]} color={P.teal} />
          <Box size={[0.42, 0.16, 0.3]} pos={[0.5, 1.06, 0.45]} color={P.gold} />
          <Dots points={CANDY_PINK} material={pencil(P.pink)} radius={0.08} />
          <Dots points={CANDY_TEAL} material={pencil(P.teal)} radius={0.08} />
        </>
      )
    case 'wine':
      return (
        <>
          <Cyl r={0.3} h={0.55} pos={[-0.8, 1.255, 0.45]} color={P.woodDark} seg={14} />
          <Cyl r={0.2} h={0.3} pos={[0.2, 1.13, 0.45]} color={P.gold} />
          {CUPS.map((p, i) => (
            <Cyl key={i} r={0.08} h={0.13} pos={[p[0], p[1], p[2]]} color={P.cream} seg={8} />
          ))}
          <Cyl r={0.19} h={0.02} pos={[0.2, 1.29, 0.45]} color={P.clayDeep} lit={0.8} />
        </>
      )
  }
}
