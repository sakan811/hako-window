import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Pub-local frame: facade faces +z, long axis along x. Floor at y = 0.
const W = 7.5
const D = 5
const PLINTH = 0.15
const GROUND_TOP = 2.8
const UPPER_TOP = 5.1
const RIDGE = 7.0
const HALF_SPAN = D / 2 + 0.4 // eave overhang
const RISE = RIDGE - UPPER_TOP
const SLOPE = Math.atan2(RISE, HALF_SPAN)
const SLOPE_LEN = Math.hypot(HALF_SPAN, RISE)
const FACE_Z = D / 2 + 0.15 // upper floor jetties out a little over the ground floor

const EAVE_BULBS: V3[] = Array.from({ length: 16 }, (_, i) => [-3.75 + i * 0.5, UPPER_TOP - 0.08, HALF_SPAN - 0.02] as V3)
const HOLLY_BERRIES: V3[] = Array.from({ length: 7 }, (_, i) => {
  const a = (i / 7) * Math.PI * 2
  return [Math.cos(a) * 0.3, 2.0 + Math.sin(a) * 0.3, D / 2 + 0.2] as V3
})

/** Half-timbered pub: plaster and dark beams, slate roof with snow, glowing bay windows and a hanging sign. */
export function Pub() {
  const { x, z, rotY } = LAYOUT.pub
  const gableGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-HALF_SPAN, 0)
    s.lineTo(HALF_SPAN, 0)
    s.lineTo(0, RISE)
    s.closePath()
    // shape x -> world z, extrusion -> world -x
    return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }).rotateY(-Math.PI / 2)
  }, [])

  const colliders = [
    ...[-3, -1, 1, 3].map((lx) => [...localToWorld(x, z, rotY, lx, 0), 2.45] as const),
    ...[-3.3, 3.3].map((lx) => [...localToWorld(x, z, rotY, lx, D / 2 + 0.9), 0.4] as const),
  ]
  const roofCenterY = (UPPER_TOP + RIDGE) / 2 + 0.05
  const roofCenterZ = HALF_SPAN / 2

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* stone plinth, plaster ground floor and jettied upper floor */}
      <Box size={[W + 0.3, PLINTH, D + 0.3]} pos={[0, PLINTH / 2, 0]} color={P.stoneShade} receive />
      <Box size={[W, GROUND_TOP - PLINTH, D]} pos={[0, PLINTH + (GROUND_TOP - PLINTH) / 2, 0]} color={P.cream} />
      <Box size={[W + 0.3, 0.2, D + 0.3]} pos={[0, GROUND_TOP + 0.1, 0]} color={P.woodDark} />
      <Box size={[W + 0.3, UPPER_TOP - GROUND_TOP - 0.2, D + 0.3]} pos={[0, (GROUND_TOP + 0.2 + UPPER_TOP) / 2, 0]} color={P.cream} />

      {/* timber frame on the upper floor, front and back */}
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0, s * (FACE_Z + 0.03)]}>
          {[-3.6, -1.8, 0, 1.8, 3.6].map((px) => (
            <Box key={px} size={[0.13, UPPER_TOP - GROUND_TOP - 0.2, 0.08]} pos={[px, (GROUND_TOP + 0.2 + UPPER_TOP) / 2, 0]} color={P.woodDark} />
          ))}
          <Box size={[W + 0.3, 0.12, 0.08]} pos={[0, UPPER_TOP - 0.06, 0]} color={P.woodDark} />
          <Box size={[W + 0.3, 0.1, 0.08]} pos={[0, (GROUND_TOP + 0.2 + UPPER_TOP) / 2, 0]} color={P.woodDark} />
          {[-2.7, 0.9, 2.7].map((px, i) => (
            <Box key={`d${px}`} size={[0.1, 1.5, 0.08]} pos={[px, 3.95, 0]} rot={[0, 0, i % 2 === 0 ? 0.6 : -0.6]} color={P.woodDark} />
          ))}
        </group>
      ))}

      {/* ground-floor beams at the corners */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Box key={`${sx}${sz}`} size={[0.2, GROUND_TOP - PLINTH, 0.2]} pos={[sx * (W / 2), PLINTH + (GROUND_TOP - PLINTH) / 2, sz * (D / 2)]} color={P.woodDark} />
        )),
      )}

      {/* glowing windows: bay windows either side of the door, three above */}
      {[-2.4, 2.4].map((wx) => (
        <group key={wx}>
          <Box size={[1.7, 1.1, 0.06]} pos={[wx, 1.5, D / 2 + 0.02]} color={P.woodDark} />
          <Box size={[1.5, 0.9, 0.06]} pos={[wx, 1.5, D / 2 + 0.05]} color={P.warmLight} lit={1.6} />
          <Box size={[0.06, 0.9, 0.07]} pos={[wx, 1.5, D / 2 + 0.07]} color={P.woodDark} />
          <Box size={[1.7, 0.1, 0.3]} pos={[wx, 0.92, D / 2 + 0.15]} color={P.woodDark} />
        </group>
      ))}
      {[-2.7, 0, 2.7].map((wx) => (
        <group key={`u${wx}`}>
          <Box size={[1.1, 0.95, 0.05]} pos={[wx, 3.95, FACE_Z + 0.06]} color={P.woodDark} />
          <Box size={[0.9, 0.75, 0.05]} pos={[wx, 3.95, FACE_Z + 0.09]} color={P.warmLight} lit={1.6} />
        </group>
      ))}

      {/* door under a small lit porch, holly wreath */}
      <Box size={[1.2, 2.1, 0.12]} pos={[0, 1.2, D / 2 + 0.03]} color={P.woodDark} />
      <Box size={[0.8, 1.2, 0.05]} pos={[0, 1.5, D / 2 + 0.1]} color={P.warmLight} lit={0.9} />
      <Box size={[1.7, 0.12, 0.9]} pos={[0, 2.4, D / 2 + 0.4]} color={P.woodDark} />
      <Box size={[1.5, 0.05, 0.8]} pos={[0, 2.5, D / 2 + 0.4]} color={P.snow} />
      <Dots points={HOLLY_BERRIES} material={pencil(P.red)} radius={0.06} />
      <Cyl r={0.34} h={0.05} pos={[0, 2.0, D / 2 + 0.2]} rot={[Math.PI / 2, 0, 0]} color={P.pine} seg={14} />

      {/* slate roof, two slopes, snow cover, ridge and gables */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[W + 0.7, 0.16, SLOPE_LEN]} pos={[0, roofCenterY, s * roofCenterZ]} rot={[s * SLOPE, 0, 0]} color={P.roof} />
          <Box
            size={[W + 0.5, 0.1, SLOPE_LEN * 0.7]}
            pos={[0, roofCenterY + 0.1 + RISE * 0.15, s * (roofCenterZ * 0.7)]}
            rot={[s * SLOPE, 0, 0]}
            color={P.snow}
          />
        </group>
      ))}
      <Box size={[W + 0.8, 0.2, 0.3]} pos={[0, RIDGE + 0.07, 0]} color={P.roof} />
      {[1, -1].map((s) => (
        <mesh key={`g${s}`} geometry={gableGeo} material={pencil(P.cream)} position={[s * (W / 2 + 0.01) + (s > 0 ? 0.14 : 0), UPPER_TOP, 0]} castShadow />
      ))}
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.4)} radius={0.05} />

      {/* chimney with a snow cap */}
      <Box size={[0.8, 2.0, 0.8]} pos={[-2.4, RIDGE + 0.2, -0.3]} color={P.redDeep} />
      <Box size={[1.0, 0.14, 1.0]} pos={[-2.4, RIDGE + 1.25, -0.3]} color={P.stoneShade} />
      <Box size={[0.9, 0.07, 0.9]} pos={[-2.4, RIDGE + 1.35, -0.3]} color={P.snow} />

      {/* hanging pub sign on an iron bracket at the right corner */}
      <Box size={[0.07, 0.07, 1.0]} pos={[W / 2 - 0.5, 2.75, D / 2 + 0.55]} color={P.iron} />
      <Box size={[0.025, 0.3, 0.025]} pos={[W / 2 - 0.5, 2.55, D / 2 + 0.2]} color={P.iron} />
      <Box size={[0.025, 0.3, 0.025]} pos={[W / 2 - 0.5, 2.55, D / 2 + 0.9]} color={P.iron} />
      <Box size={[0.06, 0.8, 0.9]} pos={[W / 2 - 0.5, 2.1, D / 2 + 0.55]} color={P.woodDark} />
      <Box size={[0.08, 0.6, 0.7]} pos={[W / 2 - 0.5, 2.1, D / 2 + 0.55]} color={P.pine} />
      <Cyl r={0.2} h={0.1} pos={[W / 2 - 0.5, 2.1, D / 2 + 0.55]} rot={[0, 0, Math.PI / 2]} color={P.gold} lit={1.4} seg={12} />

      {/* barrel table and stools by the door */}
      <Cyl r={0.34} h={0.95} pos={[3.3, 0.55, D / 2 + 0.9]} color={P.wood} seg={12} />
      <Cyl r={0.36} h={0.05} pos={[3.3, 1.05, D / 2 + 0.9]} color={P.woodDark} seg={12} />
      <Cyl r={0.12} h={0.14} pos={[3.2, 1.15, D / 2 + 0.9]} color={P.cream} seg={8} />
      <Cyl r={0.34} h={0.95} pos={[-3.3, 0.55, D / 2 + 0.9]} color={P.wood} seg={12} />
      <Cyl r={0.36} h={0.05} pos={[-3.3, 1.05, D / 2 + 0.9]} color={P.woodDark} seg={12} />

      {colliders.map(([cx, cz, r], i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </group>
  )
}
