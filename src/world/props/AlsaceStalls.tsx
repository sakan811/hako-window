import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { BOOTH_R, Box, boothRing, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { StallBacks } from './StallBacks'
import { MarketStall } from './MarketStall'

export type AlsaceKind = 'bredele' | 'vinchaud' | 'bretzel' | 'pain' | 'baubles'
const MARKET_KINDS = ['toys', 'scarves', 'sweets', 'wine'] as const

// Stall-local frame: the open counter faces +z (towards the giant tree). Floor at y 0, eaves at y 2.
const EAVE_Y = 2.0
const RIDGE_Y = 3.1
const SLOPE = Math.atan2(RIDGE_Y - EAVE_Y, 1.8)
const STRIPES = 6

const GABLE_GEO = (() => {
  const s = new THREE.Shape()
  s.moveTo(-1.5, 0)
  s.lineTo(1.5, 0)
  s.lineTo(0, RIDGE_Y - EAVE_Y)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false })
})()
const GARLAND_GEO = (() => {
  const c = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.4, 1.98, 1.1),
    new THREE.Vector3(-0.7, 1.82, 1.14),
    new THREE.Vector3(0, 1.76, 1.15),
    new THREE.Vector3(0.7, 1.82, 1.14),
    new THREE.Vector3(1.4, 1.98, 1.1),
  ])
  return new THREE.TubeGeometry(c, 24, 0.06, 6, false)
})()
const EAVE_BULBS: V3[] = [1, -1].flatMap((s) => Array.from({ length: 9 }, (_, i) => [s * 1.78, 1.92, -1 + i * 0.25] as V3))
const PRETZEL = new THREE.TorusGeometry(0.11, 0.032, 6, 12)

const BAUBLE_COLS = [P.gold, P.clay, P.teal, P.pink, P.tangerine, P.cream]
const BAUBLES: V3[] = Array.from({ length: 14 }, (_, i) => [-1.2 + (i % 7) * 0.4, 1.15 + (i < 7 ? 0.28 : 0), 0.62] as V3)
const COOKIES_GOLD: V3[] = [[-0.95, 1.1, 0.5], [-0.82, 1.1, 0.42], [-0.9, 1.1, 0.62], [-0.05, 1.1, 0.48], [0.08, 1.1, 0.58]]
const COOKIES_RED: V3[] = [[-0.5, 1.1, 0.5], [-0.38, 1.1, 0.6], [0.55, 1.1, 0.46], [0.7, 1.1, 0.56]]
const STEAM: V3[] = [[-0.8, 1.7, 0.45], [-0.76, 1.88, 0.48], [-0.82, 2.04, 0.44]]
const MUGS: V3[] = [[0.4, 1.045, 0.35], [0.7, 1.045, 0.5], [0.95, 1.045, 0.35]]

