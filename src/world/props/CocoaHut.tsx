import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld, StallShutter } from './parts'
import type { V3 } from './parts'
import { stallKey } from './shutterState'

// Hut-local frame: hexagon of corner radius R, one flat edge (the counter) facing +Z.
const R = 1.3
const APOTHEM = R * Math.cos(Math.PI / 6)
const WALL_H = 2.1
const ROOF_H = 1.3
const ROOF_R = R + 0.35
const SNOW_H = 0.55
// Edge centres sit at angle k·60° (x = sin, z = cos); k = 0 is the open front.
const edgeAngle = (k: number) => (k * Math.PI) / 3
const cornerAngle = (k: number) => (k * Math.PI) / 3 + Math.PI / 6

const EAVE_BULBS: V3[] = Array.from({ length: 6 }, (_, k) => {
  const a0 = cornerAngle(k)
  const a1 = cornerAngle(k + 1)
  return Array.from({ length: 5 }, (_, i) => {
    const t = i / 5
    const r = ROOF_R - 0.05
    return [
      r * (Math.sin(a0) * (1 - t) + Math.sin(a1) * t),
      WALL_H - 0.02,
      r * (Math.cos(a0) * (1 - t) + Math.cos(a1) * t),
    ] as V3
  })
}).flat()

const POT: V3 = [-0.35, 0.96, APOTHEM - 0.32]
const POT_H = 0.34
const MUGS: Array<{ pos: V3; color: string }> = [
  { pos: [0.15, 1.02, APOTHEM - 0.12], color: P.beige },
  { pos: [0.35, 1.02, APOTHEM - 0.22], color: P.tangerine },
  { pos: [0.52, 1.02, APOTHEM - 0.1], color: P.beige },
]
const PUFFS = 4

