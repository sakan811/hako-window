import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil, pencilGradient } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld, ringPoints, useDisposable, wireGeometry, wirePoint } from './parts'
import type { V3 } from './parts'
import { InteriorDoor } from './InteriorDoor'
import { MarketHallAnnex } from './MoreAnnexes'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { Swept } from '../scenery/Swept'

const { x: HX, z: HZ } = LAYOUT.marketHall
const HALF_W = 7
const HALF_D = 3
const BASE_Y = 3.5
const APEX_Y = 5.5
const GLASS_T = 0.12
const ARC_N = 28
const FLOOR_Y = 0.06
const HALL_W = HALF_W * 2
const HALL_D = HALF_D * 2
// Circular arc through (-HALF_W, BASE_Y), (0, APEX_Y), (HALF_W, BASE_Y).
const ARC_R = (HALF_W * HALF_W + (APEX_Y - BASE_Y) ** 2) / (2 * (APEX_Y - BASE_Y))
const ARC_CY = APEX_Y - ARC_R

const archY = (x: number, r: number = ARC_R) => ARC_CY + Math.sqrt(r * r - x * x)
const arcXs = Array.from({ length: ARC_N + 1 }, (_, k) => -HALF_W + (2 * HALF_W * k) / ARC_N)
const RIB_ZS = [-2.9, -1.45, 0, 1.45, 2.9]
const COLUMN_XS = [-6, -3, 0, 3, 6]
const LANTERNS: V3[] = [-4.5, -1.5, 1.5].flatMap((x) => [
  [x, 0, -1.5] as V3,
  [x, 0, 1.5] as V3,
])
const WALL_H = 1.1
const BACK_WALL_XS = Array.from({ length: 12 }, (_, i) => -6.6 + i * 1.2)
const SIDE_WALL_ZS = [0.3, 1.2, 2.1, 2.9]
const LANTERN_GEO = new THREE.SphereGeometry(0.22, 12, 10)
const WREATH_GEO = new THREE.TorusGeometry(0.16, 0.045, 6, 12)
const TUFT_GEO = new THREE.SphereGeometry(0.11, 7, 5)
const TREE_CONES = [
  { r: 0.44, h: 0.52, y: 1.06, color: P.pine },
  { r: 0.34, h: 0.46, y: 1.42, color: P.pineLight },
  { r: 0.22, h: 0.38, y: 1.74, color: P.pine },
] as const
const TREE_CONE_GEOS = TREE_CONES.map((t) => new THREE.ConeGeometry(t.r, t.h, 7))
const SNOW_CAP_GEOS = TREE_CONES.map((t) => new THREE.ConeGeometry(t.r * 0.72, t.h * 0.38, 7))
const FINIAL_GEO = new THREE.OctahedronGeometry(0.1, 0)
const MINI_LANTERN_GEO = new THREE.SphereGeometry(0.055, 8, 6)

type WareKind = 'pottery' | 'textiles' | 'wreaths' | 'keepsakes'

interface BoothSpec {
  x: number
  z: number
  rotY: number
  width: number
  canopy: string
  wares: WareKind
}

// Cozy timber craft booths tucked along the south and east edges so the open -z front,
// the bells spot (4, -1), the sleigh (-4, -0.3) and central closing-time gathering floor stay wide open.
const BOOTHS: readonly BoothSpec[] = [
  { x: -1.5, z: 2.05, rotY: Math.PI, width: 1.8, canopy: P.tangerine, wares: 'pottery' },
  { x: 1.5, z: 2.05, rotY: Math.PI, width: 1.8, canopy: P.beige, wares: 'textiles' },
  { x: 4.4, z: 2.05, rotY: Math.PI, width: 1.8, canopy: P.clay, wares: 'wreaths' },
  { x: 6.05, z: 0.85, rotY: -Math.PI / 2, width: 1.6, canopy: P.tangerine, wares: 'keepsakes' },
]

interface NookSpec {
  x: number
  z: number
  rotY: number
  rug: string
  doubleBench: boolean
  colliderOffset: [number, number]
  colliderR: number
}

const NOOKS: readonly NookSpec[] = [
  { x: 2.55, z: 0.35, rotY: 0, rug: P.clay, doubleBench: true, colliderOffset: [0, 0], colliderR: 0.58 },
  { x: -5.9, z: -1.85, rotY: Math.PI / 2, rug: P.beige, doubleBench: false, colliderOffset: [-0.1, 0], colliderR: 0.5 },
  { x: 5.65, z: -1.65, rotY: -Math.PI / 2, rug: P.clay, doubleBench: false, colliderOffset: [0.1, 0], colliderR: 0.5 },
]