function Goods({ kind }: { kind: AlsaceKind }) {
  const pretzels = useMemo(
    () => instanced(PRETZEL, pencil(P.kraft), Array.from({ length: 9 }, (_, i) => xf(-1.1 + (i % 3) * 0.46, 1.38 + Math.floor(i / 3) * 0.28, 0.46, { rx: 0.2, rz: (i % 2) * 0.15 }))),
    [],
  )
  switch (kind) {
    case 'bredele':
      return (
        <>
          {[-0.9, -0.45, 0, 0.55].map((x, i) => (
            <group key={x}>
              <Cyl r={0.22} h={0.12} pos={[x, 1.0, 0.5]} color={i % 2 ? P.clayLight : P.beige} seg={12} />
              <Cyl r={0.2} h={0.03} pos={[x, 1.07, 0.5]} color={P.cocoa} seg={12} />
            </group>
          ))}
          <Dots points={COOKIES_GOLD} material={pencil(P.gold)} radius={0.07} />
          <Dots points={COOKIES_RED} material={pencil(P.tangerine)} radius={0.07} />
          <Box size={[0.3, 0.3, 0.3]} pos={[1.1, 1.13, 0.45]} color={P.clay} />
          <Box size={[0.26, 0.2, 0.26]} pos={[1.1, 1.38, 0.45]} color={P.cream} />
        </>
      )
    case 'vinchaud':
      return (
        <>
          <Cyl r={0.32} h={0.55} pos={[-0.85, 1.255, 0.42]} color={P.carrot} seg={14} />
          <Cyl r={0.29} h={0.02} pos={[-0.85, 1.54, 0.42]} color={P.clayDeep} lit={1.2} seg={14} />
          <Dots points={STEAM} material={pencil(P.beige)} radius={0.07} />
          {MUGS.map((p, i) => (
            <Cyl key={i} r={0.08} h={0.13} pos={p} color={P.cream} seg={8} />
          ))}
          {[-0.2, 0.0, 0.2].map((x) => (
            <Cyl key={x} r={0.07} h={0.4} pos={[x, 1.2, 0.62]} color={P.pine} seg={8} />
          ))}
        </>
      )
    case 'bretzel':
      return (
        <>
          <Box size={[2.2, 0.04, 0.04]} pos={[0, 1.78, 0.46]} color={P.woodDark} />
          <primitive object={pretzels} />
          <Box size={[0.6, 0.18, 0.4]} pos={[0.95, 1.07, 0.5]} color={P.kraft} />
          <Box size={[0.5, 0.14, 0.34]} pos={[0.95, 1.23, 0.5]} color={P.beige} />
        </>
      )
    case 'pain':
      return (
        <>
          {[-0.95, -0.4, 0.15].map((x) => (
            <Box key={x} size={[0.46, 0.2, 0.3]} pos={[x, 1.08, 0.5]} color={P.cocoa} />
          ))}
          {[-0.95, -0.4, 0.15].map((x) => (
            <Box key={`i${x}`} size={[0.38, 0.03, 0.04]} pos={[x, 1.2, 0.5]} color={P.cream} />
          ))}
          <Box size={[0.36, 0.34, 0.1]} pos={[0.85, 1.2, 0.45]} color={P.clay} rot={[0.1, 0, 0.1]} />
          <Box size={[0.3, 0.28, 0.1]} pos={[0.85, 1.2, 0.51]} color={P.cocoa} rot={[0.1, 0, 0.1]} />
        </>
      )
    case 'baubles':
      return (
        <>
          <Box size={[2.6, 0.04, 0.04]} pos={[0, 1.78, 0.62]} color={P.woodDark} />
          {BAUBLE_COLS.map((c, i) => (
            <Dots key={i} points={BAUBLES.filter((_, k) => k % BAUBLE_COLS.length === i)} material={pencil(c)} radius={0.11} />
          ))}
        </>
      )
  }
}

/** Sign colour per kind (the board hanging at the left of the front beam). */
const SIGN: Record<AlsaceKind, string> = { bredele: P.gold, vinchaud: P.clay, bretzel: P.kraft, pain: P.cocoa, baubles: P.teal }

