import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { useEffect } from 'react'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { Box, Collide, Cyl, Dots } from './parts'
import { InteriorDoor } from './InteriorDoor'
import { ElizabethTowerAnnex, ElizabethTowerRoom } from './HollowRooms'
import type { V3 } from './parts'

// Tower-local frame: floor at y = 0, tower centred on (0, 0). Faces are built for +z and then
// turned to the four sides with a Y rotation, so all four sides match.
const HALF = 2.1 // shaft half-width (4.2 m square)
const PLINTH_H = 0.6
const SHAFT_TOP = 15.5
const STAGE_HALF = 2.3
const STAGE_TOP = 19.5
const BELFRY_HALF = 1.6
const BELFRY_BASE = STAGE_TOP + 0.25
const BELFRY_TOP = 21.7
const SPIRE_H = 2.6
const SPIRE_R = 2.3
const FACE_Y = 17.5
const FACE_R = 1.3
const HALF_PI = Math.PI / 2
const SIDES = [0, HALF_PI, Math.PI, -HALF_PI]

const LANCET_XS = [-0.9, 0.9]
const LANCET_YS = [3.2, 7.0, 10.8]
const TICK_MAT = pencil(P.iron)
const CLOCK_TICKS: V3[] = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2
  return [Math.sin(a) * (FACE_R - 0.16), FACE_Y + Math.cos(a) * (FACE_R - 0.16), STAGE_HALF + 0.14] as V3
})
const FINIAL_BALL: V3[] = [[0, BELFRY_TOP + SPIRE_H + 0.35, 0]]

/** Clock-face hours (0..24) on the day clock: the market opens at 18:00, so midnight falls a quarter of the way in. */
function clockHours(): number {
  return (18 + day.u * 24) % 24
}
/** 0..1 midnight chime flash, 1 at the stroke and fading over ~3% of the day (about 1.8 min of real time). */
const CHIME = { v: 0 }

/** Hand pivots at the face centre and follows the day clock (market evening starts at 18:00). `kind` picks hour or minute hand. */
function Hand({ kind, len, w, color }: { kind: 'hour' | 'minute'; len: number; w: number; color: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const a = kind === 'minute' ? (clockHours() % 1) * Math.PI * 2 : ((clockHours() % 12) / 12) * Math.PI * 2
    g.rotation.z = -a
  })
  return (
    <group ref={ref} position={[0, FACE_Y, STAGE_HALF + 0.14]}>
      <Box size={[w, len, 0.05]} pos={[0, len / 2, 0]} color={color} />
    </group>
  )
}

