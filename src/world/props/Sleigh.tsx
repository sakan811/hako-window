import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl } from './parts'

// Runner profile in the XY plane: sweeps under the body and curls up at both ends.
const RUNNER_PTS: [number, number][] = [
  [-1.45, 0.95],
  [-1.62, 0.7],
  [-1.5, 0.35],
  [-1.1, 0.2],
  [0, 0.18],
  [1.1, 0.2],
  [1.5, 0.3],
  [1.72, 0.62],
  [1.6, 0.92],
  [1.42, 0.8],
  [1.45, 0.6],
]
const PROW_PTS = [
  new THREE.Vector3(1.0, 0.75, 0),
  new THREE.Vector3(1.2, 1.05, 0),
  new THREE.Vector3(1.42, 1.42, 0),
  new THREE.Vector3(1.36, 1.78, 0),
  new THREE.Vector3(1.12, 1.74, 0),
  new THREE.Vector3(1.2, 1.5, 0),
]

export function Sleigh() {
  const { x, z } = LAYOUT.sleigh
  const runnerGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(RUNNER_PTS.map(([px, py]) => new THREE.Vector3(px, py, 0)))
    return new THREE.TubeGeometry(curve, 96, 0.055, 8, false)
  }, [])
  const prowGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(PROW_PTS)
    return new THREE.TubeGeometry(curve, 48, 0.07, 8, false)
  }, [])
  const sackGeo = useMemo(() => new THREE.SphereGeometry(0.42, 16, 12), [])

  return (
    <group position={[x, 0, z]}>
      {/* curled gold runners with struts */}
      {[-0.7, 0.7].map((rz) => (
        <group key={rz}>
          <mesh geometry={runnerGeo} material={pencil(P.gold)} position={[0, 0, rz]} castShadow />
          {[-0.9, 0.9].map((sx) => (
            <Box key={sx} size={[0.07, 0.42, 0.07]} pos={[sx, 0.4, rz]} color={P.woodDark} />
          ))}
        </group>
      ))}
      <mesh geometry={prowGeo} material={pencil(P.gold)} castShadow />

      {/* body */}
      <Box size={[2.0, 0.12, 1.2]} pos={[0, 0.65, 0]} color={P.clay} receive />
      {[-0.6, 0.6].map((sz) => (
        <group key={sz}>
          <Box size={[2.0, 0.55, 0.1]} pos={[0, 0.97, sz]} color={P.clay} />
          <Box size={[2.04, 0.06, 0.14]} pos={[0, 1.26, sz]} color={P.gold} />
        </group>
      ))}
      <Box size={[0.1, 0.55, 1.2]} pos={[1.0, 0.97, 0]} color={P.clay} />
      <Box size={[0.1, 0.7, 1.2]} pos={[-1.0, 1.03, 0]} color={P.clay} />
      <Box size={[0.12, 0.06, 1.22]} pos={[-1.0, 1.4, 0]} color={P.gold} />

      {/* deep clay velvet seat and back */}
      <Box size={[1.1, 0.2, 1.05]} pos={[-0.25, 0.92, 0]} color={P.clayDeep} />
      <Box size={[0.16, 0.75, 1.1]} pos={[-0.8, 1.2, 0]} color={P.clayDeep} />
      <Box size={[0.18, 0.05, 1.12]} pos={[-0.8, 1.6, 0]} color={P.gold} />

      {/* presents */}
      <Present pos={[0.6, 0.96, -0.3]} s={0.5} color={P.sageMist} />
      <Present pos={[0.62, 0.89, 0.3]} s={0.36} color={P.gold} />
      <Present pos={[0.62, 1.38, -0.3]} s={0.34} color={P.beige} />

      {/* big tangerine sack */}
      <mesh position={[-0.35, 1.38, 0.3]} scale={[1, 0.85, 0.85]} geometry={sackGeo} material={pencil(P.tangerine)} castShadow />
      <Cyl r={0.11} h={0.2} pos={[-0.35, 1.83, 0.3]} color={P.tangerine} seg={8} />
      <Box size={[0.26, 0.05, 0.14]} pos={[-0.35, 1.74, 0.3]} color={P.gold} />

      {/* leaning chalkboard sign */}
      <group position={[0.2, 0, 0.85]} rotation={[-0.12, 0, 0]}>
        <Box size={[0.76, 0.96, 0.04]} pos={[0, 0.48, -0.01]} color={P.beige} />
        <Box size={[0.68, 0.88, 0.05]} pos={[0, 0.48, 0.01]} color={P.iron} />
        <Box size={[0.5, 0.03, 0.02]} pos={[0, 0.75, 0.05]} color={P.beige} />
        <Box size={[0.4, 0.03, 0.02]} pos={[-0.05, 0.6, 0.05]} color={P.beige} />
        <Box size={[0.46, 0.03, 0.02]} pos={[0, 0.45, 0.05]} color={P.beige} />
      </group>

      <Collide x={x - 0.5} z={z} r={0.68} />
      <Collide x={x + 0.5} z={z} r={0.68} />
    </group>
  )
}

/** A wrapped present: a cube with gold ribbon crossing over the top. */
function Present({ pos, s, color }: { pos: [number, number, number]; s: number; color: string }) {
  const [px, py, pz] = pos
  const topY = py + s / 2 + 0.01
  return (
    <>
      <Box size={[s, s, s]} pos={pos} color={color} />
      <Box size={[s * 1.02, 0.03, 0.08]} pos={[px, topY, pz]} color={P.gold} />
      <Box size={[0.08, 0.03, s * 1.02]} pos={[px, topY, pz]} color={P.gold} />
    </>
  )
}
