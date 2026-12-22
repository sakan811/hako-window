import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { isCutaway, setCutawayShadow } from '../core/view'
import { Box, Collide, Cyl, Dots, facesCamera, localToWorld } from './parts'
import type { V3 } from './parts'
import { easeTo } from '../core/math'
import { InteriorDoor } from './InteriorDoor'
import { DoubleDeckerAnnex } from './MoreAnnexes'
import { useRabbit } from '../core/rabbit'
import { registerFootprint } from '../core/interiors'
import { Swept } from '../scenery/Swept'

// Bus-local frame: long axis along x (front of the bus at +x), the serving hatch faces +z.
const L = 9
const W = 2.5
const BODY_Y = 0.55 // underside of the body
const DECK_H = 1.45
const WIN_XS = [-3.4, -1.7, 0, 1.7, 3.4]
const ROOF_BULBS: V3[] = Array.from({ length: 18 }, (_, i) => [-4.4 + i * 0.52, 4.07, 1.22] as V3)
const STRIPES = 8

const UPPER_Y = BODY_Y + DECK_H + 0.12 // 2.12: floor underside of the upper deck
const UPPER_H = 1.2 // 2.12..3.32
const ROOF_Y = UPPER_Y + UPPER_H // 3.32: roof base
const WALL_T = 0.12
const SILL_H = 0.22 // permanent low curb (2.12..2.34) below all upper-deck windows
const UPPER_WALL_H = UPPER_H - SILL_H // 0.98 (2.34..3.32)
const FLOOR_H = 0.06
const FLOOR_TOP = UPPER_Y + FLOOR_H // 2.18
const SEAT_TOP = FLOOR_TOP + 0.18 // 2.36 (just above the 2.34 low sill)
const TABLE_OFF_Y = 0.38 // table top height above FLOOR_TOP (2.56)
const FADE_RATE = 6

// Little roof tree: a cone centred on (TREE_X, TREE_CY, 0), 1.2 m tall, base radius 0.6.
const TREE_X = -3
const TREE_CY = UPPER_Y + 2.1
const TREE_H = 1.2
const TREE_BASE_R = 0.6
const FAIRY_COUNT = 7
/** Fairy lights spiralling up the cone surface, a touch outside it (group-local space). */
const FAIRY_BULBS: V3[] = Array.from({ length: FAIRY_COUNT }, (_, i) => {
  const v = -0.45 + (i / (FAIRY_COUNT - 1)) * 0.85 // height on the cone, relative to its centre
  const r = (TREE_BASE_R * (TREE_H / 2 - v)) / TREE_H + 0.05 // cone radius at v, plus a bulb offset
  const a = i * 2.3
  return [TREE_X + r * Math.cos(a), TREE_CY + v, r * Math.sin(a)] as V3
})
const STAR_Y = TREE_CY + TREE_H / 2 + 0.08

// Upper-deck perimeter walls and corners (indices must match CORNERS below).
type WallSide = { name: 'front' | 'back' | 'right' | 'left'; angle: number; pos: [number, number]; size: [number, number] }
const SIDES: readonly WallSide[] = [
  { name: 'front', angle: 0, pos: [0, W / 2 - WALL_T / 2], size: [L - WALL_T * 2, WALL_T] },
  { name: 'back', angle: Math.PI, pos: [0, -(W / 2 - WALL_T / 2)], size: [L - WALL_T * 2, WALL_T] },
  { name: 'right', angle: Math.PI / 2, pos: [L / 2 - WALL_T / 2, 0], size: [WALL_T, W - WALL_T * 2] },
  { name: 'left', angle: -Math.PI / 2, pos: [-(L / 2 - WALL_T / 2), 0], size: [WALL_T, W - WALL_T * 2] },
]

/** Corners as local [sx, sz] signs with the indices (into SIDES) of the two walls meeting there. */
const CORNERS: readonly { sx: number; sz: number; a: number; b: number }[] = [
  { sx: -1, sz: -1, a: 1, b: 3 },
  { sx: 1, sz: -1, a: 1, b: 2 },
  { sx: -1, sz: 1, a: 0, b: 3 },
  { sx: 1, sz: 1, a: 0, b: 2 },
]