const CENTER_DISPLAY = { x: 0, z: -0.35, r: 0.8 } as const

type Span = readonly [{ x: number; y: number; z: number }, { x: number; y: number; z: number }, number]

// Overhead festoon spans weaving between the arch ribs and columns.
const FESTOON_SPANS: readonly Span[] = [
  // longitudinal runs along the vault
  ...[-4.5, -1.5, 1.5, 4.5].flatMap((x): Span[] => {
    const y = archY(x) - 0.55
    return [
      [{ x, y, z: -2.85 }, { x, y, z: 0 }, 0.24],
      [{ x, y, z: 0 }, { x, y, z: 2.85 }, 0.24],
    ]
  }),
  // cross-vault runs at z = ±1.45 following the arch height
  ...[-1.45, 1.45].flatMap((z): Span[] => [
    [{ x: -6, y: archY(-6) - 0.45, z }, { x: -3, y: archY(-3) - 0.45, z }, 0.22],
    [{ x: -3, y: archY(-3) - 0.45, z }, { x: 0, y: archY(0) - 0.45, z }, 0.22],
    [{ x: 0, y: archY(0) - 0.45, z }, { x: 3, y: archY(3) - 0.45, z }, 0.22],
    [{ x: 3, y: archY(3) - 0.45, z }, { x: 6, y: archY(6) - 0.45, z }, 0.22],
  ]),
]

const { WARM_BULBS, TANGERINE_BULBS } = (() => {
  const warm: V3[] = []
  const tangerine: V3[] = []
  let idx = 0
  for (const [a, b, sag] of FESTOON_SPANS) {
    const n = 5
    for (let i = 1; i <= n; i++) {
      const p = wirePoint(a, b, i / (n + 1), sag)
      const pt: V3 = [p.x, p.y - 0.03, p.z]
      if (idx++ % 2 === 0) warm.push(pt)
      else tangerine.push(pt)
    }
  }
  return { WARM_BULBS: warm, TANGERINE_BULBS: tangerine }
})()

const WREATH_TUFTS = ringPoints(8, 0.4, 0.56)
const WREATH_BERRIES = ringPoints(8, 0.46, 0.58)
const PARCELS: readonly { a: number; r: number; s: number; color: string }[] = [
  { a: 0.4, r: 0.58, s: 0.2, color: P.tangerine },
  { a: 1.55, r: 0.57, s: 0.24, color: P.sageMist },
  { a: 2.75, r: 0.58, s: 0.19, color: P.beige },
  { a: 4.05, r: 0.56, s: 0.22, color: P.clay },
  { a: 5.3, r: 0.58, s: 0.18, color: P.teaGreen },
]