/** An Alsatian market chalet: timber, red-and-cream striped awning, a tiled snowy roof, glow bulbs under the eaves. */
export function AlsaceChalet({ x, z, rotY, kind }: { x: number; z: number; rotY: number; kind: AlsaceKind }) {
  const colliders = boothRing(x, z, rotY, 1.45, 0.9, -0.92)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[3.0, 0.1, 2.0]} pos={[0, 0.05, 0]} color={P.woodDark} receive />
      <Box size={[3.0, 2.0, 0.12]} pos={[0, 1.0, -0.94]} color={P.wood} />
      <Box size={[0.12, 2.0, 2.0]} pos={[-1.44, 1.0, 0]} color={P.wood} />
      <Box size={[0.12, 2.0, 2.0]} pos={[1.44, 1.0, 0]} color={P.wood} />
      {[0.4, 0.8, 1.2, 1.6].map((y) => (
        <group key={y}>
          <Box size={[0.03, 0.035, 1.96]} pos={[-1.51, y, 0]} color={P.woodDark} />
          <Box size={[0.03, 0.035, 1.96]} pos={[1.51, y, 0]} color={P.woodDark} />
        </group>
      ))}
      <mesh geometry={GABLE_GEO} material={pencil(P.cream)} position={[0, EAVE_Y, 0.9]} castShadow />
      <mesh geometry={GABLE_GEO} material={pencil(P.cream)} position={[0, EAVE_Y, -1.0]} castShadow />
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[2.2, 0.1, 2.3]} pos={[s * 0.9, 2.55, 0]} rot={[0, 0, -s * SLOPE]} color={P.clay} />
          {[0.2, 0.4, 0.6, 0.8].map((t) => (
            <Box
              key={t}
              size={[0.05, 0.05, 2.28]}
              pos={[s * 1.8 * t + s * 0.07 * Math.sin(SLOPE), RIDGE_Y - 1.1 * t + 0.07 * Math.cos(SLOPE), 0]}
              rot={[0, 0, -s * SLOPE]}
              color={P.clayDeep}
            />
          ))}
          <Box
            size={[1.3, 0.07, 2.2]}
            pos={[s * (1.8 * 0.31 + 0.1 * Math.sin(SLOPE)), RIDGE_Y - 1.1 * 0.31 + 0.1 * Math.cos(SLOPE), 0]}
            rot={[0, 0, -s * SLOPE]}
            color={P.snow}
          />
        </group>
      ))}
      <Box size={[0.16, 0.12, 2.3]} pos={[0, RIDGE_Y + 0.02, 0]} color={P.clayDeep} />
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.0)} radius={0.05} />

      {/* counter, striped awning, garland, hanging sign */}
      <Box size={[2.9, 0.08, 0.55]} pos={[0, 0.94, 0.5]} color={P.wood} />
      <Box size={[2.8, 0.82, 0.1]} pos={[0, 0.47, 0.78]} color={P.wood} receive />
      <Box size={[2.82, 0.03, 0.02]} pos={[0, 0.3, 0.84]} color={P.woodDark} />
      <Box size={[3.1, 0.12, 0.14]} pos={[0, 2.04, 1.0]} color={P.woodDark} />
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[0.5, 0.05, 0.9]}
          pos={[i * 0.5 - 1.25, 1.8, 1.4]}
          rot={[Math.atan(0.3 / 0.9), 0, 0]}
          color={i % 2 === 0 ? P.clay : P.cream}
          kind="paper"
        />
      ))}
      <mesh geometry={GARLAND_GEO} material={pencil(P.pine, { kind: 'foliage' })} castShadow />
      <Box size={[0.66, 0.34, 0.03]} pos={[-0.9, 1.5, 1.0]} color={P.woodDark} />
      <Box size={[0.6, 0.28, 0.04]} pos={[-0.9, 1.5, 1.03]} color={SIGN[kind]} />
      {/* back room: shelf of stock and a stool */}
      <Box size={[2.7, 0.05, 0.24]} pos={[0, 1.1, -0.74]} color={P.woodDark} />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((sx, i) => (
        <Box key={sx} size={[0.3, 0.3, 0.2]} pos={[sx, 1.28, -0.74]} color={[P.cream, SIGN[kind], P.beige][i % 3] ?? P.cream} />
      ))}
      <Cyl r={0.17} h={0.06} pos={[-0.45, 0.46, 0.1]} color={P.woodDark} seg={8} />
      <Cyl r={0.03} h={0.36} pos={[-0.45, 0.28, 0.1]} color={P.iron} seg={5} />
      <Goods kind={kind} />
      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={BOOTH_R} />
      ))}
    </group>
  )
}

const OVEN_DOME = new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)
const SMOKE: V3[] = [[0.95, 2.5, -0.1], [1.0, 2.7, -0.05], [0.94, 2.92, -0.12]]
const TARTS: V3[] = [[-0.7, 1.19, 0.2], [-0.35, 1.19, 0.3], [-0.55, 1.19, 0.05]]

