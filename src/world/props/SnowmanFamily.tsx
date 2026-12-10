import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Cyl, Dots, useDisposable } from './parts'
import type { V3 } from './parts'
import { SnowmanFigure } from './Snowman'

const DOG_EYES: V3[] = [
  [0.38, 0.35, -0.07],
  [0.38, 0.35, 0.07],
]
const DOG_NOSE: V3[] = [[0.46, 0.29, 0]]

/** A tiny snow dog with a flattened body, facing +x+z beside the snowmen. Renders no collider. */
function SnowDog({ x, z }: { x: number; z: number }) {
  const body = useDisposable(() => new THREE.SphereGeometry(1, 14, 10), [])
  return (
    <group position={[x, 0, z]} rotation={[0, -Math.PI / 4, 0]}>
      <mesh geometry={body} material={pencil(P.wood)} position={[0, 0.18, 0]} scale={[0.32, 0.18, 0.18]} castShadow />
      <mesh geometry={body} material={pencil(P.wood)} position={[0.32, 0.3, 0]} scale={0.14} castShadow />
      <Dots points={DOG_EYES} material={pencil(P.iron)} radius={0.02} />
      <Dots points={DOG_NOSE} material={pencil(P.iron)} radius={0.03} />
      <Box size={[0.05, 0.1, 0.03]} pos={[0.3, 0.42, -0.06]} rot={[0, 0, 0.3]} color={P.woodDark} />
      <Box size={[0.05, 0.1, 0.03]} pos={[0.3, 0.42, 0.06]} rot={[0, 0, 0.3]} color={P.woodDark} />
      <Box size={[0.12, 0.04, 0.04]} pos={[-0.34, 0.28, 0]} rot={[0, 0, 0.6]} color={P.woodDark} />
      <Cyl r={0.03} h={0.1} pos={[0.18, 0.05, -0.08]} color={P.woodDark} seg={6} />
      <Cyl r={0.03} h={0.1} pos={[0.18, 0.05, 0.08]} color={P.woodDark} seg={6} />
      <Cyl r={0.03} h={0.1} pos={[-0.18, 0.05, -0.08]} color={P.woodDark} seg={6} />
      <Cyl r={0.03} h={0.1} pos={[-0.18, 0.05, 0.08]} color={P.woodDark} seg={6} />
    </group>
  )
}

/**
 * A family of three snowmen in a row (big, medium, small) along world x, about 1 m apart,
 * facing +x+z, with a tiny snow dog in front of them.
 */
export function SnowmanFamily() {
  const { x, z } = LAYOUT.snowmanFamily
  return (
    <>
      <SnowmanFigure x={x - 1.0} z={z} s={0.87} scarf={P.tangerine} hat="top" r={0.5} />
      <SnowmanFigure x={x} z={z} s={0.72} scarf={P.indigo} hat="none" r={0.5} />
      <SnowmanFigure x={x + 0.95} z={z} s={0.42} scarf={P.gold} hat="bobble" r={0.35} />
      <SnowDog x={x - 0.3} z={z + 1.0} />
    </>
  )
}