export function MarketHall() {
  const here = useRabbit((s) => s.inside === 'marketHall')
  useEffect(() => registerFootprint('marketHall', HX, HZ, 0, HALL_W, HALL_D), [])
  const glassGeo = useDisposable(() => {
    const inner = ARC_R - GLASS_T
    const pts = [
      ...arcXs.map((x) => new THREE.Vector2(x, archY(x))),
      ...[...arcXs].reverse().map((x) => new THREE.Vector2(x, archY(x, inner))),
    ]
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: HALF_D * 2, bevelEnabled: false })
    g.translate(0, 0, -HALF_D)
    return g
  }, [])
  const glassMat = useDisposable(
    () =>
      new THREE.MeshToonMaterial({
        color: P.coolLight,
        gradientMap: pencilGradient(),
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const ribGeo = useDisposable(() => {
    const curve = new THREE.CatmullRomCurve3(arcXs.map((x) => new THREE.Vector3(x, archY(x), 0)))
    return new THREE.TubeGeometry(curve, 80, 0.09, 6, false)
  }, [])

  return (
    <group position={[HX, 0, HZ]} userData={{ interiorId: 'marketHall' }}>
      {/* rabbit-hole click target; you can see in through the glass, so people under the pointer win the click */}
      <InteriorDoor id="marketHall" W={HALL_W} D={HALL_D} H={APEX_Y} yieldToPeople />
      {here && <Swept><MarketHallAnnex /></Swept>}
      {/* cobbled floor under the hall */}
      <Box size={[HALF_W * 2, FLOOR_Y, HALF_D * 2]} pos={[0, FLOOR_Y / 2, 0]} color={P.cobble} receive />

      {/* glass barrel vault */}
      {/* (the vault lifts away while you are inside, so its ribs never cut across the room) */}
      {!here && <mesh geometry={glassGeo} material={glassMat} renderOrder={1} userData={{ noNormalPass: true }} />}
      {!here &&
        RIB_ZS.map((zc) => <mesh key={zc} geometry={ribGeo} material={pencil(P.iron)} position={[0, 0, zc]} castShadow />)}

      {/* low brick parapet on the camera-facing back and sides, so the inside stays visible (back opens cleanly into the annex while inside) */}
      {!here && (
        <>
          <Box size={[HALF_W * 2, WALL_H, 0.3]} pos={[0, WALL_H / 2, 2.85]} color={P.clay} receive />
          <Box size={[HALF_W * 2 + 0.1, 0.12, 0.42]} pos={[0, WALL_H + 0.06, 2.85]} color={P.stone} />
        </>
      )}
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.3, WALL_H, HALF_D]} pos={[s * 6.85, WALL_H / 2, 1.5]} color={P.clay} />
      ))}

      {/* cream iron columns front and back hold up the vault; the front (-Z) is open */}
      {COLUMN_XS.map((x) => (
        <HallColumn key={x} x={x} z={-2.8} solid={Math.abs(x) > 1.5} hide={here} />
      ))}
      {COLUMN_XS.map((x) => (
        <HallColumn key={`b${x}`} x={x} z={2.6} solid={false} hide={here} />
      ))}

      {/* hanging lantern globes & overhead interior festoon lights */}
      {!here && LANTERNS.map(([x, , z]) => (
        <Lantern key={`${x},${z}`} x={x} z={z} />
      ))}
      {!here && <InteriorFestoons />}

      {/* indoor craft booths along the south and east interior edges */}
      {BOOTHS.map((b, i) => (
        <CraftBooth key={`booth${i}`} {...b} />
      ))}

      {/* warm string-lit seating nooks */}
      {NOOKS.map((n, i) => (
        <SeatingNook key={`nook${i}`} {...n} />
      ))}

      {/* compact central winter display leaving wide walkways all around */}
      <CentralDisplay />

      {/* colliders: back wall and side walls only, never the open front */}
      {BACK_WALL_XS.map((x) => (
        <Collide key={`bw${x}`} x={HX + x} z={HZ + 2.7} r={0.6} />
      ))}
      {[-1, 1].flatMap((s) =>
        SIDE_WALL_ZS.map((z) => <Collide key={`sw${s}${z}`} x={HX + s * 6.9} z={HZ + z} r={0.6} />),
      )}
    </group>
  )
}

function HallColumn({ x, z, solid = true, hide = false }: { x: number; z: number; solid?: boolean; hide?: boolean }) {
  const top = archY(x) - GLASS_T
  // walk-through columns (not solid) get a low plinth so an NPC crossing it does not step up 0.2 m
  const base = solid ? 0.2 : 0.09
  const shaft = top - 0.15 - base
  return (
    <>
      {!hide && (
        <>
          <Box size={[0.6, base, 0.6]} pos={[x, base / 2, z]} color={P.cream} />
          <Cyl r={0.22} h={shaft} pos={[x, base + shaft / 2, z]} color={P.cream} seg={10} />
          <Box size={[0.56, 0.22, 0.56]} pos={[x, top - 0.15, z]} color={P.cream} />
        </>
      )}
      {solid && <Collide x={HX + x} z={HZ + z} r={0.3} />}
    </>
  )
}

function Lantern({ x, z }: { x: number; z: number }) {
  const top = archY(x) - 0.1
  const cy = top - 1.1
  const rodTop = top
  const rodBottom = cy + 0.22
  return (
    <>
      <Cyl r={0.02} h={rodTop - rodBottom} pos={[x, (rodTop + rodBottom) / 2, z]} color={P.iron} seg={4} />
      <mesh position={[x, cy, z]} geometry={LANTERN_GEO} material={glow(P.warmLight, 2.4)} />
    </>
  )
}

