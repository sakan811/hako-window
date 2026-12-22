import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LIVE } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'
import { CocoaHutAnnex } from './MoreAnnexes'
import { Enterable, LocalColliders } from './Enterable'

// Hut-local frame: a walk-in cut-away cabin, footprint W x D, door in the +z wall at x = 0, floor at y = 0.
// Counter, pot and shelf hug the back (-z) wall; a bench sits against the left wall; the right and front stay open.
const W = 4.0
const D = 3.8
const WALL_H = 2.6
const PITCH = 0.28
const POT: V3 = [-0.5, 1.2, -1.3]
const POT_H = 0.34
const MUGS: Array<{ pos: V3; color: string }> = [
  { pos: [0.1, 1.06, -1.22], color: P.beige },
  { pos: [0.3, 1.06, -1.3], color: P.tangerine },
  { pos: [0.5, 1.06, -1.2], color: P.beige },
]
const PUFFS = 4
const HUT_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // counter along the back wall, x -1.6..0.8
  ...[-1.5, -1.0, -0.5, 0, 0.5].map((lx) => [lx, -1.25, 0.25] as const),
  // potbelly stove in the back-right corner
  [1.3, -1.3, 0.45],
  // the bench against the left wall
  [-1.6, 0.45, 0.3],
]

const EAVE_BULBS: V3[] = [-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => [s * (W / 2 + 0.2), WALL_H + 0.1, -1.6 + i * 0.4] as V3))

/** Cosy hot-cocoa cabin: walk in through a swinging door to a counter with a steaming pot, a stove and a bench. */
export function CocoaHut() {
  const { x, z, rotY } = LAYOUT.cocoaHut

  const roof = (
    <>
      <Box size={[W - 0.1, 0.6, D - 0.1]} pos={[0, WALL_H + 0.3, 0]} color={P.cream} />
      <Box size={[W + 0.5, 0.14, D * 0.62]} pos={[0, WALL_H + 0.34, D * 0.28]} rot={[PITCH, 0, 0]} color={P.clay} />
      <Box size={[W + 0.5, 0.14, D * 0.62]} pos={[0, WALL_H + 0.34, -D * 0.28]} rot={[-PITCH, 0, 0]} color={P.clay} />
      <Box size={[W + 0.35, 0.08, D * 0.58]} pos={[0, WALL_H + 0.45, D * 0.29]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.35, 0.08, D * 0.58]} pos={[0, WALL_H + 0.45, -D * 0.29]} rot={[-PITCH, 0, 0]} color={P.snow} />
      <Box size={[W + 0.4, 0.14, 0.12]} pos={[0, WALL_H - 0.04, D / 2 + 0.3]} color={P.woodDark} />
      {/* stovepipe */}
      <Cyl r={0.1} h={0.7} pos={[0.8, WALL_H + 0.8, -0.9]} color={P.iron} seg={8} />
      <Cyl r={0.14} h={0.06} pos={[0.8, WALL_H + 1.18, -0.9]} color={P.iron} seg={8} />
      {/* sign over the door: a mug on a cream board */}
      <Box size={[1.1, 0.4, 0.05]} pos={[0, WALL_H + 0.02, D / 2 + 0.3]} color={P.woodDark} />
      <Box size={[1.0, 0.32, 0.05]} pos={[0, WALL_H + 0.02, D / 2 + 0.33]} color={P.cream} />
      <Cyl r={0.08} h={0.16} pos={[0, WALL_H + 0.02, D / 2 + 0.4]} rot={[Math.PI / 2, 0, 0]} color={P.cocoa} seg={8} />
      <Dots points={EAVE_BULBS} material={glow(P.warmLight, 2.2)} radius={0.05} />
    </>
  )

  const interior = (
    <>
      <LocalColliders x={x} z={z} rotY={rotY} list={HUT_COLLIDERS} />

      {/* counter, cocoa pot, mugs and a lantern-lit back shelf */}
      <Box size={[2.4, 0.86, 0.5]} pos={[-0.4, 0.49, -1.25]} color={P.wood} receive />
      <Box size={[2.5, 0.07, 0.6]} pos={[-0.4, 0.95, -1.25]} color={P.woodDark} />
      <Cyl r={0.24} h={POT_H} pos={[POT[0], POT[1] - 0.2, POT[2]]} color={P.iron} seg={12} />
      <Cyl r={0.21} h={0.02} pos={[POT[0], POT[1] - 0.03, POT[2]]} color={P.cocoa} seg={12} />
      {MUGS.map((m, i) => (
        <Cyl key={i} r={0.06} h={0.12} pos={m.pos} color={m.color} seg={8} />
      ))}
      <Box size={[2.6, 0.05, 0.25]} pos={[-0.3, 1.5, -1.65]} color={P.woodDark} />
      {[-1.3, -0.8, -0.3, 0.2, 0.7].map((jx, i) => (
        <Cyl key={jx} r={0.08} h={0.22} pos={[jx, 1.64, -1.65]} color={[P.beige, P.tangerine, P.cream, P.clay, P.beige][i] ?? P.cream} seg={8} />
      ))}
      <Box size={[0.16, 0.22, 0.16]} pos={[1.0, 1.65, -1.65]} lit={2.2} color={P.warmLight} />
      <Steam from={[POT[0], POT[1] + POT_H / 2 - 0.2, POT[2]]} />

      {/* small stove with a glowing grate in the back-right corner */}
      <Box size={[0.6, 0.8, 0.6]} pos={[1.3, 0.45, -1.3]} color={P.iron} />
      <Box size={[0.4, 0.03, 0.4]} pos={[1.3, 0.87, -1.3]} color={P.tangerine} lit={1.8} />

      {/* bench with a cushion against the left wall */}
      <Box size={[0.5, 0.1, 1.5]} pos={[-1.45, 0.45, 0.45]} color={P.wood} />
      <Box size={[0.5, 0.4, 0.1]} pos={[-1.45, 0.2, -0.25]} color={P.woodDark} />
      <Box size={[0.5, 0.4, 0.1]} pos={[-1.45, 0.2, 1.15]} color={P.woodDark} />
      <Box size={[0.4, 0.06, 1.3]} pos={[-1.45, 0.53, 0.45]} color={P.clay} kind="paper" />
    </>
  )

  return (
    <Enterable
      id="cocoaHut"
      x={x}
      z={z}
      rotY={rotY}
      W={W}
      D={D}
      wallH={WALL_H}
      doorW={2.0}
      wall={P.cream}
      trim={P.woodDark}
      plinth={P.stoneShade}
      floor={P.floorWood}
      windows={{ left: [0.2], right: [0] }}
      flicker
      door="swing"
      doorColor={P.woodDark}
      roof={roof}
      interior={interior}
      annex={<CocoaHutAnnex />}
    />
  )
}