// Shared static geometries (created once, reused across mounts).
const TREE_GEO = new THREE.ConeGeometry(TREE_BASE_R, TREE_H, 7)
const STAR_GEO = new THREE.OctahedronGeometry(0.11, 0).scale(1, 1.4, 1)
const LAMP_SHADE_GEO = new THREE.CylinderGeometry(0.048, 0.082, 0.1, 10)
const MINI_PINE_GEO = new THREE.ConeGeometry(0.14, 0.34, 7)
const CHIBI_SPHERE = new THREE.SphereGeometry(1, 12, 9)
const CHIBI_HAIR = new THREE.SphereGeometry(0.192, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)
const CHIBI_SCARF = new THREE.TorusGeometry(0.16, 0.044, 8, 16)
const CHIBI_HAT_RIM = new THREE.TorusGeometry(0.194, 0.016, 6, 16)
const CHIBI_HAT_DOME = new THREE.SphereGeometry(0.195, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)
const CHIBI_SMILE = new THREE.TorusGeometry(0.036, 0.008, 4, 8, Math.PI).rotateZ(Math.PI)

function CafeMug({ pos, color, rotY = 0, marshmallow = false }: { pos: V3; color: string; rotY?: number; marshmallow?: boolean }) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Cyl r={0.042} h={0.078} pos={[0, 0.039, 0]} color={color} seg={10} />
      {/* hot chocolate top separated >= 10 mm above mug rim */}
      <Cyl r={0.035} h={0.016} pos={[0, 0.082, 0]} color={P.cocoa} seg={10} />
      <Box size={[0.026, 0.044, 0.015]} pos={[0.048, 0.04, 0]} color={color} />
      {marshmallow && <Box size={[0.02, 0.016, 0.02]} pos={[0.008, 0.098, -0.005]} rot={[0, 0.4, 0]} color={P.beige} />}
    </group>
  )
}

function TableLamp({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Cyl r={0.055} h={0.022} pos={[0, 0.011, 0]} color={P.woodDark} seg={10} />
      <Cyl r={0.014} h={0.11} pos={[0, 0.075, 0]} color={P.gold} seg={8} />
      <mesh geometry={LAMP_SHADE_GEO} material={glow(P.tangerine, 2.2)} position={[0, 0.155, 0]} />
      <Cyl r={0.02} h={0.014} pos={[0, 0.212, 0]} color={P.woodDark} seg={8} />
    </group>
  )
}

type BoothSpec = {
  cx: number
  cz: number
  widthZ: number
  cushion: string
  pillow: string
  mugs: readonly [string, string]
  lampSign: 1 | -1
  hasLeftDivider?: boolean
  hasRightDivider?: boolean
  hasPlatter?: boolean
}

const BOOTHS: readonly BoothSpec[] = [
  {
    cx: -1.7,
    cz: -0.72,
    widthZ: 0.78,
    cushion: P.clay,
    pillow: P.tangerine,
    mugs: [P.beige, P.clay],
    lampSign: -1,
    hasLeftDivider: true,
    hasRightDivider: true,
  },
  {
    cx: -1.7,
    cz: 0.72,
    widthZ: 0.78,
    cushion: P.teaGreen,
    pillow: P.tangerine,
    mugs: [P.clay, P.beige],
    lampSign: 1,
    hasLeftDivider: true,
    hasRightDivider: true,
    hasPlatter: true,
  },
  {
    cx: 0.26,
    cz: -0.72,
    widthZ: 0.78,
    cushion: P.tangerine,
    pillow: P.clay,
    mugs: [P.beige, P.clay],
    lampSign: -1,
    hasLeftDivider: false, // shares the divider at x = -0.72 with the west-north booth
    hasRightDivider: true,
  },
  {
    cx: 3.06,
    cz: -0.68,
    widthZ: 0.8,
    cushion: P.clay,
    pillow: P.teaGreen,
    mugs: [P.beige, P.clay],
    lampSign: -1,
    hasLeftDivider: true,
    hasRightDivider: true,
  },
]

const DIV_HALF_X = 0.98
const SEAT_OFF_X = 0.64
const BACK_OFF_X = 0.9