function InteriorFestoons() {
  const wires = useMemo(() => FESTOON_SPANS.map(([a, b, sag]) => wireGeometry(a, b, sag)), [])
  useEffect(() => () => wires.forEach((w) => w.dispose()), [wires])
  const wireMat = pencil(P.iron)
  return (
    <>
      {wires.map((geo, i) => (
        <mesh key={i} geometry={geo} material={wireMat} />
      ))}
      <Dots points={WARM_BULBS} material={glow(P.warmLight, 2.6)} radius={0.045} />
      <Dots points={TANGERINE_BULBS} material={glow(P.tangerine, 2.1)} radius={0.042} />
    </>
  )
}

function CraftBooth({ x, z, rotY, width, canopy, wares }: BoothSpec) {
  const halfW = width / 2
  const postX = halfW - 0.08
  const colOff = width * 0.25
  const [c1x, c1z] = localToWorld(HX + x, HZ + z, rotY, -colOff, 0)
  const [c2x, c2z] = localToWorld(HX + x, HZ + z, rotY, colOff, 0)
  const colR = width >= 1.75 ? 0.48 : 0.46

  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* timber counter resting on the cobble floor (y = 0.06..0.78) */}
        <Box size={[width, 0.72, 0.68]} pos={[0, FLOOR_Y + 0.36, 0]} color={P.wood} receive />
        <Box size={[width - 0.14, 0.54, 0.04]} pos={[0, FLOOR_Y + 0.36, 0.35]} color={P.woodDark} />
        {/* countertop plank overhang (y = 0.78..0.84) */}
        <Box size={[width + 0.1, 0.06, 0.78]} pos={[0, 0.81, 0.02]} color={P.kraft} receive />

        {/* four timber corner posts */}
        {[-postX, postX].flatMap((px) =>
          [-0.28, 0.28].map((pz) => (
            <Box key={`${px},${pz}`} size={[0.07, 1.12, 0.07]} pos={[px, 1.4, pz]} color={P.woodDark} />
          )),
        )}

        {/* back display shelf (y = 1.24..1.29) */}
        <Box size={[width - 0.18, 0.05, 0.22]} pos={[0, 1.265, -0.22]} color={P.woodDark} />

        {/* Pastel Comfort sloped cloth canopy & scalloped valance */}
        <Box size={[width + 0.22, 0.06, 0.96]} pos={[0, 1.98, 0.04]} rot={[0.16, 0, 0]} color={canopy} kind="paper" />
        <Box size={[width + 0.2, 0.13, 0.04]} pos={[0, 1.85, 0.5]} color={P.beige} kind="paper" />

        {/* warm under-canopy glow bar */}
        <Box size={[width - 0.28, 0.05, 0.07]} pos={[0, 1.88, 0.18]} color={P.warmLight} lit={2.3} />

        {/* handmade wares */}
        <BoothWares kind={wares} />
      </group>
      <Collide x={c1x} z={c1z} r={colR} />
      <Collide x={c2x} z={c2z} r={colR} />
    </>
  )
}

