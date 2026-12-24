import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { Box, Collide, Cyl, localToWorld } from './parts'

// The Kaiserburg (imperial castle) of Nuremberg as a backdrop set piece on the north-east edge: a sandstone rock, a curtain
// wall with battlements, a tall keep with a steep roof, the round Sinwell tower and a pentagonal tower. Local frame: centre of
// the footprint on the ground, front (the long wall) on +z. It is a closed block: a row of colliders covers its foot.
const W = LAYOUT.nuremberg.kaiserburg.width
const D = LAYOUT.nuremberg.kaiserburg.depth
const ROCK_H = 2.0
const WALL_H = 4.2
const KEEP_H = 8.0
const ROUND_H = 12.0
const PENT_H = 9.0

const ROUND = new THREE.CylinderGeometry(1.75, 1.95, ROUND_H, 12)
const ROUND_ROOF = new THREE.ConeGeometry(2.3, 3.4, 12)
const PENT = new THREE.CylinderGeometry(1.3, 1.45, PENT_H, 5)
const PENT_ROOF = new THREE.ConeGeometry(1.8, 3.0, 5)
// the keep's roof: half span and rise of its gable
const KEEP_HALF = 1.9
const KEEP_RISE = 2.6
const KEEP_SLOPE = Math.atan2(KEEP_RISE, KEEP_HALF)
const KEEP_SLOPE_LEN = Math.hypot(KEEP_HALF, KEEP_RISE)
const KEEP_GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(-KEEP_HALF, 0)
  s.lineTo(KEEP_HALF, 0)
  s.lineTo(0, KEEP_RISE)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false })
})()

