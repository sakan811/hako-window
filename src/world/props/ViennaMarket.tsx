import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { BOOTH_R, Box, boothRing, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'
import { StallBacks } from './StallBacks'

export type ViennaKind = (typeof LAYOUT.vienna.stalls)[number]['kind']

// Stall-local frame: the open counter faces +z. Floor at y 0, eaves at y 2, ridge at 3.1. Same 3 x 2 m footprint as every chalet in
// the map (boothRing colliders, the keeper stands at (0, 0.05)). Viennese huts: pale board roof with a red-and-cream valance.
const EAVE_Y = 2.0
const RIDGE_Y = 3.1
const SLOPE = Math.atan2(RIDGE_Y - EAVE_Y, 1.8)
const SCALLOPS = 7

const GABLE_GEO = (() => {
  const s = new THREE.Shape()
  s.moveTo(-1.5, 0)
  s.lineTo(1.5, 0)
  s.lineTo(0, RIDGE_Y - EAVE_Y)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false })
})()
const EAVE_BULBS: V3[] = [1, -1].flatMap((s) => Array.from({ length: 9 }, (_, i) => [s * 1.78, 1.92, -1 + i * 0.25] as V3))
const PUNCH_STEAM: V3[] = [[-0.7, 1.78, 0.45], [-0.64, 1.96, 0.48], [-0.72, 2.1, 0.44]]
const CHESTNUT_STEAM: V3[] = [[-0.6, 1.62, 0.5], [-0.55, 1.78, 0.52], [-0.62, 1.94, 0.48]]
const GLASS_TOP: V3[] = [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05].map((x) => [x, 1.4, 0.55] as V3)
const GLASS_MID: V3[] = [-0.9, -0.55, -0.2, 0.15, 0.5, 0.85].map((x) => [x, 1.12, 0.52] as V3)
const COALS: V3[] = [-0.85, -0.7, -0.55, -0.4].map((x) => [x, 1.32, 0.42] as V3)
const CHEESE: V3[] = [-0.7, -0.45, -0.2, 0.05, 0.3].map((x) => [x, 1.4, 0.45] as V3)

const ROOF: Record<ViennaKind, string> = { punsch: P.clay, kaesekrainer: P.sage, maroni: P.kraft, lebkuchen: P.pink, glass: P.teal, krippe: P.dustyGreen }
const SIGN: Record<ViennaKind, string> = { punsch: P.red, kaesekrainer: P.coatMustard, maroni: P.woodDark, lebkuchen: P.clayDeep, glass: P.coatBlue, krippe: P.gold }