function BoothWares({ kind }: { kind: WareKind }) {
  const cy = 0.84 // countertop top
  const sy = 1.29 // back shelf top

  if (kind === 'pottery') {
    return (
      <>
        {/* ceramic mugs along the front left */}
        <Cyl r={0.055} h={0.11} pos={[-0.58, cy + 0.055, 0.14]} color={P.cream} seg={8} />
        <Cyl r={0.055} h={0.11} pos={[-0.42, cy + 0.055, 0.18]} color={P.sageMist} seg={8} />
        <Cyl r={0.055} h={0.11} pos={[-0.26, cy + 0.055, 0.13]} color={P.tangerine} seg={8} />
        <Cyl r={0.055} h={0.11} pos={[-0.48, cy + 0.055, -0.02]} color={P.clay} seg={8} />
        {/* tall ceramic vases on the right */}
        <Cyl r={0.08} h={0.24} pos={[0.25, cy + 0.12, 0.06]} color={P.teal} seg={10} />
        <Cyl r={0.05} h={0.08} pos={[0.25, cy + 0.28, 0.06]} color={P.teal} seg={10} />
        <Cyl r={0.07} h={0.2} pos={[0.48, cy + 0.1, 0.12]} color={P.beige} seg={10} />
        <Cyl r={0.065} h={0.16} pos={[0.62, cy + 0.08, -0.02]} color={P.clayLight} seg={10} />
        {/* stacked bowls on back shelf */}
        <Cyl r={0.09} h={0.07} pos={[-0.36, sy + 0.035, -0.22]} color={P.cream} seg={10} />
        <Cyl r={0.08} h={0.06} pos={[-0.36, sy + 0.1, -0.22]} color={P.sageMist} seg={10} />
        <Cyl r={0.07} h={0.18} pos={[0.32, sy + 0.09, -0.22]} color={P.tangerine} seg={10} />
      </>
    )
  }

  if (kind === 'textiles') {
    return (
      <>
        {/* folded knitted scarves on the left */}
        <Box size={[0.3, 0.07, 0.22]} pos={[-0.5, cy + 0.035, 0.1]} color={P.tangerine} kind="paper" />
        <Box size={[0.28, 0.07, 0.2]} pos={[-0.5, cy + 0.105, 0.1]} color={P.beige} kind="paper" />
        <Box size={[0.26, 0.06, 0.19]} pos={[-0.5, cy + 0.17, 0.1]} color={P.clay} kind="paper" />
        <Box size={[0.28, 0.07, 0.2]} pos={[-0.14, cy + 0.035, 0.12]} color={P.sageMist} kind="paper" />
        <Box size={[0.26, 0.06, 0.18]} pos={[-0.14, cy + 0.1, 0.12]} color={P.tangerine} kind="paper" />
        {/* wooden tray of spiced pastries on the right */}
        <Box size={[0.56, 0.03, 0.36]} pos={[0.38, cy + 0.015, 0.1]} color={P.woodDark} />
        {[
          [0.22, 0.04],
          [0.38, 0.04],
          [0.54, 0.04],
          [0.3, 0.18],
          [0.46, 0.18],
        ].map(([px, pz], i) => (
          <group key={i}>
            <Cyl r={0.055} h={0.06} pos={[px, cy + 0.06, pz]} color={i % 2 === 0 ? P.kraft : P.cocoa} seg={8} />
            <Cyl r={0.035} h={0.018} pos={[px, cy + 0.099, pz]} color={P.snow} seg={8} />
          </group>
        ))}
        {/* rolled scarves on back shelf */}
        <Cyl r={0.055} h={0.24} pos={[-0.3, sy + 0.055, -0.22]} rot={[0, 0, Math.PI / 2]} color={P.clay} seg={8} />
        <Cyl r={0.055} h={0.24} pos={[0.04, sy + 0.055, -0.22]} rot={[0, 0, Math.PI / 2]} color={P.sageMist} seg={8} />
        <Cyl r={0.055} h={0.24} pos={[0.38, sy + 0.055, -0.22]} rot={[0, 0, Math.PI / 2]} color={P.tangerine} seg={8} />
      </>
    )
  }

  if (kind === 'wreaths') {
    const pineMat = pencil(P.pine, { kind: 'foliage' })
    return (
      <>
        {/* woven evergreen wreaths on display */}
        {[-0.44, 0.0, 0.44].map((wx, i) => (
          <group key={i} position={[wx, sy + 0.18, -0.2]}>
            <mesh geometry={WREATH_GEO} material={pineMat} castShadow />
            <Box size={[0.09, 0.06, 0.05]} pos={[0, -0.15, 0.04]} color={i === 1 ? P.gold : P.tangerine} />
          </group>
        ))}
        {/* glowing miniature paper lanterns on the counter */}
        {[-0.45, 0.45].map((lx, i) => (
          <group key={i} position={[lx, cy, 0.12]}>
            <Cyl r={0.08} h={0.18} pos={[0, 0.1, 0]} color={i === 0 ? P.tangerine : P.warmLight} lit={2.0} seg={10} />
            <Cyl r={0.065} h={0.025} pos={[0, 0.012, 0]} color={P.iron} seg={8} />
            <Cyl r={0.065} h={0.025} pos={[0, 0.2, 0]} color={P.iron} seg={8} />
          </group>
        ))}
        {/* flat wreath resting on the center of the counter */}
        <mesh position={[0, cy + 0.05, 0.1]} rotation={[Math.PI / 2, 0, 0]} geometry={WREATH_GEO} material={pineMat} castShadow />
      </>
    )
  }

  // keepsakes (east booth)
  return (
    <>
      <Box size={[0.2, 0.16, 0.2]} pos={[-0.4, cy + 0.08, 0.1]} color={P.sageMist} />
      <Box size={[0.21, 0.025, 0.05]} pos={[-0.4, cy + 0.17, 0.1]} color={P.gold} />
      <Box size={[0.16, 0.14, 0.16]} pos={[-0.14, cy + 0.07, 0.14]} color={P.clay} />
      <Box size={[0.17, 0.025, 0.04]} pos={[-0.14, cy + 0.15, 0.14]} color={P.gold} />
      <Cyl r={0.055} h={0.11} pos={[0.22, cy + 0.055, 0.12]} color={P.cream} seg={8} />
      <Cyl r={0.055} h={0.11} pos={[0.38, cy + 0.055, 0.08]} color={P.tangerine} seg={8} />
      {/* small glowing lantern on back shelf */}
      <Cyl r={0.075} h={0.16} pos={[0, sy + 0.09, -0.22]} color={P.tangerine} lit={2.1} seg={8} />
      <Cyl r={0.06} h={0.025} pos={[0, sy + 0.18, -0.22]} color={P.iron} seg={8} />
    </>
  )
}

