import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil, pencilGradient } from '../core/materials'
import { Box, Collide, Cyl, Dots, useDisposable } from './parts'
import type { V3 } from './parts'

const TOP = 0.78
const DOME_GEO = new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)
const TREE_GEO = new THREE.ConeGeometry(0.06, 0.14, 6)
const BAUBLES: V3[] = [
  [-0.5, TOP + 0.04, 0.12],
  [-0.4, TOP + 0.04, 0.2],
  [0.5, TOP + 0.04, 0.15],
  [0.42, TOP + 0.04, 0.02],
]
const GLOBES = [-0.28, 0.28] as const

/** Snow-globe and ornament maker's bench in the glass market hall: two glass domes on a work table and a seated maker (north side, facing +z). */
export function SnowGlobeMaker() {
  const { x, z } = LAYOUT.snowGlobeMaker
  const glassMat = useDisposable(
    () =>
      new THREE.MeshToonMaterial({
        color: P.coolLight,
        gradientMap: pencilGradient(),
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const pineMat = useMemo(() => pencil(P.pine, { kind: 'foliage' }), [])
  const baubleMat = useMemo(() => glow(P.tangerine, 2.0), [])
  return (
    <group position={[x, 0, z]}>
      {/* work table */}
      <Box size={[1.3, 0.06, 0.6]} pos={[0, TOP - 0.03, 0]} color={P.kraft} receive />
      {[-0.58, 0.58].flatMap((lx) =>
        [-0.24, 0.24].map((lz) => <Box key={`${lx},${lz}`} size={[0.06, 0.72 - 0.06, 0.06]} pos={[lx, 0.36, lz]} color={P.woodDark} />),
      )}
      {/* two glass domes on clay bases, each holding a snowy fir and a lamp glow */}
      {GLOBES.map((gx) => (
        <group key={gx} position={[gx, TOP, 0.05]}>
          <Cyl r={0.2} h={0.06} pos={[0, 0.03, 0]} color={P.clay} seg={14} />
          <mesh geometry={TREE_GEO} material={pineMat} position={[0, 0.13, 0]} castShadow />
          <Cyl r={0.05} h={0.02} pos={[0, 0.07, 0.07]} color={P.warmLight} lit={2.2} seg={8} />
          <mesh geometry={DOME_GEO} material={glassMat} position={[0, 0.06, 0]} renderOrder={2} />
        </group>
      ))}
      <Dots points={BAUBLES} material={baubleMat} radius={0.04} />
      {/* seated maker */}
      <group position={[0, 0, -0.62]}>
        <Cyl r={0.2} h={0.4} pos={[0, 0.2, 0]} color={P.wood} seg={10} />
        <Box size={[0.36, 0.4, 0.22]} pos={[0, 0.62, 0]} color={P.sageMist} kind="paper" />
        <Box size={[0.1, 0.1, 0.32]} pos={[-0.22, 0.72, 0.18]} color={P.sageMist} kind="paper" />
        <Box size={[0.1, 0.1, 0.32]} pos={[0.22, 0.72, 0.18]} color={P.sageMist} kind="paper" />
        <mesh position={[0, 0.98, 0]} material={pencil(P.cream)} castShadow>
          <sphereGeometry args={[0.14, 12, 10]} />
        </mesh>
        <Cyl r={0.15} h={0.07} pos={[0, 1.1, 0]} color={P.tangerine} seg={10} kind="paper" />
      </group>
      <Collide x={x - 0.35} z={z} r={0.42} />
      <Collide x={x + 0.35} z={z} r={0.42} />
      <Collide x={x} z={z - 0.62} r={0.3} />
    </group>
  )
}
