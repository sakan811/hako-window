import { Sway } from './Motion'
import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { Enterable } from './Enterable'
import { PubInterior } from './PubInterior'
import { PubAnnex } from './PubAnnex'

// Pub-local frame: facade faces +z, long axis along x. Floor at y = 0.
const W = 8
const D = 6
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
  return [Math.cos(a) * 0.3, 2.6 + Math.sin(a) * 0.3, D / 2 + 0.22] as V3
})

/** Half-timbered pub you can walk into: bar, hearth and tables inside; the upper floor and roof lift away while you're in. */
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

  const roofCenterY = (UPPER_TOP + RIDGE) / 2 + 0.05
  const roofCenterZ = HALF_SPAN / 2
  const TABLE_Z = D / 2 + 0.9

  const upper = (
    <>
      {/* ceiling beam and the jettied upper floor */}
      <Box size={[W + 0.3, 0.2, D + 0.3]} pos={[0, GROUND_TOP + 0.1, 0]} color={P.woodDark} />
      <Box size={[W + 0.3, UPPER_TOP - GROUND_TOP - 0.2, D + 0.3]} pos={[0, (GROUND_TOP + 0.2 + UPPER_TOP) / 2, 0]} color={P.cream} />
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0, s * (FACE_Z + 0.03)]}>
          {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((px) => (
            <Box key={px} size={[0.13, UPPER_TOP - GROUND_TOP - 0.2, 0.08]} pos={[px, (GROUND_TOP + 0.2 + UPPER_TOP) / 2, 0]} color={P.woodDark} />
          ))}
          <Box size={[W + 0.3, 0.12, 0.08]} pos={[0, UPPER_TOP - 0.06, 0]} color={P.woodDark} />
          <Box size={[W + 0.3, 0.1, 0.08]} pos={[0, (GROUND_TOP + 0.2 + UPPER_TOP) / 2, 0]} color={P.woodDark} />
          {[-3.2, 1.6, 3.2].map((px, i) => (
            <Box key={`d${px}`} size={[0.1, 1.5, 0.08]} pos={[px, 3.95, 0]} rot={[0, 0, i % 2 === 0 ? 0.6 : -0.6]} color={P.woodDark} />
          ))}
        </group>
      ))}
      {[-3, 0, 3].map((wx) => (
        <group key={`u${wx}`}>
          <Box size={[1.1, 0.95, 0.05]} pos={[wx, 3.95, FACE_Z + 0.06]} color={P.woodDark} />
          <Box size={[0.9, 0.75, 0.05]} pos={[wx, 3.95, FACE_Z + 0.09]} color={P.warmLight} lit={1.6} />
        </group>
      ))}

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
      <Box size={[0.8, 2.0, 0.8]} pos={[-2.4, RIDGE + 0.2, -0.3]} color={P.clayDeep} />
      <Box size={[1.0, 0.14, 1.0]} pos={[-2.4, RIDGE + 1.25, -0.3]} color={P.stoneShade} />
      <Box size={[0.9, 0.07, 0.9]} pos={[-2.4, RIDGE + 1.35, -0.3]} color={P.snow} />
    </>
  )

  return (
    <>
      <Enterable
        id="pub"
        x={x}
        z={z}
        rotY={rotY}
        W={W}
        D={D}
        wallH={GROUND_TOP}
        wall={P.cream}
        trim={P.woodDark}
        floor={P.floorWood}
        windows={{ front: [-2.6, 2.6], left: [-1.5, 1.5] }}
        flicker
        door="swing"
        doorColor={P.clay}
        roof={upper}
        interior={<PubInterior x={x} z={z} rotY={rotY} />}
        annex={<PubAnnex />}
      >
        {/* holly wreath over the door and a hanging pub sign on an iron bracket at the right corner */}
        <Dots points={HOLLY_BERRIES} material={pencil(P.tangerine)} radius={0.06} />
        <Cyl r={0.34} h={0.05} pos={[0, 2.6, D / 2 + 0.2]} rot={[Math.PI / 2, 0, 0]} color={P.pine} seg={14} />
        <Box size={[0.07, 0.07, 1.0]} pos={[W / 2 - 0.5, 2.75, D / 2 + 0.55]} color={P.iron} />
        <Sway pivot={[W / 2 - 0.5, 2.7, D / 2 + 0.55]} rx={0.04} gustRx={0.16} speed={1.3} phase={1}>
          <Box size={[0.025, 0.3, 0.025]} pos={[W / 2 - 0.5, 2.55, D / 2 + 0.2]} color={P.iron} />
          <Box size={[0.025, 0.3, 0.025]} pos={[W / 2 - 0.5, 2.55, D / 2 + 0.9]} color={P.iron} />
          <Box size={[0.06, 0.8, 0.9]} pos={[W / 2 - 0.5, 2.1, D / 2 + 0.55]} color={P.woodDark} />
          <Box size={[0.08, 0.6, 0.7]} pos={[W / 2 - 0.5, 2.1, D / 2 + 0.55]} color={P.pine} />
          <Cyl r={0.2} h={0.1} pos={[W / 2 - 0.5, 2.1, D / 2 + 0.55]} rot={[0, 0, Math.PI / 2]} color={P.gold} lit={1.4} seg={12} />
        </Sway>

        {/* barrel tables by the door */}
        {[3.4, -3.4].map((bx) => (
          <group key={bx}>
            <Cyl r={0.34} h={0.95} pos={[bx, 0.55, TABLE_Z]} color={P.wood} seg={12} />
            <Cyl r={0.36} h={0.05} pos={[bx, 1.05, TABLE_Z]} color={P.woodDark} seg={12} />
            <Cyl r={0.12} h={0.14} pos={[bx - 0.1, 1.15, TABLE_Z]} color={P.cream} seg={8} />
          </group>
        ))}
      </Enterable>
      {[-3.4, 3.4].map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, TABLE_Z)
        return <Collide key={lx} x={cx} z={cz} r={0.4} />
      })}
    </>
  )
}