function SeatingNook({ x, z, rotY, rug, doubleBench, colliderOffset, colliderR }: NookSpec) {
  const rugW = doubleBench ? 1.45 : 1.1
  const rugD = doubleBench ? 1.15 : 1.05
  const rugY = FLOOR_Y + 0.02 // bottom at 0.07 (>= 10mm above cobble floor 0.06), top at 0.09
  const rugTop = rugY + 0.01
  const tw = doubleBench ? 0.72 : 0.56
  const td = doubleBench ? 0.48 : 0.44
  const trimColor = rug === P.clay ? P.beige : P.clayLight

  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* warm floor rug + non-overlapping woven border strips */}
        <Box size={[rugW, 0.02, rugD]} pos={[0, rugY, 0]} color={rug} kind="paper" receive />
        <Box size={[rugW, 0.02, 0.08]} pos={[0, rugY, -(rugD / 2 + 0.045)]} color={trimColor} kind="paper" receive />
        <Box size={[rugW, 0.02, 0.08]} pos={[0, rugY, rugD / 2 + 0.045]} color={trimColor} kind="paper" receive />

        {/* timber table */}
        <Box size={[tw, 0.06, td]} pos={[0, 0.57, 0]} color={P.wood} receive />
        {[-(tw / 2 - 0.06), tw / 2 - 0.06].flatMap((lx) =>
          [-(td / 2 - 0.06), td / 2 - 0.06].map((lz) => (
            <Box key={`${lx},${lz}`} size={[0.055, 0.54 - rugTop, 0.055]} pos={[lx, (0.54 + rugTop) / 2, lz]} color={P.woodDark} />
          )),
        )}

        {/* tiny glowing table lantern & mugs */}
        <Cyl r={0.065} h={0.025} pos={[0, 0.612, 0]} color={P.iron} seg={8} />
        <Cyl r={0.05} h={0.13} pos={[0, 0.69, 0]} color={P.tangerine} lit={2.3} seg={8} />
        <Cyl r={0.06} h={0.022} pos={[0, 0.766, 0]} color={P.iron} seg={8} />
        <Cyl r={0.04} h={0.08} pos={[-0.18, 0.64, 0.08]} color={P.cream} seg={8} />
        <Cyl r={0.04} h={0.08} pos={[0.17, 0.64, -0.06]} color={P.sageMist} seg={8} />

        {/* timber bench(es) */}
        <NookBench z={-0.42} width={doubleBench ? 0.68 : 0.56} rugTop={rugTop} back={!doubleBench} />
        {doubleBench && <NookBench z={0.42} width={0.68} rugTop={rugTop} back={false} />}
      </group>
      <Collide x={HX + x + colliderOffset[0]} z={HZ + z + colliderOffset[1]} r={colliderR} />
    </>
  )
}

function NookBench({ z, width, rugTop, back }: { z: number; width: number; rugTop: number; back: boolean }) {
  const legH = 0.33 - rugTop
  const lx = width / 2 - 0.08
  return (
    <group position={[0, 0, z]}>
      <Box size={[width, 0.05, 0.24]} pos={[0, 0.355, 0]} color={P.wood} receive />
      {[-lx, lx].map((px) => (
        <Box key={px} size={[0.06, legH, 0.2]} pos={[px, rugTop + legH / 2, 0]} color={P.woodDark} />
      ))}
      {back && (
        <>
          <Box size={[width, 0.09, 0.04]} pos={[0, 0.56, -0.1]} color={P.wood} />
          {[-lx, lx].map((px) => (
            <Box key={`b${px}`} size={[0.045, 0.22, 0.045]} pos={[px, 0.47, -0.1]} color={P.woodDark} />
          ))}
        </>
      )}
    </group>
  )
}