function Booth({
  cx,
  cz,
  widthZ,
  cushion,
  pillow,
  mugs,
  lampSign,
  hasLeftDivider = true,
  hasRightDivider = true,
  hasPlatter = false,
}: BoothSpec) {
  const divXs: number[] = []
  if (hasLeftDivider) divXs.push(cx - DIV_HALF_X)
  if (hasRightDivider) divXs.push(cx + DIV_HALF_X)

  return (
    <group>
      {/* low wooden booth dividers */}
      {divXs.map((dx) => (
        <group key={dx} position={[dx, FLOOR_TOP, cz]}>
          <Box size={[0.06, 0.44, widthZ]} pos={[0, 0.22, 0]} color={P.woodDark} />
          <Box size={[0.08, 0.04, widthZ + 0.02]} pos={[0, 0.46, 0]} color={P.wood} />
        </group>
      ))}

      {/* two cushioned banquette seats facing across the tea table */}
      {([-1, 1] as const).map((sx) => (
        <group key={sx} position={[cx, FLOOR_TOP, cz]}>
          <Box size={[0.42, 0.11, widthZ - 0.06]} pos={[sx * SEAT_OFF_X, 0.055, 0]} color={P.woodDark} />
          <Box size={[0.4, 0.07, widthZ - 0.08]} pos={[sx * SEAT_OFF_X, 0.145, 0]} color={cushion} />
          <Box size={[0.09, 0.21, widthZ - 0.1]} pos={[sx * BACK_OFF_X, 0.285, 0]} color={cushion} />
          {/* cozy throw pillow tucked toward the window */}
          <Box
            size={[0.07, 0.14, 0.16]}
            pos={[sx * (BACK_OFF_X - 0.07), 0.26, lampSign * (widthZ / 2 - 0.15)]}
            rot={[0.1 * lampSign, 0.2 * sx, -0.18 * sx]}
            color={pillow}
            kind="paper"
          />
        </group>
      ))}

      {/* tea table with warm miniature lamp and hot chocolate mugs */}
      <group position={[cx, FLOOR_TOP, cz]}>
        <Cyl r={0.13} h={0.02} pos={[0, 0.01, 0]} color={P.woodDark} seg={10} />
        <Cyl r={0.04} h={0.32} pos={[0, 0.18, 0]} color={P.woodDark} seg={8} />
        <Box size={[0.5, 0.04, widthZ - 0.14]} pos={[0, TABLE_OFF_Y - 0.02, 0]} color={P.wood} receive />
        <TableLamp pos={[0, TABLE_OFF_Y, lampSign * (widthZ / 2 - 0.16)]} />
        <CafeMug pos={[-0.12, TABLE_OFF_Y, -lampSign * 0.07]} color={mugs[0]} rotY={0.4} marshmallow />
        <CafeMug pos={[0.12, TABLE_OFF_Y, -lampSign * 0.09]} color={mugs[1]} rotY={2.4} />
        {hasPlatter && (
          <group position={[0.02, TABLE_OFF_Y, 0.02]}>
            <Cyl r={0.085} h={0.014} pos={[0, 0.007, 0]} color={P.beige} seg={12} />
            <Box size={[0.045, 0.025, 0.045]} pos={[-0.022, 0.027, 0.01]} rot={[0, 0.3, 0]} color={P.kraft} />
            <Box size={[0.04, 0.025, 0.04]} pos={[0.028, 0.027, -0.015]} rot={[0, -0.4, 0]} color={P.tangerine} />
          </group>
        )}
      </group>
    </group>
  )
}

type VisitorSpec = {
  pos: V3
  rotY: number
  coat: string
  scarf: string
  hat: string
  skin: string
  hair: string
  mug: string
  phase: number
  chatDir: number
}

const VISITORS: readonly VisitorSpec[] = [
  {
    pos: [-2.34, SEAT_TOP, -0.72],
    rotY: Math.PI / 2,
    coat: P.teaGreen,
    scarf: P.tangerine,
    hat: P.clay,
    skin: P.skin,
    hair: P.woodDark,
    mug: P.beige,
    phase: 0.2,
    chatDir: 1,
  },
  {
    pos: [-1.06, SEAT_TOP, -0.72],
    rotY: -Math.PI / 2,
    coat: P.clay,
    scarf: P.beige,
    hat: P.sageMist,
    skin: P.skinTan,
    hair: P.cocoa,
    mug: P.clay,
    phase: 1.9,
    chatDir: -1,
  },
  {
    pos: [-2.34, SEAT_TOP, 0.72],
    rotY: Math.PI / 2 - 0.1,
    coat: P.sageMist,
    scarf: P.clay,
    hat: P.tangerine,
    skin: P.skin,
    hair: P.cocoa,
    mug: P.beige,
    phase: 3.4,
    chatDir: 0.5,
  },
  {
    pos: [2.42, SEAT_TOP, -0.68],
    rotY: Math.PI / 2,
    coat: P.dustyGreen,
    scarf: P.tangerine,
    hat: P.beige,
    skin: P.skinTan,
    hair: P.woodDark,
    mug: P.clay,
    phase: 5.1,
    chatDir: -0.4,
  },
]

