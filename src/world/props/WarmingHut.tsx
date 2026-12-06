import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: the hut is 2.4 m wide (x), 2 m deep (z), front (door) faces +z.
const WALL_H = 1.6
const RISE = 0.6
const RUN = 1.0
const PITCH = Math.atan2(RISE, RUN)
const SLOPE_LEN = Math.hypot(RUN, RISE) + 0.1
const ROOF_Y = WALL_H + RISE / 2 // mid-slope height
const ROOF_Z = RUN / 2 // mid-slope offset from the centre line

const STEAM: V3[] = [
  [0, 0, 0],
  [0.05, 0.28, 0.02],
  [-0.04, 0.55, -0.02],
]
const WREATH_BERRIES: V3[] = [[-0.5, 1.09, 1.08]]

/** A tiny timber warming hut by the ice rink, with a lit window and a bench and skate rack out front. */
export function WarmingHut() {
  const { x, z, rotY } = LAYOUT.warmingHut
  const cabinA = localToWorld(x, z, rotY, -0.6, 0)
  const cabinB = localToWorld(x, z, rotY, 0.6, 0)
  const bench = localToWorld(x, z, rotY, -0.3, 1.5)
  const rack = localToWorld(x, z, rotY, 0.85, 1.5)
  const wreathGeo = useMemo(() => new THREE.TorusGeometry(0.15, 0.04, 6, 14), [])
  const gableGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-RUN, WALL_H)
    shape.lineTo(RUN, WALL_H)
    shape.lineTo(0, WALL_H + RISE)
    shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false })
    g.translate(0, 0, -0.04)
    return g
  }, [])
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* cabin body */}
      <Box size={[2.4, WALL_H, 2]} pos={[0, WALL_H / 2, 0]} color={P.wood} receive />
      {/* timber bands */}
      <Box size={[2.44, 0.07, 2.04]} pos={[0, 0.35, 0]} color={P.woodDark} />
      <Box size={[2.44, 0.07, 2.04]} pos={[0, 1.2, 0]} color={P.woodDark} />

      {/* gable ends (triangles in the z-y plane, at each short side) */}
      <mesh geometry={gableGeo} material={pencil(P.wood)} position={[1.2, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
      <mesh geometry={gableGeo} material={pencil(P.wood)} position={[-1.2, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />

      {/* pitched roof, ridge along x, slopes facing +z and -z */}
      <Box size={[2.6, 0.1, SLOPE_LEN]} pos={[0, ROOF_Y + 0.05 * Math.cos(PITCH), ROOF_Z + 0.05 * Math.sin(PITCH)]} rot={[PITCH, 0, 0]} color={P.redDeep} />
      <Box size={[2.6, 0.1, SLOPE_LEN]} pos={[0, ROOF_Y + 0.05 * Math.cos(PITCH), -ROOF_Z - 0.05 * Math.sin(PITCH)]} rot={[-PITCH, 0, 0]} color={P.redDeep} />
      {/* snow on the roof */}
      <Box size={[2.5, 0.05, 1.1]} pos={[0, ROOF_Y + 0.1 * Math.cos(PITCH), ROOF_Z + 0.1 * Math.sin(PITCH)]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[2.5, 0.05, 1.1]} pos={[0, ROOF_Y + 0.1 * Math.cos(PITCH), -ROOF_Z - 0.1 * Math.sin(PITCH)]} rot={[-PITCH, 0, 0]} color={P.snow} />

      {/* chimney with a steam puff */}
      <Box size={[0.3, 0.8, 0.3]} pos={[0.8, 2.0, -0.5]} color={P.stoneShade} />
      <Box size={[0.36, 0.06, 0.36]} pos={[0.8, 2.4, -0.5]} color={P.stone} />
      <group position={[0.8, 2.48, -0.5]}>
        <Dots points={STEAM} material={pencil(P.snow)} radius={0.1} />
      </group>

      {/* front: door and lit window on the +z wall */}
      <Box size={[0.5, 1.0, 0.05]} pos={[-0.5, 0.5, 1.02]} color={P.woodDark} />
      <Box size={[0.6, 0.6, 0.03]} pos={[0.5, 1.0, 1.015]} color={P.woodDark} />
      <Box size={[0.5, 0.5, 0.04]} pos={[0.5, 1.0, 1.035]} color={P.warmLight} lit={2.2} />
      {/* tiny wreath on the door */}
      <mesh geometry={wreathGeo} material={pencil(P.pineLight, { kind: 'foliage' })} position={[-0.5, 1.25, 1.06]} castShadow />
      <Dots points={WREATH_BERRIES} material={pencil(P.red)} radius={0.04} />

      {/* bench on the +z side */}
      <Box size={[1.2, 0.06, 0.35]} pos={[-0.3, 0.45, 1.5]} color={P.wood} />
      <Box size={[0.06, 0.45, 0.3]} pos={[-0.85, 0.225, 1.5]} color={P.woodDark} />
      <Box size={[0.06, 0.45, 0.3]} pos={[0.25, 0.225, 1.5]} color={P.woodDark} />

      {/* skate rack on the +z side, with boots stacked on the shelves */}
      <Box size={[0.7, 0.7, 0.04]} pos={[0.85, 0.35, 1.4]} color={P.woodDark} />
      <Box size={[0.66, 0.03, 0.26]} pos={[0.85, 0.2, 1.53]} color={P.wood} />
      <Box size={[0.66, 0.03, 0.26]} pos={[0.85, 0.5, 1.53]} color={P.wood} />
      <Box size={[0.2, 0.1, 0.12]} pos={[0.75, 0.255, 1.53]} color={P.cream} />
      <Box size={[0.2, 0.1, 0.12]} pos={[0.97, 0.255, 1.53]} color={P.cream} />
      <Box size={[0.2, 0.1, 0.12]} pos={[0.75, 0.555, 1.53]} color={P.cream} />
      <Box size={[0.2, 0.1, 0.12]} pos={[0.97, 0.555, 1.53]} color={P.cream} />
      <Box size={[0.22, 0.02, 0.14]} pos={[0.85, 0.555, 1.6]} color={P.iron} />

      {/* colliders on the cabin body, bench and skate rack */}
      <Collide x={cabinA[0]} z={cabinA[1]} r={0.8} />
      <Collide x={cabinB[0]} z={cabinB[1]} r={0.8} />
      <Collide x={bench[0]} z={bench[1]} r={0.45} />
      <Collide x={rack[0]} z={rack[1]} r={0.4} />
    </group>
  )
}
