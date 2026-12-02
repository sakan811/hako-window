import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

// Same face and button layout as Snowman.tsx, in that figure's unscaled frame.
const EYES: V3[] = [
  [-0.09, 1.9, 0.25],
  [0.09, 1.9, 0.25],
]
const BUTTONS: V3[] = [
  [0, 1.3, 0.39],
  [0, 1.12, 0.41],
  [0, 0.94, 0.4],
]
const POMPOM: V3[] = [[0, 2.12, 0]]
const DOG_EYES: V3[] = [
  [0.38, 0.35, -0.07],
  [0.38, 0.35, 0.07],
]
const DOG_NOSE: V3[] = [[0.46, 0.29, 0]]

type Hat = 'top' | 'bobble' | 'none'

interface FigureProps {
  /** world position of the figure's base */
  x: number
  z: number
  /** uniform scale of the Snowman.tsx frame (its height is about 2.3 units) */
  s: number
  scarf: string
  hat: Hat
  /** collider radius, registered in world coordinates */
  r: number
}

/** One snowman, built in the same frame as Snowman.tsx, scaled to size, facing +x+z. */
function Figure({ x, z, s, scarf, hat, r }: FigureProps) {
  const ball = useMemo(() => new THREE.SphereGeometry(1, 16, 12), [])
  const nose = useMemo(() => new THREE.ConeGeometry(0.045, 0.24, 6), [])
  return (
    <>
      <group position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]} scale={s}>
        <mesh geometry={ball} material={pencil(P.snow)} position={[0, 0.5, 0]} scale={0.55} castShadow />
        <mesh geometry={ball} material={pencil(P.snow)} position={[0, 1.2, 0]} scale={0.4} castShadow />
        <mesh geometry={ball} material={pencil(P.snow)} position={[0, 1.78, 0]} scale={0.29} castShadow />
        <Dots points={EYES} material={pencil(P.iron)} radius={0.035} />
        <Dots points={BUTTONS} material={pencil(P.iron)} radius={0.04} />
        <mesh geometry={nose} material={pencil(P.carrot)} position={[0, 1.76, 0.36]} rotation={[Math.PI / 2, 0, 0]} castShadow />
        <Cyl r={0.33} h={0.09} pos={[0, 1.5, 0]} color={scarf} seg={14} />
        <Box size={[0.12, 0.34, 0.06]} pos={[0.22, 1.36, 0.28]} color={scarf} />
        {hat === 'top' && (
          <>
            <Cyl r={0.27} h={0.04} pos={[0, 2.02, 0]} color={P.iron} seg={12} />
            <Cyl r={0.17} h={0.26} pos={[0, 2.16, 0]} color={P.iron} seg={12} />
          </>
        )}
        {hat === 'bobble' && (
          <>
            <Cyl r={0.3} h={0.16} pos={[0, 1.9, 0]} color={P.red} seg={14} />
            <Dots points={POMPOM} material={pencil(P.cream)} radius={0.09} />
          </>
        )}
        <Box size={[0.7, 0.04, 0.04]} pos={[-0.52, 1.3, 0]} rot={[0, 0, 0.5]} color={P.woodDark} />
        <Box size={[0.7, 0.04, 0.04]} pos={[0.52, 1.3, 0]} rot={[0, 0, -0.5]} color={P.woodDark} />
      </group>
      <Collide x={x} z={z} r={r} />
    </>
  )
}

/** A tiny snow dog with a flattened body, facing +x+z beside the snowmen. Renders no collider. */
function SnowDog({ x, z }: { x: number; z: number }) {
  const body = useMemo(() => new THREE.SphereGeometry(1, 14, 10), [])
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
      <Figure x={x - 1.0} z={z} s={0.87} scarf={P.red} hat="top" r={0.5} />
      <Figure x={x} z={z} s={0.72} scarf={P.indigo} hat="none" r={0.5} />
      <Figure x={x + 0.95} z={z} s={0.42} scarf={P.gold} hat="bobble" r={0.35} />
      <SnowDog x={x - 0.3} z={z + 1.0} />
    </>
  )
}
