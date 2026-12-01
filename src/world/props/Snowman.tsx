import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

const EYES: V3[] = [
  [-0.09, 1.9, 0.25],
  [0.09, 1.9, 0.25],
]
const BUTTONS: V3[] = [
  [0, 1.3, 0.39],
  [0, 1.12, 0.41],
  [0, 0.94, 0.4],
]

/** A three-ball snowman in a top hat and red scarf, facing the camera. */
export function Snowman() {
  const { x, z } = LAYOUT.snowman
  const ball = useMemo(() => new THREE.SphereGeometry(1, 16, 12), [])
  const nose = useMemo(() => new THREE.ConeGeometry(0.045, 0.24, 6), [])
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]}>
      <mesh geometry={ball} material={pencil(P.snow)} position={[0, 0.5, 0]} scale={0.55} castShadow />
      <mesh geometry={ball} material={pencil(P.snow)} position={[0, 1.2, 0]} scale={0.4} castShadow />
      <mesh geometry={ball} material={pencil(P.snow)} position={[0, 1.78, 0]} scale={0.29} castShadow />
      <Dots points={EYES} material={pencil(P.iron)} radius={0.035} />
      <Dots points={BUTTONS} material={pencil(P.iron)} radius={0.04} />
      <mesh geometry={nose} material={pencil(P.carrot)} position={[0, 1.76, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow />
      <Cyl r={0.33} h={0.09} pos={[0, 1.5, 0]} color={P.red} seg={14} />
      <Box size={[0.12, 0.34, 0.06]} pos={[0.22, 1.36, 0.28]} color={P.red} />
      <Cyl r={0.27} h={0.04} pos={[0, 2.02, 0]} color={P.iron} seg={12} />
      <Cyl r={0.17} h={0.26} pos={[0, 2.16, 0]} color={P.iron} seg={12} />
      <Box size={[0.7, 0.04, 0.04]} pos={[-0.52, 1.3, 0]} rot={[0, 0, 0.5]} color={P.woodDark} />
      <Box size={[0.7, 0.04, 0.04]} pos={[0.52, 1.3, 0]} rot={[0, 0, -0.5]} color={P.woodDark} />
      <Collide x={x} z={z} r={0.6} />
    </group>
  )
}