/** Puffs of steam that rise, swell and shrink away in a loop. */
function Steam({ from }: { from: V3 }) {
  const refs = useRef<Array<THREE.Mesh | null>>([])
  const geo = useMemo(() => new THREE.SphereGeometry(1, 8, 6), [])
  useFrame(({ clock }) => {
    const time = clock.elapsedTime
    refs.current.forEach((m, i) => {
      if (!m) return
      const t = (time * 0.3 + i / PUFFS) % 1
      const s = Math.sin(Math.PI * t) * 0.13 + 0.001
      m.position.set(from[0] + Math.sin(time * 1.3 + i * 2) * 0.08 * t, from[1] + 0.05 + t * 0.9, from[2])
      m.scale.setScalar(s)
    })
  })
  return (
    <>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m
          }}
          userData={LIVE}
          geometry={geo}
          material={pencil(P.snow)}
        />
      ))}
    </>
  )
}

/** Barrel standing tables with mugs, for the cocoa hut. */
export function StandingTables() {
  return (
    <>
      {LAYOUT.standingTables.map(({ x, z }, i) => (
        <group key={i} position={[x, 0, z]}>
          <Cyl r={0.32} h={0.95} pos={[0, 0.475, 0]} color={P.woodDark} seg={12} />
          {[0.2, 0.75].map((y) => (
            <Cyl key={y} r={0.335} h={0.05} pos={[0, y, 0]} color={P.iron} seg={12} />
          ))}
          <Cyl r={0.46} h={0.06} pos={[0, 0.98, 0]} color={P.wood} seg={14} receive />
          <Box size={[0.7, 0.04, 0.7]} pos={[0, 1.02, 0]} rot={[0, 0.4, 0]} color={P.snow} />
          <Cyl r={0.06} h={0.12} pos={[0.15, 1.1, 0.1]} color={i % 2 ? P.tangerine : P.beige} seg={8} />
          <Collide x={x} z={z} r={0.45} />
        </group>
      ))}
    </>
  )
}
