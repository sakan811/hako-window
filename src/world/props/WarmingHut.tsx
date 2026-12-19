import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Dots } from './parts'
import type { V3 } from './parts'
import { WarmingHutAnnex } from './MoreAnnexes'
import { Enterable } from './Enterable'
import { WarmingHutInterior } from './WarmingHutInterior'

// Local frame: 4.8 m wide (x), 4.0 m deep (z), front (door) faces +z.
const W = 4.8
const D = 4.0
const WALL_H = 2.6
const RISE = 1.25
const RUN = D / 2 + 0.35
const PITCH = Math.atan2(RISE, RUN)
const SLOPE_LEN = Math.hypot(RUN, RISE) + 0.12
const ROOF_Y = WALL_H + RISE / 2
const ROOF_Z = RUN / 2

const STEAM: V3[] = [
  [0, 0, 0],
  [0.06, 0.32, 0.02],
  [-0.05, 0.64, -0.02],
]
const WREATH_BERRIES: V3[] = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2
  return [Math.cos(a) * 0.22, 2.48 + Math.sin(a) * 0.22, D / 2 + 0.2] as V3
})

/** Cozy timber warming lodge by the ice rink: walk inside to thaw by the potbelly stove or sit on the bench. */
export function WarmingHut() {
  const { x, z, rotY } = LAYOUT.warmingHut
  const wreathGeo = useMemo(() => new THREE.TorusGeometry(0.22, 0.055, 6, 16), [])
  const gableGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-RUN, WALL_H)
    shape.lineTo(RUN, WALL_H)
    shape.lineTo(0, WALL_H + RISE)
    shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false })
    g.translate(0, 0, -0.06)
    return g
  }, [])
  useEffect(() => () => {
    wreathGeo.dispose()
    gableGeo.dispose()
  }, [wreathGeo, gableGeo])

  const roof = (
    <>
      {/* gable ends */}
      <mesh geometry={gableGeo} material={pencil(P.wood)} position={[W / 2 - 0.08, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
      <mesh geometry={gableGeo} material={pencil(P.wood)} position={[-W / 2 + 0.08, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />

      {/* pitched clay roof, ridge along x, slopes facing +z and -z */}
      <Box size={[W + 0.6, 0.14, SLOPE_LEN]} pos={[0, ROOF_Y + 0.06 * Math.cos(PITCH), ROOF_Z + 0.06 * Math.sin(PITCH)]} rot={[PITCH, 0, 0]} color={P.clayDeep} />
      <Box size={[W + 0.6, 0.14, SLOPE_LEN]} pos={[0, ROOF_Y + 0.06 * Math.cos(PITCH), -ROOF_Z - 0.06 * Math.sin(PITCH)]} rot={[-PITCH, 0, 0]} color={P.clayDeep} />
      <Box size={[W + 0.7, 0.16, 0.24]} pos={[0, WALL_H + RISE + 0.06, 0]} color={P.woodDark} />

      {/* snow on both slopes */}
      <Box size={[W + 0.45, 0.08, SLOPE_LEN * 0.78]} pos={[0, ROOF_Y + 0.13 * Math.cos(PITCH) + 0.06, ROOF_Z * 0.78 + 0.12 * Math.sin(PITCH)]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.45, 0.08, SLOPE_LEN * 0.78]} pos={[0, ROOF_Y + 0.13 * Math.cos(PITCH) + 0.06, -ROOF_Z * 0.78 - 0.12 * Math.sin(PITCH)]} rot={[-PITCH, 0, 0]} color={P.snow} />

      {/* stone chimney above the stove, with steam puffs */}
      <Box size={[0.5, 1.35, 0.5]} pos={[0.9, WALL_H + RISE + 0.15, -1.2]} color={P.stoneShade} />
      <Box size={[0.62, 0.1, 0.62]} pos={[0.9, WALL_H + RISE + 0.85, -1.2]} color={P.stone} />
      <group position={[0.9, WALL_H + RISE + 0.96, -1.2]}>
        <Dots points={STEAM} material={pencil(P.snow)} radius={0.11} />
      </group>

      {/* wreath over the door (lives in roof so it lifts away with the cut-away) */}
      <mesh geometry={wreathGeo} material={pencil(P.pineLight, { kind: 'foliage' })} position={[0, 2.48, D / 2 + 0.18]} castShadow />
      <Dots points={WREATH_BERRIES} material={pencil(P.tangerine)} radius={0.045} />
    </>
  )

  return (
    <Enterable
      id="warmingHut"
      x={x}
      z={z}
      rotY={rotY}
      W={W}
      D={D}
      wallH={WALL_H}
      doorW={2.0}
      wall={P.wood}
      trim={P.woodDark}
      plinth={P.stoneShade}
      floor={P.floorWood}
      windows={{ front: [-1.75, 1.75], right: [0], left: [0] }}
      door="swing"
      doorColor={P.woodDark}
      roof={roof}
      interior={<WarmingHutInterior x={x} z={z} rotY={rotY} />}
      annex={<WarmingHutAnnex />}
    />
  )
}