function CentralDisplay() {
  const pineMat = pencil(P.pine, { kind: 'foliage' })
  const pineLightMat = pencil(P.pineLight, { kind: 'foliage' })
  const snowMat = pencil(P.snow, { kind: 'snow' })
  const berryMat = pencil(P.tangerine)
  const goldGlow = glow(P.goldLight, 2.4)
  const lanternGlow = glow(P.warmLight, 2.5)

  return (
    <>
      <group position={[CENTER_DISPLAY.x, 0, CENTER_DISPLAY.z]}>
        {/* tiered octagonal wooden plinth resting on the cobble floor */}
        <Cyl r={0.75} h={0.22} pos={[0, FLOOR_Y + 0.11, 0]} color={P.woodDark} seg={8} receive />
        <Cyl r={0.765} h={0.035} pos={[0, FLOOR_Y + 0.2, 0]} color={P.gold} seg={8} />
        <Cyl r={0.48} h={0.22} pos={[0, FLOOR_Y + 0.33, 0]} color={P.wood} seg={8} receive />
        <Cyl r={0.5} h={0.04} pos={[0, FLOOR_Y + 0.46, 0]} color={P.snow} seg={8} />

        {/* snow-dusted pine wreath ring on the upper tier */}
        {WREATH_TUFTS.map((p, i) => (
          <mesh key={`t${i}`} position={p} geometry={TUFT_GEO} material={i % 2 === 0 ? pineMat : pineLightMat} castShadow />
        ))}
        <Dots points={WREATH_BERRIES} material={berryMat} radius={0.038} />

        {/* miniature lantern tree */}
        <Cyl r={0.075} h={0.36} pos={[0, 0.72, 0]} color={P.woodDark} seg={8} />
        {TREE_CONES.map((t, i) => (
          <group key={`c${i}`}>
            <mesh position={[0, t.y, 0]} geometry={TREE_CONE_GEOS[i]} material={i % 2 === 0 ? pineMat : pineLightMat} castShadow />
            <mesh position={[0, t.y + t.h * 0.32, 0]} geometry={SNOW_CAP_GEOS[i]} material={snowMat} />
          </group>
        ))}

        {/* four delicate iron arms holding tiny glowing lanterns */}
        <Box size={[0.76, 0.025, 0.025]} pos={[0, 1.32, 0]} color={P.iron} />
        <Box size={[0.025, 0.025, 0.76]} pos={[0, 1.335, 0]} color={P.iron} />
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, i) => {
          const lx = Math.cos(a) * 0.38
          const lz = Math.sin(a) * 0.38
          return (
            <group key={`la${i}`}>
              <Cyl r={0.012} h={0.1} pos={[lx, 1.26, lz]} color={P.iron} seg={4} />
              <mesh position={[lx, 1.18, lz]} geometry={MINI_LANTERN_GEO} material={lanternGlow} />
            </group>
          )
        })}

        {/* glowing star finial */}
        <mesh position={[0, 2.04, 0]} geometry={FINIAL_GEO} material={goldGlow} />

        {/* tiny wrapped gift parcels on the lower plinth ledge (y = 0.28) */}
        {PARCELS.map((p, i) => {
          const px = Math.cos(p.a) * p.r
          const pz = Math.sin(p.a) * p.r
          const py = FLOOR_Y + 0.22 + p.s / 2
          return (
            <group key={`p${i}`} position={[px, 0, pz]} rotation={[0, -p.a, 0]}>
              <Box size={[p.s, p.s, p.s]} pos={[0, py, 0]} color={p.color} />
              <Box size={[p.s + 0.015, 0.02, 0.045]} pos={[0, py + p.s / 2 + 0.01, 0]} color={P.gold} />
              <Box size={[0.045, 0.02, p.s + 0.015]} pos={[0, py + p.s / 2 + 0.022, 0]} color={P.gold} />
            </group>
          )
        })}
      </group>
      <Collide x={HX + CENTER_DISPLAY.x} z={HZ + CENTER_DISPLAY.z} r={CENTER_DISPLAY.r} />
    </>
  )
}