function Goods({ kind }: { kind: ViennaKind }) {
  const coalGlow = useMemo(() => glow(P.ember, 2.0), [])
  const cheese = useMemo(() => glow(P.goldLight, 0.7), [])
  switch (kind) {
    case 'punsch':
      return (
        <>
          {/* the big punch kettle on its warmer, a ladle, a row of mugs and the bottle shelf behind */}
          <Box size={[0.9, 0.2, 0.6]} pos={[-0.7, 1.1, 0.45]} color={P.iron} />
          <Cyl r={0.34} h={0.5} pos={[-0.7, 1.45, 0.45]} color={P.clayLight} seg={14} />
          <Cyl r={0.3} h={0.04} pos={[-0.7, 1.72, 0.45]} color={P.ember} lit={0.8} seg={14} />
          <Box size={[0.04, 0.5, 0.04]} pos={[-0.35, 1.6, 0.6]} color={P.iron} rot={[0, 0, -0.4]} />
          <Dots points={PUNCH_STEAM} material={pencil(P.beige)} radius={0.07} />
          {[0.0, 0.3, 0.6, 0.9].map((x, k) => (
            <Cyl key={x} r={0.075} h={0.13} pos={[x, 1.05, 0.55]} color={k % 2 ? P.cream : P.red} seg={8} />
          ))}
          <Box size={[1.4, 0.04, 0.2]} pos={[0.4, 1.5, -0.72]} color={P.woodDark} />
          {[0.0, 0.2, 0.4, 0.6, 0.8].map((x, k) => (
            <Cyl key={x} r={0.05} h={0.28} pos={[x - 0.1, 1.67, -0.72]} color={[P.clay, P.gold, P.coatGreen, P.plum, P.cream][k] ?? P.clay} seg={6} />
          ))}
        </>
      )
    case 'kaesekrainer':
      return (
        <>
          {/* the grill with fat cheese sausages, a stack of crusty rolls, mustard and gherkin jars */}
          <Box size={[1.5, 0.28, 0.5]} pos={[-0.25, 1.12, 0.45]} color={P.iron} />
          <Box size={[1.4, 0.04, 0.4]} pos={[-0.25, 1.28, 0.45]} color={P.ember} lit={1.4} />
          {[-0.7, -0.45, -0.2, 0.05, 0.3].map((x) => (
            <Box key={x} size={[0.14, 0.11, 0.46]} pos={[x, 1.36, 0.45]} color={P.tangerine} />
          ))}
          <Dots points={CHEESE} material={cheese} radius={0.05} />
          {[0.8, 1.05, 1.3].map((x, k) => (
            <Box key={x} size={[0.2, 0.12, 0.34]} pos={[x, 1.04 + (k === 1 ? 0.12 : 0), 0.5]} color={P.beige} />
          ))}
          {[0.6, 0.85, 1.1, 1.35].map((x, k) => (
            <Cyl key={x} r={0.07} h={0.2} pos={[x, 1.72, -0.7]} color={[P.coatMustard, P.coatGreen][k % 2] ?? P.gold} seg={8} />
          ))}
        </>
      )
    case 'maroni':
      return (
        <>
          {/* the chestnut roaster: a perforated iron drum over glowing coals, paper cones in a rack */}
          <Box size={[1.0, 0.4, 0.6]} pos={[-0.65, 1.12, 0.45]} color={P.iron} />
          <Dots points={COALS} material={coalGlow} radius={0.07} />
          <Cyl r={0.28} h={0.7} pos={[-0.65, 1.5, 0.45]} rot={[0, 0, Math.PI / 2]} color={P.stoneShade} seg={12} />
          <Cyl r={0.025} h={1.2} pos={[-0.65, 1.5, 0.45]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={5} />
          <Dots points={CHESTNUT_STEAM} material={pencil(P.beige)} radius={0.07} />
          {[0.3, 0.55, 0.8, 1.05].map((x) => (
            <Cyl key={x} r={0.09} h={0.3} pos={[x, 1.2, 0.5]} color={P.kraft} seg={8} />
          ))}
          <Box size={[0.5, 0.3, 0.3]} pos={[1.0, 1.07, 0.55]} color={P.cocoa} />
          <Box size={[1.1, 0.5, 0.05]} pos={[0.55, 1.55, -0.72]} color={P.woodDark} />
          <Box size={[0.9, 0.35, 0.03]} pos={[0.55, 1.55, -0.68]} color={P.cream} />
        </>
      )
    case 'lebkuchen':
      return (
        <>
          {/* iced gingerbread hearts on strings and a stack of tins */}
          <Box size={[2.5, 0.04, 0.04]} pos={[0, 1.8, 0.62]} color={P.woodDark} />
          {[-1.0, -0.5, 0, 0.5, 1.0].map((x, k) => (
            <group key={x}>
              <Box size={[0.012, 0.3, 0.012]} pos={[x, 1.63, 0.62]} color={P.iron} />
              <Box size={[0.26, 0.26, 0.06]} pos={[x, 1.42, 0.62]} color={k % 2 ? P.cocoa : P.clay} />
              <Box size={[0.16, 0.04, 0.02]} pos={[x, 1.42, 0.66]} color={P.cream} />
            </group>
          ))}
          {[-0.7, -0.2, 0.3, 0.8].map((x, k) => (
            <Box key={x} size={[0.34, 0.12 + (k % 2) * 0.08, 0.3]} pos={[x, 1.05 + (k % 2) * 0.04, 0.5]} color={[P.cream, P.red, P.gold, P.coatGreen][k] ?? P.cream} />
          ))}
          <Box size={[0.5, 0.3, 0.3]} pos={[1.1, 1.1, 0.5]} color={P.wood} />
        </>
      )
    case 'glass':
      return (
        <>
          {/* Austrian hand-blown baubles, glowing on the counter and hanging in rows */}
          <Box size={[2.5, 0.04, 0.3]} pos={[0, 1.28, 0.55]} color={P.woodDark} />
          {[P.teal, P.pink, P.gold, P.cream, P.tangerine].map((c, k) => (
            <Dots key={c} points={GLASS_TOP.filter((_, n) => n % 5 === k)} material={glow(c, 0.6)} radius={0.1} />
          ))}
          {[P.cream, P.teal, P.pink].map((c, k) => (
            <Dots key={c} points={GLASS_MID.filter((_, n) => n % 3 === k)} material={glow(c, 0.5)} radius={0.1} />
          ))}
          {[-0.7, 0, 0.7].map((x) => (
            <Cyl key={x} r={0.015} h={0.5} pos={[x, 1.7, 0.7]} color={P.coolLight} lit={1.2} seg={4} />
          ))}
        </>
      )
    case 'krippe':
      return (
        <>
          {/* carved crib figures on a stepped shelf with a tiny stable and a star */}
          <Box size={[2.4, 0.06, 0.4]} pos={[0, 1.08, 0.5]} color={P.woodDark} />
          <Box size={[0.8, 0.5, 0.36]} pos={[-0.7, 1.38, 0.5]} color={P.wood} />
          <Box size={[0.9, 0.06, 0.46]} pos={[-0.7, 1.67, 0.5]} color={P.kraft} rot={[0, 0, 0.1]} />
          <Box size={[0.2, 0.06, 0.14]} pos={[-0.7, 1.2, 0.55]} color={P.cream} lit={1.3} />
          <Box size={[0.05, 0.3, 0.05]} pos={[-0.7, 1.9, 0.5]} color={P.goldLight} lit={2.0} />
          {[0.1, 0.4, 0.7, 1.0].map((x, k) => (
            <group key={x}>
              <Cyl r={0.07} h={0.3 + (k % 2) * 0.1} pos={[x, 1.26 + (k % 2) * 0.05, 0.55]} color={[P.coatBlue, P.clay, P.coatMustard, P.plum][k] ?? P.clay} seg={8} />
              <Box size={[0.1, 0.1, 0.1]} pos={[x, 1.48 + (k % 2) * 0.1, 0.55]} color={P.skin} />
            </group>
          ))}
          <Box size={[0.9, 0.5, 0.04]} pos={[0.55, 1.5, -0.72]} color={P.dustyGreen} />
        </>
      )
  }
}

/** A wooden Christmas-market hut of the Rathausplatz: a pale board roof, a scalloped valance, bulbs under the eaves and the goods of its kind. */
export function ViennaStall({ x, z, rotY, kind }: { x: number; z: number; rotY: number; kind: ViennaKind }) {
  const colliders = boothRing(x, z, rotY, 1.45, 0.9, -0.92)
  const roof = ROOF[kind]
  const punch = kind === 'punsch'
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
          <Box size={[2.2, 0.1, 2.3]} pos={[s * 0.9, 2.55, 0]} rot={[0, 0, -s * SLOPE]} color={roof} />
          <Box
            size={[1.3, 0.07, 2.2]}
            pos={[s * (1.8 * 0.31 + 0.1 * Math.sin(SLOPE)), RIDGE_Y - 1.1 * 0.31 + 0.1 * Math.cos(SLOPE), 0]}
            rot={[0, 0, -s * SLOPE]}
            color={P.snow}
          />
        </group>
      ))}
      <Box size={[0.16, 0.12, 2.3]} pos={[0, RIDGE_Y + 0.02, 0]} color={P.woodDark} />
      {/* a star on the ridge of every punch hut */}
      {punch && <Box size={[0.3, 0.3, 0.06]} pos={[0, RIDGE_Y + 0.3, 1.0]} color={P.goldLight} lit={2.0} />}
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.0)} radius={0.05} />

      {/* counter, red-and-cream valance, hanging sign, back shelf */}
      <Box size={[2.9, 0.08, 0.55]} pos={[0, 0.94, 0.5]} color={P.wood} />
      <Box size={[2.8, 0.82, 0.1]} pos={[0, 0.47, 0.78]} color={P.wood} receive />
      <Box size={[2.82, 0.03, 0.02]} pos={[0, 0.3, 0.84]} color={P.woodDark} />
      <Box size={[3.1, 0.12, 0.14]} pos={[0, 2.04, 1.0]} color={P.woodDark} />
      {Array.from({ length: SCALLOPS }, (_, k) => (
        <Box key={k} size={[0.42, 0.2, 0.04]} pos={[-1.26 + k * 0.42, 1.9, 1.04]} color={k % 2 === 0 ? P.red : P.cream} kind="paper" />
      ))}
      <Box size={[0.66, 0.34, 0.03]} pos={[-0.9, 1.52, 1.0]} color={P.woodDark} />
      <Box size={[0.6, 0.28, 0.04]} pos={[-0.9, 1.52, 1.03]} color={SIGN[kind]} />
      <Box size={[2.7, 0.05, 0.24]} pos={[0, 1.1, -0.74]} color={P.woodDark} />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((sx, k) => (
        <Box key={sx} size={[0.3, 0.3, 0.2]} pos={[sx, 1.28, -0.74]} color={[P.cream, SIGN[kind], P.beige][k % 3] ?? P.cream} />
      ))}
      <Goods kind={kind} />
      {colliders.map(([cx, cz], k) => (
        <Collide key={k} x={cx} z={cz} r={BOOTH_R} />
      ))}
    </group>
  )
}

/** The 14 market huts of the Rathausplatz (Punsch, Kaesekrainer, Maroni, Lebkuchen, Austrian glass, Krippe figures). */
export function ViennaMarket() {
  return (
    <group>
      {LAYOUT.vienna.stalls.map((s, i) => (
        <ViennaStall key={i} x={s.x} z={s.z} rotY={s.rotY} kind={s.kind} />
      ))}
      <StallBacks stalls={LAYOUT.vienna.stalls} shutter={P.teal} />
    </group>
  )
}
