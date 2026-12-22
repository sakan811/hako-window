import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// The Vienna Children's Choir stage: a low timber podium with a riser, a fir-garland backdrop with a glowing star, and five young
// singers in sailor suits who sway gently in time. The conductor is a person (npcData `vn-anton`) who stands on the open ground
// in front. Local frame: centre of the platform on the ground, front on +z.
const { x: SX, z: SZ, rotY: SROT, width: W, depth: D } = LAYOUT.vienna.choir
const STAGE_H = 0.45
const RISER_H = 0.3
const SINGERS: Array<{ x: number; z: number; riser: boolean; hair: string }> = [
  { x: -1.5, z: -0.45, riser: true, hair: P.cocoa },
  { x: -0.55, z: 0.15, riser: false, hair: P.woodDark },
  { x: 0.55, z: -0.45, riser: true, hair: P.goldLight },
  { x: 1.5, z: 0.15, riser: false, hair: P.iron },
  { x: 0.0, z: -0.45, riser: true, hair: P.clayDeep },
]
const BULBS: V3[] = Array.from({ length: 11 }, (_, i) => [-2.1 + i * 0.42, 2.42, -D / 2 + 0.14] as V3)
const GARLAND: V3[] = Array.from({ length: 24 }, (_, i) => {
  const u = i / 23
  return [-2.2 + u * 4.4, 2.3 - Math.sin(Math.PI * u) * 0.25 + (i % 2) * 0.04, -D / 2 + 0.16] as V3
})

/** One singer: a sailor suit (navy jacket, white collar and cap band), a round head and a bright mouth. They bob and sway about their feet. */
function Singer({ x, z, riser, hair, phase }: { x: number; z: number; riser: boolean; hair: string; phase: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    const k = motion.reduced ? 0.25 : 1
    g.rotation.z = Math.sin(t * 1.5 + phase) * 0.07 * k
    g.position.y = (riser ? RISER_H : 0) + Math.max(0, Math.sin(t * 3.0 + phase * 2)) * 0.03 * k
  })
  const y0 = STAGE_H
  return (
    <group ref={ref} userData={RIGID} position={[x, riser ? RISER_H : 0, z]}>
      <Box size={[0.3, 0.52, 0.22]} pos={[0, y0 + 0.44, 0]} color={P.coatBlue} />
      <Box size={[0.32, 0.1, 0.24]} pos={[0, y0 + 0.69, 0.005]} color={P.cream} />
      <Box size={[0.1, 0.26, 0.2]} pos={[-0.2, y0 + 0.42, 0.02]} color={P.coatBlue} rot={[0, 0, 0.12]} />
      <Box size={[0.1, 0.26, 0.2]} pos={[0.2, y0 + 0.42, 0.02]} color={P.coatBlue} rot={[0, 0, -0.12]} />
      <Box size={[0.07, 0.18, 0.07]} pos={[-0.08, y0 + 0.09, 0]} color={P.cream} />
      <Box size={[0.07, 0.18, 0.07]} pos={[0.08, y0 + 0.09, 0]} color={P.cream} />
      <Box size={[0.22, 0.22, 0.22]} pos={[0, y0 + 0.9, 0]} color={P.skin} />
      <Box size={[0.24, 0.09, 0.24]} pos={[0, y0 + 1.04, -0.01]} color={hair} />
      <Box size={[0.07, 0.04, 0.02]} pos={[0, y0 + 0.84, 0.115]} color={P.clay} />
    </group>
  )
}

/** The stage, its backdrop, the music stands and the choir. Colliders: a grid over the platform (people stand in front of it, not on it). */
export function KinderchorStage() {
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    for (const lx of [-1.6, 0, 1.6]) for (const lz of [-0.7, 0.6]) pts.push([lx, lz])
    return pts.map(([lx, lz]) => localToWorld(SX, SZ, SROT, lx, lz))
  }, [])
  const bulbs = useMemo(() => glow(P.warmLight, 2.4), [])
  const garland = useMemo(() => pencil(P.pine, { kind: 'foliage' }), [])
  return (
    <group position={[SX, 0, SZ]} rotation={[0, SROT, 0]}>
      {/* platform, riser, front steps */}
      <Box size={[W, STAGE_H, D]} pos={[0, STAGE_H / 2, 0]} color={P.wood} receive />
      <Box size={[W + 0.1, 0.07, D + 0.1]} pos={[0, STAGE_H + 0.02, 0]} color={P.woodDark} receive />
      <Box size={[W - 0.5, RISER_H, 1.0]} pos={[0, STAGE_H + RISER_H / 2 + 0.05, -0.45]} color={P.woodDark} receive />
      <Box size={[1.2, 0.2, 0.4]} pos={[0, 0.1, D / 2 + 0.2]} color={P.woodDark} receive />
      {/* backdrop: two posts, a cream board with a gold star, a fir garland and warm bulbs */}
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.14, 2.6, 0.14]} pos={[s * 2.2, 1.3 + STAGE_H / 2, -D / 2 + 0.1]} color={P.woodDark} />
      ))}
      <Box size={[4.5, 1.7, 0.1]} pos={[0, 1.55 + STAGE_H / 2, -D / 2 + 0.06]} color={P.cream} />
      <Box size={[1.0, 0.2, 0.06]} pos={[0, 1.2, -D / 2 + 0.14]} color={P.clay} />
      <Box size={[0.5, 0.5, 0.06]} pos={[0, 1.85, -D / 2 + 0.14]} color={P.goldLight} lit={1.8} rot={[0, 0, Math.PI / 4]} />
      <Dots points={GARLAND} material={garland} radius={0.09} />
      <Dots points={BULBS} material={bulbs} radius={0.045} />
      {/* music stands in front of the choir */}
      {[-1.1, 0, 1.1].map((mx) => (
        <group key={mx}>
          <Cyl r={0.015} h={0.5} pos={[mx, STAGE_H + 0.3, 0.75]} color={P.iron} seg={4} />
          <Box size={[0.34, 0.24, 0.03]} pos={[mx, STAGE_H + 0.6, 0.75]} color={P.cream} rot={[-0.35, 0, 0]} />
        </group>
      ))}
      {SINGERS.map((s, i) => (
        <Singer key={i} x={s.x} z={s.z} riser={s.riser} hair={s.hair} phase={i * 1.7} />
      ))}
      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.9} />
      ))}
    </group>
  )
}