function SeatedVisitor({ pos, rotY, coat, scarf, hat, skin, hair, mug, phase, chatDir }: VisitorSpec) {
  const upperRef = useRef<THREE.Group>(null)
  const headRef = useRef<THREE.Group>(null)
  const armRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const calm = motion.reduced ? 0 : 1
    const t = clock.elapsedTime + phase
    if (upperRef.current) {
      upperRef.current.rotation.x = Math.sin(t * 1.4) * 0.03 * calm
      upperRef.current.rotation.z = Math.cos(t * 1.1) * 0.025 * calm
    }
    if (headRef.current) {
      const chatYaw = chatDir * (0.12 + 0.14 * Math.sin(t * 1.65))
      headRef.current.rotation.y = (chatYaw + Math.sin(t * 0.85) * 0.1) * calm
      headRef.current.rotation.x = Math.sin(t * 2.1) * 0.05 * calm
    }
    if (armRef.current) {
      // Hold mug near chest most of the time, periodically tilting up for a cozy sip
      const sipCycle = Math.max(0, Math.sin(t * 0.72) - 0.35) / 0.65
      const sip = sipCycle * sipCycle * (3 - 2 * sipCycle)
      armRef.current.rotation.x = -0.06 - sip * 0.42 * calm
      armRef.current.rotation.y = -0.26
    }
  })

  const coatMat = pencil(coat)
  const scarfMat = pencil(scarf)
  const hatMat = pencil(hat)
  const skinMat = pencil(skin)
  const hairMat = pencil(hair)
  const eyeMat = pencil(P.iron)
  const cheekMat = pencil(P.pink)

  return (
    <group name="character" position={pos} rotation={[0, rotY, 0]}>
      {/* seated thighs, shins and boots resting on the wood floor */}
      {([-1, 1] as const).map((s) => (
        <group key={s} position={[s * 0.085, 0, 0]}>
          <Cyl r={0.052} h={0.16} pos={[0, 0.042, 0.08]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={8} />
          <Cyl r={0.048} h={0.16} pos={[0, -0.055, 0.15]} color={P.iron} seg={8} />
          <mesh geometry={CHIBI_SPHERE} material={pencil(P.woodDark)} position={[0, -0.145, 0.175]} scale={[0.064, 0.036, 0.086]} />
        </group>
      ))}

      {/* upper body: torso, scarf, arms, held mug, head */}
      <group ref={upperRef} position={[0, 0.04, 0]}>
        <mesh geometry={CHIBI_SPHERE} material={coatMat} position={[0, 0.15, 0]} scale={[0.18, 0.185, 0.17]} castShadow />
        <mesh geometry={CHIBI_SCARF} material={scarfMat} position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <Box size={[0.065, 0.14, 0.045]} pos={[0.05, 0.19, 0.155]} rot={[-0.18, 0, -0.12]} color={scarf} />

        {/* left arm resting on lap */}
        <Cyl r={0.044} h={0.15} pos={[-0.18, 0.16, 0.06]} rot={[0.75, 0, -0.15]} color={coat} seg={8} />
        <mesh geometry={CHIBI_SPHERE} material={hatMat} position={[-0.17, 0.1, 0.13]} scale={0.052} />

        {/* right arm holding a warm mug of hot chocolate */}
        <group ref={armRef} position={[0.18, 0.24, 0.02]} rotation-order="YXZ" rotation={[-0.06, -0.26, 0]}>
          <Cyl r={0.044} h={0.15} pos={[0, -0.03, 0.07]} rot={[1.15, 0, 0]} color={coat} seg={8} />
          <mesh geometry={CHIBI_SPHERE} material={hatMat} position={[0, -0.05, 0.15]} scale={0.052} />
          <group position={[0, -0.04, 0.19]}>
            <Cyl r={0.034} h={0.06} pos={[0, 0, 0]} color={mug} seg={8} />
            <Cyl r={0.028} h={0.012} pos={[0, 0.036, 0]} color={P.cocoa} seg={8} />
          </group>
        </group>

        {/* chibi head with hair, cozy knit beanie and rosy face */}
        <group ref={headRef} position={[0, 0.41, 0]}>
          <mesh geometry={CHIBI_SPHERE} material={skinMat} scale={0.18} castShadow />
          <mesh geometry={CHIBI_HAIR} material={hairMat} position={[0, 0.005, 0]} rotation={[-0.36, 0, 0]} />
          <mesh geometry={CHIBI_SPHERE} material={eyeMat} position={[-0.062, 0.0, 0.168]} scale={0.024} />
          <mesh geometry={CHIBI_SPHERE} material={eyeMat} position={[0.062, 0.0, 0.168]} scale={0.024} />
          <mesh geometry={CHIBI_SPHERE} material={cheekMat} position={[-0.105, -0.034, 0.14]} scale={[0.034, 0.022, 0.018]} />
          <mesh geometry={CHIBI_SPHERE} material={cheekMat} position={[0.105, -0.034, 0.14]} scale={[0.034, 0.022, 0.018]} />
          <mesh geometry={CHIBI_SMILE} material={pencil(P.clayDeep)} position={[0, -0.06, 0.17]} />
          <mesh geometry={CHIBI_HAT_RIM} material={pencil(P.beige)} position={[0, 0.118, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={CHIBI_HAT_DOME} material={hatMat} position={[0, 0.122, 0]} scale={[1, 0.88, 1]} castShadow />
          <mesh geometry={CHIBI_SPHERE} material={pencil(P.snow)} position={[0, 0.295, 0]} scale={0.052} />
        </group>
      </group>
    </group>
  )
}

function UpperInterior() {
  return (
    <group>
      {/* warm wood floor and layered woven aisle runner (>= 12 mm vertical steps) */}
      <Box size={[L - WALL_T * 2, FLOOR_H, W - WALL_T * 2]} pos={[0, UPPER_Y + FLOOR_H / 2, 0]} color={P.floorWood} receive />
      <Box size={[4.9, 0.02, 0.44]} pos={[-0.6, FLOOR_TOP + 0.01, 0]} color={P.clay} receive />
      <Box size={[4.65, 0.016, 0.26]} pos={[-0.6, FLOOR_TOP + 0.024, 0]} color={P.beige} receive />

      {/* rear stairwell landing + balustrade (-x, -z) */}
      <group position={[-3.65, FLOOR_TOP, -0.68]}>
        <Box size={[1.05, 0.02, 0.72]} pos={[0, 0.01, 0]} color={P.nightDeep} />
        <Box size={[0.22, 0.02, 0.64]} pos={[-0.36, 0.04, 0]} color={P.woodDark} />
        <Box size={[0.22, 0.02, 0.64]} pos={[-0.12, 0.08, 0]} color={P.woodDark} />
        <Box size={[0.22, 0.02, 0.64]} pos={[0.12, 0.12, 0]} color={P.woodDark} />
        {/* handrail enclosing the stairwell on its aisle and east edges */}
        <Box size={[1.06, 0.04, 0.05]} pos={[0, 0.44, 0.36]} color={P.wood} />
        <Box size={[0.05, 0.04, 0.72]} pos={[0.53, 0.44, 0]} color={P.wood} />
        {[-0.48, 0, 0.52].map((px) => (
          <Cyl key={px} r={0.022} h={0.44} pos={[px, 0.22, 0.36]} color={P.iron} seg={6} />
        ))}
        <Cyl r={0.022} h={0.44} pos={[0.53, 0.22, -0.32]} color={P.iron} seg={6} />
      </group>

      {/* rear tea & pastry sideboard (-x, +z) */}
      <group position={[-3.65, FLOOR_TOP, 0.78]}>
        <Box size={[1.1, 0.42, 0.54]} pos={[0, 0.21, 0]} color={P.woodDark} />
        <Box size={[1.16, 0.04, 0.6]} pos={[0, 0.44, 0]} color={P.wood} receive />
        {/* brass cocoa urn */}
        <Cyl r={0.09} h={0.16} pos={[-0.3, 0.54, -0.02]} color={P.gold} seg={10} />
        <Cyl r={0.05} h={0.03} pos={[-0.3, 0.635, -0.02]} color={P.woodDark} seg={8} />
        {/* pastry platter */}
        <Cyl r={0.13} h={0.016} pos={[0.06, 0.468, 0]} color={P.beige} seg={12} />
        <Box size={[0.055, 0.03, 0.055]} pos={[0.01, 0.491, 0.02]} rot={[0, 0.3, 0]} color={P.kraft} />
        <Box size={[0.05, 0.03, 0.05]} pos={[0.1, 0.491, -0.02]} rot={[0, -0.5, 0]} color={P.tangerine} />
        {/* spare stacked mugs */}
        <CafeMug pos={[0.36, 0.46, 0.04]} color={P.clay} rotY={0.8} />
        <CafeMug pos={[0.42, 0.46, -0.1]} color={P.beige} rotY={2.1} />
      </group>

      {/* four cozy booths with wooden dividers, cushioned banquettes, tea tables, mugs & glowing lamps */}
      {BOOTHS.map((b, i) => (
        <Booth key={i} {...b} />
      ))}

      {/* mid-south airy window lounge banquette (+z, keeps foreground sightline open into Booth 3) */}
      <group position={[0.26, FLOOR_TOP, 0.84]}>
        <Box size={[1.78, 0.11, 0.48]} pos={[0, 0.055, 0]} color={P.woodDark} />
        <Box size={[1.72, 0.07, 0.46]} pos={[0, 0.145, 0]} color={P.tangerine} />
        <Box size={[0.16, 0.15, 0.1]} pos={[-0.55, 0.25, 0.14]} rot={[-0.22, 0.18, 0.08]} color={P.beige} kind="paper" />
        <Box size={[0.16, 0.15, 0.1]} pos={[0.52, 0.25, 0.14]} rot={[-0.2, -0.22, -0.1]} color={P.clay} kind="paper" />
      </group>

      {/* tiny potted winter pine tucked in the alcove between Booth 3 and the Front Booth */}
      <group position={[1.64, FLOOR_TOP, -0.86]}>
        <Cyl r={0.12} h={0.18} pos={[0, 0.09, 0]} color={P.clay} seg={10} />
        <Cyl r={0.03} h={0.1} pos={[0, 0.22, 0]} color={P.woodDark} seg={6} />
        <mesh geometry={MINI_PINE_GEO} material={pencil(P.pine, { kind: 'foliage' })} position={[0, 0.4, 0]} castShadow />
        <Cyl r={0.035} h={0.035} pos={[0, 0.59, 0]} color={P.gold} lit={2.0} seg={6} />
      </group>

      {/* front-south window bench with a wrapped parcel and warm corner lamp */}
      <group position={[2.95, FLOOR_TOP, 0.84]}>
        <Box size={[1.65, 0.11, 0.46]} pos={[0, 0.055, 0]} color={P.woodDark} />
        <Box size={[1.6, 0.07, 0.44]} pos={[0, 0.145, 0]} color={P.teaGreen} />
        <Box size={[0.24, 0.16, 0.22]} pos={[-0.45, 0.26, 0]} rot={[0, 0.25, 0]} color={P.clay} />
        <Box size={[0.25, 0.184, 0.04]} pos={[-0.45, 0.262, 0]} rot={[0, 0.25, 0]} color={P.beige} />
        <TableLamp pos={[0.56, 0.18, 0]} />
      </group>

      {/* four miniature seated café visitors sipping hot chocolate */}
      {VISITORS.map((v, i) => (
        <SeatedVisitor key={i} {...v} />
      ))}
    </group>
  )
}

/** Red double-decker bus parked as a hot-drinks café: serving hatch on +z, cut-away upper-deck tea lounge inside. */
export function DoubleDecker() {
  const here = useRabbit((s) => s.inside === 'doubleDecker')
  const { x, z, rotY } = LAYOUT.doubleDecker
  const upperY = UPPER_Y
  const starMat = glow(P.gold, 2.8)

  const sideRefs = useRef<(THREE.Group | null)[]>([])
  const cornerRefs = useRef<(THREE.Group | null)[]>([])
  const roofRef = useRef<THREE.Group>(null)
  const interiorRef = useRef<THREE.Group>(null)
  const fade = useRef(0)
  const sideFade = useRef([0, 0, 0, 0])

  useEffect(() => registerFootprint('doubleDecker', x, z, rotY, L, W), [x, z, rotY])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    const { camYaw } = useWorld.getState()
    const target = isCutaway(x, z, camera.zoom) ? 1 : 0
    const ease = Math.min(1, dt * FADE_RATE)

    if (fade.current !== target) {
      fade.current = easeTo(fade.current, target, ease)
      const k = fade.current
      if (roofRef.current) {
        roofRef.current.scale.y = Math.max(0.001, 1 - k)
        roofRef.current.visible = k < 0.98
      }
    }
    setCutawayShadow(roofRef.current, fade.current === 0 && target === 0)

    const sf = sideFade.current
    let changed = false
    for (let i = 0; i < 4; i++) {
      const side = SIDES[i]!
      const t = target && facesCamera(side.angle + rotY, camYaw) ? 1 : 0
      setCutawayShadow(sideRefs.current[i] ?? null, sf[i] === 0 && t === 0)
      if (sf[i] === t) continue
      sf[i] = easeTo(sf[i] ?? 0, t, ease)
      changed = true
      const g = sideRefs.current[i]
      if (g) {
        g.scale.y = Math.max(0.001, 1 - (sf[i] ?? 0))
        g.visible = (sf[i] ?? 0) < 0.98
      }
    }
    if (changed) {
      for (let i = 0; i < 4; i++) {
        const { a, b } = CORNERS[i]!
        const k = Math.min(sf[a] ?? 0, sf[b] ?? 0)
        const g = cornerRefs.current[i] ?? null
        setCutawayShadow(g, k === 0)
        if (g) {
          g.scale.y = Math.max(0.001, 1 - k)
          g.visible = k < 0.98
        }
      }
    }

    if (interiorRef.current) {
      interiorRef.current.visible = fade.current > 0.01
    }
  })

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'doubleDecker', ...RIGID }}>
      <InteriorDoor id="doubleDecker" W={L} D={W} H={4.2} />
      {here && <Swept><DoubleDeckerAnnex /></Swept>}
      {/* chassis and wheels */}
      <Box size={[L - 0.2, 0.3, W - 0.2]} pos={[0, 0.5, 0]} color={P.iron} />
      {[-2.9, 2.9].flatMap((wx) =>
        [-1, 1].map((s) => (
          <Cyl key={`${wx}${s}`} r={0.48} h={0.3} pos={[wx, 0.48, s * (W / 2 - 0.05)]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={12} />
        )),
      )}

      {/* lower deck and cream band */}
      <Box size={[L, DECK_H, W]} pos={[0, BODY_Y + DECK_H / 2, 0]} color={P.red} />
      <Box size={[L + 0.04, 0.12, W + 0.04]} pos={[0, BODY_Y + DECK_H + 0.06, 0]} color={P.cream} />

      {/* upper-deck permanent low sills and cut-away upper walls + windows */}
      {SIDES.map((sd, i) => {
        const [px, pz] = sd.pos
        const [sx, sz] = sd.size
        return (
          <group key={sd.name} position={[px, upperY, pz]}>
            <Box size={[sx, SILL_H, sz]} pos={[0, SILL_H / 2, 0]} color={P.red} />
            <group
              position={[0, SILL_H, 0]}
              ref={(g) => {
                sideRefs.current[i] = g
              }}
            >
              <group userData={RIGID}>
                <Box size={[sx, UPPER_WALL_H, sz]} pos={[0, UPPER_WALL_H / 2, 0]} color={P.red} />
                {(sd.name === 'front' || sd.name === 'back') &&
                  WIN_XS.map((wx) => (
                    <Box
                      key={`u${sd.name}${wx}`}
                      size={[1.3, 0.62, 0.165]}
                      pos={[wx, 0.62 - SILL_H, sd.name === 'front' ? 0.0075 : -0.0075]}
                      color={P.warmLight}
                      lit={1.5}
                    />
                  ))}
                {sd.name === 'right' && (
                  <>
                    <Box size={[0.165, 0.7, 1.9]} pos={[0.0075, 0.62 - SILL_H, 0]} color={P.warmLight} lit={1.4} />
                    <Box size={[0.04, 0.26, 1.2]} pos={[0.07, 1.02 - SILL_H, 0]} color={P.gold} lit={2.2} />
                  </>
                )}
              </group>
            </group>
          </group>
        )
      })}

      {/* upper-deck corner stubs and upper corner pillars */}
      {CORNERS.map(({ sx, sz }, i) => (
        <group key={`${sx}${sz}`} position={[sx * (L / 2 - WALL_T / 2), upperY, sz * (W / 2 - WALL_T / 2)]}>
          <Box size={[WALL_T, SILL_H, WALL_T]} pos={[0, SILL_H / 2, 0]} color={P.red} />
          <group
            position={[0, SILL_H, 0]}
            ref={(g) => {
              cornerRefs.current[i] = g
            }}
          >
            <group userData={RIGID}>
              <Box size={[WALL_T, UPPER_WALL_H, WALL_T]} pos={[0, UPPER_WALL_H / 2, 0]} color={P.red} />
            </group>
          </group>
        </group>
      ))}

      {/* upper-deck tea lounge interior (shown when zoomed in and cutting away) */}
      <group ref={interiorRef} visible={false}>
        <UpperInterior />
      </group>

      {/* upper-deck roof, snow cap, fairy lights and roof tree (squashes flat on cutaway) */}
      <group ref={roofRef} position={[0, ROOF_Y, 0]}>
        <group position={[0, -ROOF_Y, 0]} userData={RIGID}>
          <Box size={[L + 0.1, 0.14, W + 0.1]} pos={[0, upperY + 1.27, 0]} color={P.redDeep} />
          <Box size={[L - 0.5, 0.09, W - 0.4]} pos={[0, upperY + 1.38, 0]} color={P.snow} />
          <Dots points={ROOF_BULBS} material={glow(P.warmLight, 2.4)} radius={0.05} />
          <Cyl r={0.06} h={0.3} pos={[TREE_X, upperY + 1.6, 0]} color={P.woodDark} seg={6} />
          <mesh geometry={TREE_GEO} material={pencil(P.pine, { kind: 'foliage' })} position={[TREE_X, TREE_CY, 0]} castShadow />
          <Dots points={FAIRY_BULBS} material={glow(P.warmLight, 2.4)} radius={0.045} />
          <mesh geometry={STAR_GEO} material={starMat} position={[TREE_X, STAR_Y, 0]} />
        </group>
      </group>

      {/* back (-z) side: ordinary lower windows. Front (+z): the open serving hatch */}
      {WIN_XS.map((wx) => (
        <Box key={`lb${wx}`} size={[1.3, 0.7, 0.04]} pos={[wx, BODY_Y + 0.85, -W / 2 - 0.01]} color={P.warmLight} lit={1.4} />
      ))}
      <Box size={[0.04, 0.8, 1.9]} pos={[L / 2 + 0.01, BODY_Y + 0.8, 0]} color={P.warmLight} lit={1.4} />
      <Box size={[4.6, 0.8, 0.05]} pos={[-0.4, BODY_Y + 0.85, W / 2 + 0.01]} color={P.warmLight} lit={1.7} />
      {[-3.4, 3.4].map((wx) => (
        <Box key={`lf${wx}`} size={[1.1, 0.7, 0.04]} pos={[wx, BODY_Y + 0.85, W / 2 + 0.01]} color={P.warmLight} lit={1.4} />
      ))}
      <Box size={[4.8, 0.08, 0.55]} pos={[-0.4, BODY_Y + 0.42, W / 2 + 0.28]} color={P.wood} />

      {/* striped awning over the hatch */}
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[0.65, 0.05, 1.0]}
          pos={[-0.4 + (i - (STRIPES - 1) / 2) * 0.65, BODY_Y + 1.48, W / 2 + 0.55]}
          rot={[0.42, 0, 0]}
          color={i % 2 === 0 ? P.redDeep : P.cream}
          kind="paper"
        />
      ))}

      {[-3.5, -1.75, 0, 1.75, 3.5].map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
        return <Collide key={lx} x={cx} z={cz} r={1.3} />
      })}
    </group>
  )
}
