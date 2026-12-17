import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Shimenawa } from './Shimenawa'

// Gate-local frame: you walk through along local z; the pillars stand in rows at local z = ±PILLAR_Z.
// Floor at y = 0. The clear centre passage is the gap between the inner pillars (|x| < 1.6).
const PILLAR_XS = [-3.6, -1.6, 1.6, 3.6] as const
const PILLAR_ZS = [-1.2, 1.2] as const
const PILLAR_Y0 = 0.3 // top of the stone platform
const PILLAR_H = 5.0
const BEAM_Y = 5.0 // lower tie beam
const LINTEL_Y = 5.6 // black kasagi lintel
const ROOF_Y = 6.02 // underside of the big hip roof
const ROOF_H = 1.2
const ROOF_HX = 5.0 // half-width of the roof base (along x)
const ROOF_HZ = 2.4 // half-depth of the roof base (along z)

// Giant red paper lantern hanging in the middle of the passage, clear of the walkway.
const LANTERN_CY = 4.4
const LANTERN_RX = 0.9
const LANTERN_RY = 1.4 // so it spans 3.0..5.8 (bottom >= 2.4 m)
const GUARDIAN_XS = [-2.6, 2.6] as const

/** One vermilion pillar with a gold ring at its foot and an iron cap. */
function Pillar({ px, pz }: { px: number; pz: number }) {
  return (
    <group position={[px, 0, pz]}>
      <Cyl r={0.36} h={PILLAR_H} pos={[0, PILLAR_Y0 + PILLAR_H / 2, 0]} color={P.vermilion} seg={12} />
      <Cyl r={0.4} h={0.14} pos={[0, 0.45, 0]} color={P.gold} seg={12} />
      <Cyl r={0.42} h={0.2} pos={[0, PILLAR_Y0 + PILLAR_H + 0.1, 0]} color={P.iron} seg={12} />
    </group>
  )
}

/** Guardian niche: a stone plinth, an indigo statue with a red head, caged in iron bars. */
function Guardian({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Box size={[0.9, 0.25, 0.9]} pos={[0, PILLAR_Y0 + 0.125, 0]} color={P.stone} receive />
      <Box size={[0.42, 1.1, 0.36]} pos={[0, 1.1, 0]} color={P.indigo} />
      <Box size={[0.3, 0.3, 0.3]} pos={[0, 1.8, 0]} color={P.redDeep} />
      {[-0.45, 0.45].flatMap((dx) =>
        [-0.45, 0.45].map((dz) => (
          <Box key={`${dx}${dz}`} size={[0.04, 1.6, 0.04]} pos={[dx, 1.35, dz]} color={P.iron} />
        )),
      )}
      <Box size={[0.94, 0.05, 0.94]} pos={[0, 2.18, 0]} color={P.iron} />
    </group>
  )
}

/** Hanging red lantern, ellipsoidal, with cream pale bands and iron caps. */
function Lantern() {
  const geo = useMemo(() => new THREE.SphereGeometry(1, 20, 14), [])
  const bands = [-0.9, -0.3, 0.3, 0.9]
  return (
    <group position={[0, LANTERN_CY, 0]}>
      <mesh geometry={geo} material={glow(P.red, 2.2)} scale={[LANTERN_RX, LANTERN_RY, LANTERN_RX]} />
      {bands.map((dy) => {
        const r = LANTERN_RX * Math.sqrt(1 - (dy / LANTERN_RY) ** 2) + 0.02
        return <Cyl key={dy} r={r} h={0.07} pos={[0, dy, 0]} color={P.cream} seg={16} />
      })}
      <Cyl r={0.3} h={0.16} pos={[0, LANTERN_RY - 0.08, 0]} color={P.iron} seg={12} />
      <Cyl r={0.26} h={0.16} pos={[0, -LANTERN_RY + 0.08, 0]} color={P.iron} seg={12} />
    </group>
  )
}