/** The castle on the rock. Roofs in muted brick, sandstone walls, a few lit slit windows. */
export function Kaiserburg() {
  const { x, z, rotY } = LAYOUT.nuremberg.kaiserburg
  const parts = useMemo(() => {
    const mer: THREE.Matrix4[] = []
    for (let i = 0; i < 10; i++) mer.push(xf(-W / 2 + 0.6 + i * ((W - 1.2) / 9), ROCK_H + WALL_H + 0.3, D / 2 - 1.3, { sx: 0.5, sy: 0.6, sz: 1.5 }))
    const slits: THREE.Matrix4[] = []
    for (const lx of [-2.4, -0.4, 1.0]) slits.push(xf(lx, ROCK_H + 2.4, D / 2 - 0.55, { sx: 0.18, sy: 0.8, sz: 0.06 }))
    for (const ly of [ROCK_H + 5, ROCK_H + 8.2]) slits.push(xf(3.2, ly, 0.2 + 1.9, { sx: 0.2, sy: 0.9, sz: 0.06 }))
    for (const ly of [ROCK_H + 4.2, ROCK_H + 6.5]) slits.push(xf(-3.9, ly, 1.2 + 1.38, { sx: 0.2, sy: 0.9, sz: 0.06 }))
    for (const lx of [-1.6, -0.2]) slits.push(xf(lx, ROCK_H + 6, -0.8 + 1.53, { sx: 0.4, sy: 0.7, sz: 0.06 }))
    return {
      merlons: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.stone), mer, undefined, true),
      slits: instanced(new THREE.BoxGeometry(1, 1, 1), glow(P.warmLight, 1.7), slits),
    }
  }, [])
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    // three rows across the whole footprint, so no pocket is left inside
    for (const lz of [D / 2 - 0.6, -0.3, -D / 2 + 0.5]) for (let i = 0; i < 6; i++) pts.push([-W / 2 + 0.9 + (i * (W - 1.8)) / 5, lz])
    return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  }, [x, z, rotY])

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* the sandstone rock, in two tiers with snow on the ledges */}
      <Box size={[W, ROCK_H, D]} pos={[0, ROCK_H / 2, 0]} color={P.stoneShade} receive />
      <Box size={[W - 1.6, 0.5, D - 1.2]} pos={[0, ROCK_H + 0.02, -0.3]} color={P.stone} />
      <Box size={[3.0, 0.14, 1.2]} pos={[-3.6, ROCK_H + 0.3, D / 2 - 0.2]} color={P.snow} />
      <Box size={[2.4, 0.14, 1.0]} pos={[3.8, ROCK_H + 0.3, D / 2 - 0.1]} color={P.snow} />

      {/* curtain wall along the front with battlements */}
      <Box size={[W - 0.8, WALL_H, 1.3]} pos={[0, ROCK_H + WALL_H / 2, D / 2 - 1.3]} color={P.stone} />
      <Box size={[W - 0.6, 0.18, 1.5]} pos={[0, ROCK_H + WALL_H + 0.05, D / 2 - 1.3]} color={P.stoneShade} />
      <primitive object={parts.merlons} />

      {/* the keep: a tall block with a steep roof, behind and to the left */}
      <Box size={[4.4, KEEP_H, 3.0]} pos={[-1.9, ROCK_H + KEEP_H / 2, -0.8]} color={P.stone} />
      <Box size={[4.6, 0.2, 3.2]} pos={[-1.9, ROCK_H + KEEP_H + 0.05, -0.8]} color={P.stoneShade} />
      {[1, -1].map((s) => (
        // one roof slope: origin on the middle of the gable edge, local y along its normal, so the snow lies on the tiles
        <group key={s} position={[-1.9 + (s * KEEP_HALF) / 2, ROCK_H + KEEP_H + 0.15 + KEEP_RISE / 2, -0.8]} rotation={[0, 0, -s * KEEP_SLOPE]}>
          <Box size={[KEEP_SLOPE_LEN + 0.2, 0.18, 3.5]} pos={[s * 0.1, 0.09, 0]} color={P.brick} />
          <Box size={[KEEP_SLOPE_LEN * 0.5, 0.08, 3.4]} pos={[-s * 0.6, 0.215, 0]} color={P.snow} />
        </group>
      ))}
      <Box size={[0.3, 0.2, 3.6]} pos={[-1.9, ROCK_H + KEEP_H + 0.15 + KEEP_RISE + 0.12, -0.8]} color={P.clayDeep} />
      <mesh geometry={KEEP_GABLE} material={pencil(P.stone)} position={[-1.9, ROCK_H + KEEP_H + 0.15, 0.62]} castShadow />
      <mesh geometry={KEEP_GABLE} material={pencil(P.stone)} position={[-1.9, ROCK_H + KEEP_H + 0.15, -2.4]} castShadow />

      {/* round tower (right) with a conical roof and a gold ball */}
      <group position={[3.2, 0, 0.2]}>
        <mesh geometry={ROUND} material={pencil(P.stone)} position={[0, ROCK_H + ROUND_H / 2, 0]} castShadow />
        <Cyl r={2.05} h={0.3} pos={[0, ROCK_H + ROUND_H - 0.4, 0]} color={P.stoneShade} seg={12} />
        <mesh geometry={ROUND_ROOF} material={pencil(P.brick)} position={[0, ROCK_H + ROUND_H + 1.7, 0]} castShadow />
        <Cyl r={0.07} h={0.7} pos={[0, ROCK_H + ROUND_H + 3.75, 0]} color={P.gold} seg={6} />
      </group>

      {/* pentagonal tower (left front) */}
      <group position={[-3.9, 0, 1.2]}>
        <mesh geometry={PENT} material={pencil(P.stone)} position={[0, ROCK_H + PENT_H / 2, 0]} castShadow />
        <mesh geometry={PENT_ROOF} material={pencil(P.brick)} position={[0, ROCK_H + PENT_H + 1.5, 0]} castShadow />
        <Cyl r={0.06} h={0.6} pos={[0, ROCK_H + PENT_H + 3.3, 0]} color={P.gold} seg={6} />
      </group>
      <primitive object={parts.slits} />

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.2} />
      ))}
    </group>
  )
}