/** Belfry glow that flares at midnight; under calm motion it is a still, soft warm tint instead of a flash. */
function ChimeFlash() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(() => {
    const m = ref.current
    if (!m) return
    const d = (((day.u - 0.25 + 0.5) % 1) + 1) % 1 - 0.5 // signed distance from midnight, in days
    const v = d >= 0 && d < 0.02 ? 1 - d / 0.02 : 0
    CHIME.v = motion.reduced ? v * 0.35 : v * v * (0.7 + 0.3 * Math.sin(d * 9000))
    m.visible = CHIME.v > 0.02
    if (m.visible) (m.material as THREE.MeshBasicMaterial).opacity = CHIME.v * 0.6
  })
  return (
    <mesh ref={ref} position={[0, 20.7, 0]} visible={false}>
      <boxGeometry args={[BELFRY_HALF * 2 + 0.5, 1.4, BELFRY_HALF * 2 + 0.5]} />
      <meshBasicMaterial color={P.goldLight} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** Stone lancet window: dark-stone surround with a warm glowing pane. */
function Lancet({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group>
      <Box size={[0.5, 1.6, 0.06]} pos={[x, y, z + 0.03]} color={P.stoneShade} />
      <Box size={[0.3, 1.3, 0.05]} pos={[x, y, z + 0.06]} color={P.warmLight} lit={1.6} />
    </group>
  )
}

/** Everything on one side of the tower, built for the +z face. */
function TowerSide() {
  return (
    <>
      {/* shaft windows */}
      {LANCET_YS.flatMap((y) =>
        LANCET_XS.map((x) => <Lancet key={`${x}${y}`} x={x} y={y} z={HALF} />),
      )}
      {/* arched door at the foot */}
      <Box size={[0.9, 1.5, 0.08]} pos={[0, PLINTH_H + 0.75, HALF + 0.04]} color={P.woodDark} />

      {/* clock face: gold rim, glowing cream dial, iron hands and hour ticks */}
      <Cyl r={FACE_R + 0.12} h={0.06} pos={[0, FACE_Y, STAGE_HALF + 0.03]} rot={[HALF_PI, 0, 0]} color={P.gold} seg={28} />
      <Cyl r={FACE_R} h={0.08} pos={[0, FACE_Y, STAGE_HALF + 0.06]} rot={[HALF_PI, 0, 0]} color={P.warmLight} lit={0.8} seg={28} />
      <Dots points={CLOCK_TICKS} material={TICK_MAT} radius={0.05} />
      <Hand kind="hour" len={0.85} w={0.1} color={P.iron} />
      <Hand kind="minute" len={1.15} w={0.07} color={P.iron} />
      <Cyl r={0.09} h={0.06} pos={[0, FACE_Y, STAGE_HALF + 0.16]} rot={[HALF_PI, 0, 0]} color={P.iron} seg={8} />

      {/* belfry louvres: warm glow behind gold trim */}
      <Box size={[2.0, 0.9, 0.05]} pos={[0, 20.7, BELFRY_HALF + 0.03]} color={P.warmLight} lit={1.3} />
      <Box size={[2.2, 0.08, 0.08]} pos={[0, 20.7 + 0.5, BELFRY_HALF + 0.05]} color={P.gold} />
      <Box size={[2.2, 0.08, 0.08]} pos={[0, 20.7 - 0.5, BELFRY_HALF + 0.05]} color={P.gold} />
    </>
  )
}

/** Tall stone clock tower with a steep slate spire. Shares its footprint with the single collider below. */
export function ElizabethTower() {
  const { x, z } = LAYOUT.elizabethTower
  const spireGeo = useMemo(() => new THREE.ConeGeometry(SPIRE_R, SPIRE_H, 4).rotateY(Math.PI / 4), [])
  const capGeo = useMemo(() => new THREE.ConeGeometry(0.5, 0.5, 4).rotateY(Math.PI / 4), [])
  const spireBase = BELFRY_TOP
  // a rabbit hole: from outside a solid tower, inside its clockwork room and a workshop annex (props/HollowRooms.tsx)
  const here = useRabbit((s) => s.inside === 'elizabethTower')
  useEffect(() => registerFootprint('elizabethTower', x, z, 0, 4.6, 4.6), [x, z])

  return (
    <group position={[x, 0, z]} userData={{ interiorId: 'elizabethTower' }}>
      <InteriorDoor id="elizabethTower" W={4.6} D={4.6} H={SHAFT_TOP + 2} />
      {here && (
        <>
          <ElizabethTowerRoom />
          <ElizabethTowerAnnex />
        </>
      )}
      <group visible={!here}>
      {/* plinth, shaft with corner pilasters and a cornice */}
      <Box size={[4.6, PLINTH_H, 4.6]} pos={[0, PLINTH_H / 2, 0]} color={P.stoneShade} receive />
      <Box size={[HALF * 2, SHAFT_TOP - PLINTH_H, HALF * 2]} pos={[0, (PLINTH_H + SHAFT_TOP) / 2, 0]} color={P.stone} receive />
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Box
            key={`${sx}${sz}`}
            size={[0.34, SHAFT_TOP - PLINTH_H, 0.34]}
            pos={[sx * HALF, (PLINTH_H + SHAFT_TOP) / 2, sz * HALF]}
            color={P.stoneShade}
          />
        )),
      )}
      <Box size={[4.7, 0.3, 4.7]} pos={[0, SHAFT_TOP - 0.15, 0]} color={P.stoneShade} />

      {/* clock stage, gold band at its foot, cornice and snow ledge on top */}
      <Box size={[STAGE_HALF * 2, STAGE_TOP - SHAFT_TOP, STAGE_HALF * 2]} pos={[0, (SHAFT_TOP + STAGE_TOP) / 2, 0]} color={P.stone} />
      <Box size={[4.8, 0.12, 4.8]} pos={[0, SHAFT_TOP + 0.06, 0]} color={P.gold} />
      <Box size={[4.8, 0.25, 4.8]} pos={[0, STAGE_TOP + 0.12, 0]} color={P.stoneShade} />
      <Box size={[4.6, 0.06, 4.6]} pos={[0, STAGE_TOP + 0.28, 0]} color={P.snow} />

      {/* open belfry: cream block with gold bands */}
      <Box size={[BELFRY_HALF * 2, BELFRY_TOP - BELFRY_BASE, BELFRY_HALF * 2]} pos={[0, (BELFRY_BASE + BELFRY_TOP) / 2, 0]} color={P.cream} />
      <Box size={[3.4, 0.14, 3.4]} pos={[0, BELFRY_BASE + 0.05, 0]} color={P.gold} />
      <Box size={[3.5, 0.14, 3.5]} pos={[0, BELFRY_TOP - 0.05, 0]} color={P.gold} />

      {/* steep slate spire, snow cap and a gold finial that glows */}
      <mesh geometry={spireGeo} material={pencil(P.roof)} position={[0, spireBase + SPIRE_H / 2, 0]} castShadow />
      <mesh geometry={capGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, spireBase + SPIRE_H - 0.25, 0]} />
      <Cyl r={0.06} h={0.7} pos={[0, spireBase + SPIRE_H + 0.35, 0]} color={P.gold} lit={1.6} seg={6} />
      <Dots points={FINIAL_BALL} material={glow(P.goldLight, 1.8)} radius={0.12} />

      {/* four faces, each built for +z and turned to its side */}
      {SIDES.map((ry) => (
        <group key={ry} rotation={[0, ry, 0]}>
          <TowerSide />
        </group>
      ))}

      <ChimeFlash />
      </group>
      <Collide x={x} z={z} r={2.6} />
    </group>
  )
}