/** Kaminarimon: the Senso-ji thunder gate with its giant lantern. You walk through it along local z. */
export function Kaminarimon() {
  const { x, z, rotY } = LAYOUT.kaminarimon
  const roofGeo = useMemo(() => new THREE.ConeGeometry(ROOF_HX * Math.SQRT2, ROOF_H, 4), [])
  const colliders = PILLAR_ZS.flatMap((pz) =>
    PILLAR_XS.map((px) => localToWorld(x, z, rotY, px, pz)),
  )
  // guardian cages (0.9 m square) between the inner and outer pillars, outside the |x| < 1.1 passage
  const guardianColliders = GUARDIAN_XS.map((gx) => localToWorld(x, z, rotY, gx, 0))

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* stone platform */}
      <Box size={[11, PILLAR_Y0, 4.6]} pos={[0, PILLAR_Y0 / 2, 0]} color={P.stoneShade} receive />

      {PILLAR_ZS.flatMap((pz) => PILLAR_XS.map((px) => <Pillar key={`${px}${pz}`} px={px} pz={pz} />))}

      {/* tie beams and black lintels run along x across each row of pillars */}
      {PILLAR_ZS.map((pz) => (
        <group key={pz} position={[0, 0, pz]}>
          <Box size={[9.0, 0.28, 0.28]} pos={[0, BEAM_Y, 0]} color={P.vermilion} />
          <Box size={[9.8, 0.36, 0.5]} pos={[0, LINTEL_Y, 0]} color={P.iron} />
          {/* New Year shimenawa between the inner pillars, clear of the giant lantern */}
          <Shimenawa x0={-1.6 + 0.4} x1={1.6 - 0.4} y={BEAM_Y - 0.3} sag={0.2} />
        </group>
      ))}
      {/* gold plaque on the front tie beam */}
      <Box size={[1.2, 0.55, 0.06]} pos={[0, BEAM_Y, 1.36]} color={P.gold} />

      {/* eave slab, snow along its edge, and a hip roof of dark tiles */}
      <Box size={[ROOF_HX * 2 + 0.2, 0.22, ROOF_HZ * 2 + 0.2]} pos={[0, ROOF_Y - 0.11, 0]} color={P.roof} />
      <Box size={[ROOF_HX * 2 + 0.2, 0.08, ROOF_HZ * 2 + 0.2]} pos={[0, ROOF_Y + 0.04, 0]} color={P.snow} />
      <group position={[0, ROOF_Y + ROOF_H / 2, 0]} scale={[1, 1, ROOF_HZ / ROOF_HX]}>
        <mesh geometry={roofGeo} material={pencil(P.roof)} rotation={[0, Math.PI / 4, 0]} castShadow />
      </group>
      {/* upswept corners and gold ornaments at each corner */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`}>
            <Box size={[1.0, 0.12, 0.6]} pos={[sx * (ROOF_HX + 0.1), ROOF_Y + 0.08, sz * (ROOF_HZ + 0.05)]} rot={[sz * 0.35, 0, -sx * 0.35]} color={P.roof} />
            <Box size={[0.22, 0.22, 0.22]} pos={[sx * ROOF_HX, ROOF_Y + 0.22, sz * ROOF_HZ]} color={P.gold} />
          </group>
        )),
      )}
      <Cyl r={0.05} h={0.5} pos={[0, ROOF_Y + ROOF_H + 0.25, 0]} color={P.gold} seg={6} />
      <mesh position={[0, ROOF_Y + ROOF_H + 0.55, 0]} material={pencil(P.gold)} castShadow>
        <sphereGeometry args={[0.14, 8, 6]} />
      </mesh>

      <Lantern />

      {GUARDIAN_XS.map((gx) => (
        <Guardian key={gx} x={gx} />
      ))}

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.5} />
      ))}
      {guardianColliders.map(([cx, cz], i) => (
        <Collide key={`g${i}`} x={cx} z={cz} r={0.6} />
      ))}
    </group>
  )
}
