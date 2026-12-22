import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { BOOTH_R, Box, boothRing, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'
import { StallBacks } from './StallBacks'

export type PragueKind = (typeof LAYOUT.prague.stalls)[number]['kind']

// Stall-local frame: the open counter faces +z. Floor at y 0, eaves at y 2, ridge at 3.1. Same 3 x 2 m footprint as every
// chalet in the map (boothRing colliders, the keeper stands at (0, 0.05)).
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
const STEAM: V3[] = [[-0.85, 1.7, 0.45], [-0.8, 1.9, 0.48], [-0.86, 2.06, 0.44]]
const SAUSAGE_STEAM: V3[] = [[-0.5, 1.5, 0.45], [-0.45, 1.68, 0.48], [-0.52, 1.84, 0.43]]
const GLASS_TOP: V3[] = [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05].map((x) => [x, 1.4, 0.55] as V3)
const GLASS_MID: V3[] = [-0.9, -0.55, -0.2, 0.15, 0.5, 0.85].map((x) => [x, 1.12, 0.52] as V3)
const SPIT_X = [-0.7, 0, 0.7] as const

const ROOF: Record<PragueKind, string> = { trdelnik: P.tangerine, klobasa: P.clay, medovina: P.sage, toys: P.pink, glass: P.teal }
const SIGN: Record<PragueKind, string> = { trdelnik: P.kraft, klobasa: P.clayDeep, medovina: P.gold, toys: P.coatMustard, glass: P.coatBlue }

/** A rotisserie of three chimney cakes (trdelnik) turning over embers: the group spins about the spit (x axis). */
function TrdelnikSpit({ phase }: { phase: number }) {
  const spin = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = spin.current
    if (g) g.rotation.x = motion.reduced ? phase : clock.elapsedTime * 0.9 + phase
  })
  return (
    <group>
      <Box size={[2.1, 0.07, 0.2]} pos={[0, 1.18, 0.45]} color={P.ember} lit={1.6} />
      <Box size={[2.2, 0.06, 0.28]} pos={[0, 1.1, 0.45]} color={P.iron} />
      <group ref={spin} position={[0, 1.45, 0.45]} userData={RIGID}>
        <Cyl r={0.025} h={2.2} pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={5} />
        {SPIT_X.map((x, k) => (
          <group key={x}>
            <Cyl r={0.16} h={0.56} pos={[x, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.kraft} seg={12} />
            {[0, 1, 2, 3].map((i) => {
              const a = ((i + k * 0.4) * Math.PI) / 2
              return <Box key={i} size={[0.5, 0.05, 0.05]} pos={[x, Math.cos(a) * 0.165, Math.sin(a) * 0.165]} color={i % 2 ? P.cocoa : P.cream} />
            })}
          </group>
        ))}
      </group>
    </group>
  )
}

