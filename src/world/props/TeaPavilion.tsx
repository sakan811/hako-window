import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Chochin, Cyl } from './parts'
import { TeaPavilionAnnex } from './MoreAnnexes'
import { Enterable } from './Enterable'
import { TeaPavilionInterior } from './TeaPavilionInterior'

// Local frame: 5.0 m wide (x) x 5.0 m deep (z), sliding shoji door at +z.
// With rotY = Math.PI / 2 in LAYOUT.teaPavilion, local +z faces world +x.
const W = 5.0
const D = 5.0
const WALL_H = 2.6
const EAVE = 0.45
const ROOF_W = W + EAVE * 2
const RUN = D / 2 + EAVE
const RISE = 1.45
const RIDGE_Y = WALL_H + RISE
const PITCH = Math.atan2(RISE, RUN)
const SLOPE_LEN = Math.hypot(RUN, RISE) + 0.08
const ROOF_Y = WALL_H + RISE / 2
const ROOF_Z = RUN / 2

// 4.5-mat (yojohan) tatami grid inside the 5x5 walls, raised >= 10 mm per layer above Enterable's 0.06 base floor.
const TATAMI_MATS: ReadonlyArray<{ x: number; z: number; w: number; d: number; color: string }> = [
  { x: 0, z: 0, w: 1.32, d: 1.32, color: P.kraft },
  { x: -0.7, z: -1.4, w: 2.72, d: 1.32, color: P.teaGreen },
  { x: 1.4, z: -0.7, w: 1.32, d: 2.72, color: P.kraft },
  { x: 0.7, z: 1.4, w: 2.72, d: 1.32, color: P.teaGreen },
  { x: -1.4, z: 0.7, w: 1.32, d: 2.72, color: P.kraft },
]

const TILE_RIB_XS = [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4] as const

/** Cut-away Tokyo tea pavilion (chashitsu): tatami floor, timber & shoji walls, snowy clay-tiled roof and hanging chochin. */
export function TeaPavilion() {
  const { x, z, rotY } = LAYOUT.teaPavilion
  const gableGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-RUN, WALL_H)
    s.lineTo(RUN, WALL_H)
    s.lineTo(0, RIDGE_Y)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false })
    g.translate(0, 0, -0.06)
    return g
  }, [])
  useEffect(() => () => gableGeo.dispose(), [gableGeo])

  const nY = Math.cos(PITCH)
  const nZ = Math.sin(PITCH)

  const roof = (
    <>
      {/* warm plaster gables on the east/west local sides */}
      <mesh geometry={gableGeo} material={pencil(P.beige)} position={[W / 2 - 0.08, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
      <mesh geometry={gableGeo} material={pencil(P.beige)} position={[-W / 2 + 0.08, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />

      {/* pitched Japanese clay-tiled roof slopes, kawara ribs, and snow drifts */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Box
            size={[ROOF_W, 0.14, SLOPE_LEN]}
            pos={[0, ROOF_Y + 0.07 * nY, s * (ROOF_Z + 0.07 * nZ)]}
            rot={[s * PITCH, 0, 0]}
            color={P.clayDeep}
          />
          {TILE_RIB_XS.map((rx) => (
            <Box
              key={rx}
              size={[0.07, 0.04, SLOPE_LEN - 0.06]}
              pos={[rx, ROOF_Y + 0.16 * nY, s * (ROOF_Z + 0.16 * nZ)]}
              rot={[s * PITCH, 0, 0]}
              color={P.roof}
            />
          ))}
          <Box
            size={[ROOF_W - 0.25, 0.08, SLOPE_LEN * 0.76]}
            pos={[0, WALL_H + RISE * 0.58 + 0.2 * nY, s * (RUN * 0.42 + 0.2 * nZ)]}
            rot={[s * PITCH, 0, 0]}
            color={P.snow}
          />
          {/* eave purlin under the overhang */}
          <Box size={[ROOF_W - 0.1, 0.08, 0.08]} pos={[0, WALL_H + 0.04, s * (D / 2 + 0.24)]} color={P.woodDark} />
        </group>
      ))}

      {/* ridge beam, slate ridge cap, onigawara end tiles and snow cap */}
      <Box size={[ROOF_W + 0.18, 0.18, 0.24]} pos={[0, RIDGE_Y + 0.14, 0]} color={P.clayDeep} />
      <Box size={[ROOF_W + 0.24, 0.06, 0.28]} pos={[0, RIDGE_Y + 0.25, 0]} color={P.roof} />
      {[-1, 1].map((sx) => (
        <Box key={sx} size={[0.08, 0.26, 0.32]} pos={[sx * (ROOF_W / 2 + 0.12), RIDGE_Y + 0.2, 0]} color={P.roof} />
      ))}
      <Box size={[ROOF_W - 0.2, 0.07, 0.18]} pos={[0, RIDGE_Y + 0.3, 0]} color={P.snow} />

      {/* tea-house plaque above the entrance and hanging chochin lantern by the +x door */}
      <group position={[0, 2.48, D / 2 + 0.2]}>
        <Box size={[0.92, 0.3, 0.06]} pos={[0, 0, 0]} color={P.clayDeep} />
        <Box size={[0.76, 0.2, 0.07]} pos={[0, 0, 0.005]} color={P.beige} kind="paper" />
        <Box size={[0.04, 0.12, 0.08]} pos={[-0.14, 0, 0.006]} color={P.iron} />
        <Box size={[0.14, 0.035, 0.08]} pos={[0.08, 0.02, 0.006]} color={P.iron} />
      </group>
      <Box size={[0.05, 0.05, 0.36]} pos={[-1.25, 2.46, D / 2 + 0.22]} color={P.woodDark} />
      <Cyl r={0.012} h={0.18} pos={[-1.25, 2.35, D / 2 + 0.34]} color={P.iron} seg={6} />
      <Chochin pos={[-1.25, 2.08, D / 2 + 0.34]} />
    </>
  )

  return (
    <Enterable
      id="teaPavilion"
      x={x}
      z={z}
      rotY={rotY}
      W={W}
      D={D}
      wallH={WALL_H}
      doorW={2.0}
      wall={P.wood}
      trim={P.clayDeep}
      plinth={P.stoneShade}
      floor={P.woodDark}
      pane={P.warmLight}
      windows={{ left: [-1.1, 1.1], right: [0.55], back: [-0.95] }}
      door="slide"
      doorColor={P.beige}
      roof={roof}
      interior={<TeaPavilionInterior x={x} z={z} rotY={rotY} />}
      annex={<TeaPavilionAnnex />}
    >
      {/* tatami mat grid with clay-deep brocade edging, >= 10 mm per layer above the 0.06 base floor */}
      <Box size={[4.34, 0.011, 4.34]} pos={[0, 0.0655, 0]} color={P.clayDeep} receive />
      {TATAMI_MATS.map((m, i) => (
        <Box key={i} size={[m.w, 0.012, m.d]} pos={[m.x, 0.077, m.z]} color={m.color} receive />
      ))}
    </Enterable>
  )
}