/** Hexagonal hot-cocoa kiosk with a clay roof, eave bulbs and a steaming pot. */
export function CocoaHut() {
  const { x, z, rotY } = LAYOUT.cocoaHut
  const roofGeo = useMemo(() => new THREE.ConeGeometry(ROOF_R, ROOF_H, 6, 1, false, Math.PI / 6), [])
  const snowGeo = useMemo(
    () => new THREE.ConeGeometry((ROOF_R * SNOW_H) / ROOF_H + 0.04, SNOW_H, 6, 1, false, Math.PI / 6),
    [],
  )

  const colliders: Array<{ at: [number, number]; r: number }> = [
    { at: localToWorld(x, z, rotY, 0, -0.35), r: 0.95 },
    ...[-0.65, 0, 0.65].map((lx) => ({ at: localToWorld(x, z, rotY, lx, 0.8), r: 0.3 })),
  ]

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Cyl r={R + 0.1} h={0.1} pos={[0, 0.05, 0]} color={P.woodDark} seg={6} receive />

      {/* full walls at the back, waist-high walls at the front corners, open counter in front */}
      {[2, 3, 4].map((k) => (
        <Box
          key={k}
          size={[R, WALL_H, 0.1]}
          pos={[APOTHEM * Math.sin(edgeAngle(k)), WALL_H / 2, APOTHEM * Math.cos(edgeAngle(k))]}
          rot={[0, edgeAngle(k), 0]}
          color={P.cream}
        />
      ))}
      {[1, 5].map((k) => (
        <Box
          key={k}
          size={[R, 0.95, 0.1]}
          pos={[APOTHEM * Math.sin(edgeAngle(k)), 0.475, APOTHEM * Math.cos(edgeAngle(k))]}
          rot={[0, edgeAngle(k), 0]}
          color={P.wood}
        />
      ))}
      {Array.from({ length: 6 }, (_, k) => (
        <Cyl
          key={k}
          r={0.06}
          h={WALL_H}
          pos={[R * Math.sin(cornerAngle(k)), WALL_H / 2, R * Math.cos(cornerAngle(k))]}
          color={P.woodDark}
          seg={6}
        />
      ))}

      {/* counter */}
      <Box size={[R, 0.9, 0.1]} pos={[0, 0.45, APOTHEM]} color={P.wood} />
      <Box size={[R + 0.2, 0.07, 0.42]} pos={[0, 0.93, APOTHEM - 0.08]} color={P.woodDark} receive />
      <StallShutter stallKey={stallKey(x, z)} width={1.18} height={1.115} topY={2.08} z={APOTHEM} depth={0.05} />

      {/* clay hexagonal roof with a snow cap and a gold finial */}
      <mesh geometry={roofGeo} material={pencil(P.clay)} position={[0, WALL_H + ROOF_H / 2, 0]} castShadow />
      <mesh
        geometry={snowGeo}
        material={pencil(P.snow, { kind: 'snow' })}
        position={[0, WALL_H + ROOF_H - SNOW_H / 2 + 0.03, 0]}
        castShadow
      />
      <Cyl r={0.07} h={0.2} pos={[0, WALL_H + ROOF_H + 0.1, 0]} color={P.gold} seg={6} />
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.2)} radius={0.05} />

      {/* sign over the opening: a mug on a cream board */}
      <Box size={[0.9, 0.32, 0.04]} pos={[0, 1.86, APOTHEM + 0.05]} color={P.woodDark} />
      <Box size={[0.82, 0.25, 0.04]} pos={[0, 1.86, APOTHEM + 0.07]} color={P.cream} />
      <Cyl r={0.07} h={0.14} pos={[0, 1.86, APOTHEM + 0.12]} rot={[Math.PI / 2, 0, 0]} color={P.cocoa} seg={8} />

      {/* cocoa pot, mugs and a lantern-lit back shelf */}
      <Cyl r={0.24} h={POT_H} pos={POT} color={P.iron} seg={12} />
      <Cyl r={0.21} h={0.02} pos={[POT[0], POT[1] + POT_H / 2 + 0.005, POT[2]]} color={P.cocoa} seg={12} />
      {MUGS.map((m, i) => (
        <Cyl key={i} r={0.06} h={0.12} pos={m.pos} color={m.color} seg={8} />
      ))}
      <Box size={[1.0, 0.05, 0.25]} pos={[0, 1.35, -APOTHEM + 0.2]} color={P.woodDark} />
      <Box size={[0.16, 0.22, 0.16]} pos={[0.3, 1.49, -APOTHEM + 0.2]} lit={2.2} color={P.warmLight} />
      <Steam from={[POT[0], POT[1] + POT_H / 2, POT[2]]} />

      {colliders.map(({ at: [cx, cz], r }, i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </group>
  )
}

/** Puffs of steam that rise, swell and shrink away in a loop. */
function Steam({ from }: { from: V3 }) {
  const refs = useRef<Array<THREE.Mesh | null>>([])
  const geo = useMemo(() => new THREE.SphereGeometry(1, 8, 6), [])
  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    refs.current.forEach((m, i) => {
      if (!m) return
      const t = (time * 0.3 + i / PUFFS) % 1
      const s = Math.sin(Math.PI * t) * 0.13 + 0.001
      m.position.set(from[0] + Math.sin(time * 1.3 + i * 2) * 0.08 * t, from[1] + 0.05 + t * 0.9, from[2])
      m.scale.setScalar(s)
    })
  })
  return (
    <>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m
          }}
          geometry={geo}
          material={pencil(P.snow)}
        />
      ))}
    </>
  )
}

/** Barrel standing tables with mugs, for the cocoa hut. */
export function StandingTables() {
  return (
    <>
      {LAYOUT.standingTables.map(({ x, z }, i) => (
        <group key={i} position={[x, 0, z]}>
          <Cyl r={0.32} h={0.95} pos={[0, 0.475, 0]} color={P.woodDark} seg={12} />
          {[0.2, 0.75].map((y) => (
            <Cyl key={y} r={0.335} h={0.05} pos={[0, y, 0]} color={P.iron} seg={12} />
          ))}
          <Cyl r={0.46} h={0.06} pos={[0, 0.98, 0]} color={P.wood} seg={14} receive />
          <Box size={[0.7, 0.04, 0.7]} pos={[0, 1.02, 0]} rot={[0, 0.4, 0]} color={P.snow} />
          <Cyl r={0.06} h={0.12} pos={[0.15, 1.1, 0.1]} color={i % 2 ? P.tangerine : P.beige} seg={8} />
          <Collide x={x} z={z} r={0.45} />
        </group>
      ))}
    </>
  )
}