function Goods({ kind, i }: { kind: PragueKind; i: number }) {
  const jars = useMemo(() => glow(P.gold, 0.8), [])
  switch (kind) {
    case 'trdelnik':
      return (
        <>
          <TrdelnikSpit phase={i * 0.7} />
          {[0.95, 1.2].map((x) => (
            <group key={x}>
              <Cyl r={0.11} h={0.4} pos={[x, 1.2, 0.62]} color={P.kraft} seg={10} />
              <Cyl r={0.07} h={0.04} pos={[x, 1.41, 0.62]} color={P.cream} seg={10} />
            </group>
          ))}
          <Dots points={STEAM} material={pencil(P.beige)} radius={0.07} />
        </>
      )
    case 'klobasa':
      return (
        <>
          <Box size={[1.5, 0.28, 0.5]} pos={[-0.3, 1.12, 0.45]} color={P.iron} />
          <Box size={[1.4, 0.04, 0.4]} pos={[-0.3, 1.28, 0.45]} color={P.ember} lit={1.4} />
          {[-0.8, -0.55, -0.3, -0.05, 0.2].map((x) => (
            <Box key={x} size={[0.12, 0.09, 0.44]} pos={[x, 1.35, 0.45]} color={P.clay} />
          ))}
          <Dots points={SAUSAGE_STEAM} material={pencil(P.beige)} radius={0.07} />
          {[0.75, 1.0, 1.25].map((x) => (
            <Box key={x} size={[0.18, 0.1, 0.34]} pos={[x, 1.04, 0.5]} color={P.beige} />
          ))}
          <Box size={[0.8, 0.03, 0.03]} pos={[0.8, 1.72, 0.7]} color={P.woodDark} />
          {[0.55, 0.75, 0.95, 1.15].map((x) => (
            <Box key={x} size={[0.08, 0.4, 0.08]} pos={[x, 1.5, 0.7]} color={P.clayLight} />
          ))}
        </>
      )
    case 'medovina':
      return (
        <>
          <Cyl r={0.32} h={0.62} pos={[-0.9, 1.3, 0.4]} color={P.woodDark} seg={12} />
          <Cyl r={0.335} h={0.05} pos={[-0.9, 1.15, 0.4]} color={P.gold} seg={12} />
          <Cyl r={0.335} h={0.05} pos={[-0.9, 1.45, 0.4]} color={P.gold} seg={12} />
          <Cyl r={0.04} h={0.2} pos={[-0.9, 1.0, 0.75]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={6} />
          {[-0.3, 0, 0.3, 0.6].map((x) => (
            <Cyl key={x} r={0.08} h={0.13} pos={[x, 1.05, 0.55]} color={P.cream} seg={8} />
          ))}
          <Box size={[1.1, 0.04, 0.22]} pos={[0.5, 1.5, -0.7]} color={P.woodDark} />
          {[0.1, 0.3, 0.5, 0.7, 0.9].map((x) => (
            <mesh key={x} position={[x, 1.6, -0.7]} material={jars} castShadow={false}>
              <cylinderGeometry args={[0.1, 0.1, 0.16, 8]} />
            </mesh>
          ))}
          <Dots points={STEAM} material={pencil(P.beige)} radius={0.07} />
        </>
      )
    case 'toys':
      return (
        <>
          <Box size={[2.5, 0.04, 0.04]} pos={[0, 1.8, 0.62]} color={P.woodDark} />
          {[-1.0, -0.5, 0, 0.5, 1.0].map((x, k) => (
            <group key={x}>
              <Box size={[0.012, 0.35, 0.012]} pos={[x, 1.62, 0.62]} color={P.iron} />
              <Box size={[0.17, 0.2, 0.1]} pos={[x, 1.38, 0.62]} color={[P.clay, P.teal, P.tangerine, P.gold, P.pink][k] ?? P.clay} />
              <Box size={[0.1, 0.1, 0.1]} pos={[x, 1.55, 0.62]} color={P.skin} />
            </group>
          ))}
          {[-0.8, -0.3, 0.35].map((x, k) => (
            <Cyl key={x} r={0.1} h={0.16} pos={[x, 1.06, 0.5]} color={[P.clay, P.teal, P.gold][k] ?? P.clay} seg={8} />
          ))}
          <Box size={[0.4, 0.26, 0.18]} pos={[0.95, 1.12, 0.5]} color={P.wood} />
          <Box size={[0.14, 0.14, 0.14]} pos={[1.08, 1.32, 0.5]} color={P.wood} />
        </>
      )
    case 'glass':
      return (
        <>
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
  }
}

/** A wooden Christmas-market hut of the Old Town Square: board roof in a pastel tone, scalloped valance, bulbs under the eaves and the goods of its kind. */
export function PragueStall({ x, z, rotY, kind, index }: { x: number; z: number; rotY: number; kind: PragueKind; index: number }) {
  const colliders = boothRing(x, z, rotY, 1.45, 0.9, -0.92)
  const roof = ROOF[kind]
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
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.0)} radius={0.05} />

      {/* counter, scalloped valance, hanging sign, back shelf */}
      <Box size={[2.9, 0.08, 0.55]} pos={[0, 0.94, 0.5]} color={P.wood} />
      <Box size={[2.8, 0.82, 0.1]} pos={[0, 0.47, 0.78]} color={P.wood} receive />
      <Box size={[2.82, 0.03, 0.02]} pos={[0, 0.3, 0.84]} color={P.woodDark} />
      <Box size={[3.1, 0.12, 0.14]} pos={[0, 2.04, 1.0]} color={P.woodDark} />
      {Array.from({ length: SCALLOPS }, (_, k) => (
        <Box key={k} size={[0.42, 0.2, 0.04]} pos={[-1.26 + k * 0.42, 1.9, 1.04]} color={k % 2 === 0 ? roof : P.cream} kind="paper" />
      ))}
      <Box size={[0.66, 0.34, 0.03]} pos={[-0.9, 1.52, 1.0]} color={P.woodDark} />
      <Box size={[0.6, 0.28, 0.04]} pos={[-0.9, 1.52, 1.03]} color={SIGN[kind]} />
      <Box size={[2.7, 0.05, 0.24]} pos={[0, 1.1, -0.74]} color={P.woodDark} />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((sx, k) => (
        <Box key={sx} size={[0.3, 0.3, 0.2]} pos={[sx, 1.28, -0.74]} color={[P.cream, SIGN[kind], P.beige][k % 3] ?? P.cream} />
      ))}
      <Cyl r={0.17} h={0.06} pos={[-0.45, 0.46, 0.1]} color={P.woodDark} seg={8} />
      <Cyl r={0.03} h={0.36} pos={[-0.45, 0.28, 0.1]} color={P.iron} seg={5} />
      <Goods kind={kind} i={index} />
      {colliders.map(([cx, cz], k) => (
        <Collide key={k} x={cx} z={cz} r={BOOTH_R} />
      ))}
    </group>
  )
}

/** The 14 wooden stalls of the Old Town Square (trdelnik, klobasa, medovina, wooden toys, Bohemian glass). */
export function PragueMarket() {
  return (
    <group>
      {LAYOUT.prague.stalls.map((s, i) => (
        <PragueStall key={i} x={s.x} z={s.z} rotY={s.rotY} kind={s.kind} index={i} />
      ))}
      <StallBacks stalls={LAYOUT.prague.stalls} shutter={P.sage} />
    </group>
  )
}
