import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { Box, Collide, Cyl } from './parts'

// The Schoener Brunnen ("beautiful fountain") of the Hauptmarkt: a slim gilded Gothic spire of stacked octagonal tabernacles,
// ~9.6 m, in an octagonal basin behind an iron fence with a golden wish ring. Local frame: the foot at the origin.
const BASIN_R = 1.9
const FENCE_R = 2.15
const cone = (r: number, h: number, seg = 8) => new THREE.ConeGeometry(r, h, seg)

// tabernacle stages: [yBottom, height, radius] of the octagonal shaft, then the cone roof on top of it
const STAGES: ReadonlyArray<readonly [number, number, number]> = [
  [1.3, 1.9, 0.62],
  [4.0, 1.5, 0.46],
  [6.2, 1.1, 0.32],
]

/** The fountain: basin, ice, fence, wish ring, three gilded tabernacle stages, pinnacles and the spire. Single collider circle. */
export function SchoenerBrunnen() {
  const { x, z } = LAYOUT.nuremberg.fountain
  const geos = useMemo(
    () => ({
      roofs: STAGES.map(([y, h, r]) => ({ y: y + h, geo: cone(r + 0.28, 0.9 - (r < 0.4 ? 0.2 : 0)) })),
      spire: cone(0.3, 2.2),
      ball: new THREE.SphereGeometry(0.13, 8, 6),
      ring: new THREE.TorusGeometry(0.24, 0.05, 6, 16),
      railRing: new THREE.TorusGeometry(FENCE_R, 0.03, 4, 32),
    }),
    [],
  )
  const parts = useMemo(() => {
    const postMs: THREE.Matrix4[] = []
    const tipMs: THREE.Matrix4[] = []
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      postMs.push(xf(Math.cos(a) * FENCE_R, 0.45, Math.sin(a) * FENCE_R))
      tipMs.push(xf(Math.cos(a) * FENCE_R, 0.96, Math.sin(a) * FENCE_R))
    }
    // eight gilded figures in the niches of each stage, and eight pinnacles round the first roof
    const figMs: THREE.Matrix4[] = []
    const pinMs: THREE.Matrix4[] = []
    for (const [y, h, r] of STAGES) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8
        figMs.push(xf(Math.cos(a) * (r + 0.03), y + h * 0.52, Math.sin(a) * (r + 0.03), { sx: 0.15, sy: 0.4, sz: 0.15 }))
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      pinMs.push(xf(Math.cos(a) * 0.82, STAGES[0]![0] + STAGES[0]![1] + 0.35, Math.sin(a) * 0.82))
    }
    return {
      posts: instanced(new THREE.BoxGeometry(0.07, 0.9, 0.07), pencil(P.iron), postMs, undefined, true),
      tips: instanced(new THREE.SphereGeometry(0.075, 6, 4), pencil(P.gold), tipMs),
      figures: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.gold), figMs),
      pinnacles: instanced(cone(0.09, 0.8, 6), pencil(P.gold), pinMs, undefined, true),
    }
  }, [])
  const tipY = STAGES[2]![0] + STAGES[2]![1] + 0.75

  return (
    <group position={[x, 0, z]}>
      {/* basin with a skin of ice, and a stepped stone plinth under the first stage */}
      <Cyl r={BASIN_R} h={0.6} pos={[0, 0.3, 0]} color={P.stone} seg={8} receive />
      <Cyl r={BASIN_R - 0.28} h={0.04} pos={[0, 0.62, 0]} color={P.waterLight} seg={8} receive />
      <Cyl r={BASIN_R + 0.08} h={0.08} pos={[0, 0.62, 0]} color={P.stoneShade} seg={8} />
      <Cyl r={1.0} h={0.7} pos={[0, 0.97, 0]} color={P.stoneShade} seg={8} />
      <Cyl r={0.82} h={0.2} pos={[0, 1.4, 0]} color={P.gold} seg={8} />

      {/* iron fence on the rim of the basin: 16 posts, two rails, gold tips, and the golden wish ring */}
      <primitive object={parts.posts} />
      <primitive object={parts.tips} />
      {[0.38, 0.8].map((y) => (
        <mesh key={y} geometry={geos.railRing} material={pencil(P.iron)} rotation={[Math.PI / 2, 0, 0]} position={[0, y, 0]} castShadow />
      ))}
      <mesh geometry={geos.ring} material={glow(P.gold, 1.5)} position={[FENCE_R * Math.SQRT1_2 + 0.02, 0.62, FENCE_R * Math.SQRT1_2 + 0.02]} rotation={[0, -Math.PI / 4, 0]} />

      {/* the three tabernacle stages: stone shaft, gilded figures, gilded cap and a stone roof */}
      {STAGES.map(([y, h, r], i) => (
        <group key={i}>
          <Cyl r={r} h={h} pos={[0, y + h / 2, 0]} color={i === 1 ? P.stoneShade : P.stone} seg={8} />
          <Cyl r={r + 0.2} h={0.12} pos={[0, y + h + 0.06, 0]} color={P.gold} seg={8} />
          <Cyl r={r + 0.12} h={0.1} pos={[0, y + 0.05, 0]} color={P.gold} seg={8} />
          <mesh geometry={geos.roofs[i]?.geo} material={pencil(P.stoneShade)} position={[0, (geos.roofs[i]?.y ?? 0) + 0.12 + 0.4, 0]} castShadow />
        </group>
      ))}
      <primitive object={parts.figures} />
      <primitive object={parts.pinnacles} />

      {/* the spire, with a gilded ball and cross on the tip */}
      <mesh geometry={geos.spire} material={pencil(P.stone)} position={[0, tipY + 0.1, 0]} castShadow />
      <mesh geometry={geos.ball} material={glow(P.gold, 1.4)} position={[0, tipY + 1.3, 0]} castShadow />
      <Box size={[0.07, 0.5, 0.07]} pos={[0, tipY + 1.62, 0]} color={P.gold} />
      <Box size={[0.3, 0.07, 0.07]} pos={[0, tipY + 1.7, 0]} color={P.gold} />

      <Collide x={x} z={z} r={FENCE_R + 0.1} />
    </group>
  )
}