/** Tarte flambee (flammekueche) cart: a wheeled counter with a brick dome oven, a glowing mouth, a chimney and a striped awning. */
export function FlammekuecheCart() {
  const { x, z, rotY } = LAYOUT.strasbourg.ovenCart
  const [c1x, c1z] = localToWorld(x, z, rotY, -0.55, 0)
  const [c2x, c2z] = localToWorld(x, z, rotY, 0.55, 0)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[2.0, 0.7, 1.1]} pos={[0, 0.75, 0]} color={P.woodDark} receive />
      <Box size={[2.08, 0.06, 1.18]} pos={[0, 1.13, 0]} color={P.beige} />
      {[-1, 1].map((sx) => (
        <Cyl key={sx} r={0.32} h={0.1} pos={[sx * 1.05, 0.32, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={14} />
      ))}
      <Cyl r={0.03} h={2.1} pos={[0, 0.32, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={8} />
      {/* brick oven dome with a glowing mouth on the front and a chimney */}
      <mesh geometry={OVEN_DOME} material={pencil(P.brick)} position={[0.45, 1.16, -0.05]} castShadow />
      <Box size={[0.5, 0.34, 0.12]} pos={[0.45, 1.42, 0.52]} color={P.iron} />
      <Box size={[0.4, 0.24, 0.05]} pos={[0.45, 1.42, 0.575]} color={P.ember} lit={2.4} />
      <Cyl r={0.09} h={1.1} pos={[0.95, 1.9, -0.1]} color={P.iron} seg={8} />
      <Dots points={SMOKE} material={pencil(P.beige)} radius={0.08} />
      {/* tarts on the counter, dough rolled thin */}
      {TARTS.map((p, i) => (
        <Cyl key={i} r={0.24} h={0.04} pos={p} color={P.cream} seg={12} />
      ))}
      <Dots points={TARTS.map(([a, b, c]) => [a, b + 0.03, c] as V3)} material={pencil(P.pink)} radius={0.07} />
      {/* awning */}
      {[-0.95, 0.95].map((px) => (
        <Cyl key={px} r={0.03} h={1.0} pos={[px, 1.65, 0.5]} color={P.woodDark} seg={8} />
      ))}
      {[-0.95, 0.95].map((px) => (
        <Cyl key={`b${px}`} r={0.03} h={1.2} pos={[px, 1.75, -0.5]} color={P.woodDark} seg={8} />
      ))}
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box key={i} size={[2.2 / STRIPES, 0.03, 1.5]} pos={[-1.1 + (2.2 / STRIPES) * (i + 0.5), 2.2, 0]} rot={[0.14, 0, 0]} color={i % 2 === 0 ? P.clay : P.cream} kind="paper" />
      ))}
      <Collide x={c1x} z={c1z} r={0.65} />
      <Collide x={c2x} z={c2z} r={0.65} />
    </group>
  )
}

// the Alsatian chalets of the ring: their backs face outwards, towards the camera on the south and east sides
const ALSACE_CHALETS = LAYOUT.strasbourg.stalls.filter((s) => !(MARKET_KINDS as readonly string[]).includes(s.kind))

/** The ring of 12 chalets round the giant tree (a mix of the London-style chalets and the Alsatian ones) and the oven cart. */
export function StrasbourgMarket() {
  return (
    <group>
      {LAYOUT.strasbourg.stalls.map((s, i) => {
        const mk = (MARKET_KINDS as readonly string[]).indexOf(s.kind)
        return mk >= 0 ? (
          <MarketStall key={i} x={s.x} z={s.z} rotY={s.rotY} variant={mk} />
        ) : (
          <AlsaceChalet key={i} x={s.x} z={s.z} rotY={s.rotY} kind={s.kind as AlsaceKind} />
        )
      })}
      <StallBacks stalls={ALSACE_CHALETS} shutter={P.teal} />
      <FlammekuecheCart />
    </group>
  )
}
