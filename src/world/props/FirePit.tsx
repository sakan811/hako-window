import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Collide, Cyl, Dots, ringPoints } from './parts'
import type { V3 } from './parts'

const PIT = LAYOUT.firePit
// stone ring: a low course and a smaller staggered course on top
const STONES_LOW: V3[] = ringPoints(14, PIT.r - 0.12, 0.1)
const STONES_TOP: V3[] = ringPoints(14, PIT.r - 0.14, 0.2).map(([x, y, z]) => {
  const a = Math.atan2(z, x) + Math.PI / 14
  const r = Math.hypot(x, z)
  return [Math.cos(a) * r, y, Math.sin(a) * r] as V3
})
const COALS: V3[] = [
  [0.25, 0.16, 0.1],
  [-0.2, 0.16, 0.22],
  [0.05, 0.17, -0.28],
  [-0.3, 0.16, -0.12],
  [0.32, 0.16, -0.2],
  [-0.05, 0.16, 0.36],
]
// marshmallows on the stick resting across the ring (east side)
const MALLOWS: V3[] = [
  [0.0, 0.0, 0.0],
  [0.09, 0.0, 0.0],
]
const STICK_ROT: V3 = [0, 0, -0.35]

/** Pose for a deckchair at world angle `a` round the pit, facing it (activities.ts uses the same maths for the seats). */
function deckchairPose(a: number, r: number = PIT.chairR) {
  const x = PIT.x + Math.cos(a) * r
  const z = PIT.z + Math.sin(a) * r
  return { x, z, rotY: Math.atan2(PIT.x - x, PIT.z - z) }
}

/** Folding deckchair, sitter faces local +z: wooden frame and a striped canvas sling. */
function Deckchair({ a }: { a: number }) {
  const { x, z, rotY } = deckchairPose(a)
  const back = deckchairPose(a, PIT.chairR + 0.15)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* canvas sling, sloping from the front (low) up to the back */}
      {[-0.17, 0, 0.17].map((sx, i) => (
        <Box key={sx} size={[0.17, 0.03, 0.95]} pos={[sx, 0.52, -0.05]} rot={[0.72, 0, 0]} color={i === 1 ? P.beige : P.tangerine} kind="paper" />
      ))}
      {/* side rails along the sling, legs and armrests */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box size={[0.04, 0.04, 1.05]} pos={[s * 0.28, 0.52, -0.05]} rot={[0.72, 0, 0]} color={P.wood} />
          <Box size={[0.04, 0.4, 0.04]} pos={[s * 0.28, 0.2, 0.34]} color={P.woodDark} />
          <Box size={[0.04, 0.04, 0.6]} pos={[s * 0.28, 0.16, -0.25]} rot={[-0.5, 0, 0]} color={P.woodDark} />
          <Box size={[0.06, 0.03, 0.42]} pos={[s * 0.3, 0.44, 0.12]} color={P.wood} />
        </group>
      ))}
      <Box size={[0.6, 0.04, 0.04]} pos={[0, 0.05, -0.5]} color={P.woodDark} />
      {/* a folded blanket over the top of the sling */}
      <Box size={[0.5, 0.05, 0.16]} pos={[0, 0.86, -0.36]} rot={[0.72, 0, 0]} color={P.clayLight} />
      <Collide x={back.x} z={back.z} r={0.3} />
    </group>
  )
}

/** Carol Green fire pit: a ring of stones round glowing embers and a flickering flame, with deckchairs on the far side. */
export function FirePit() {
  const flame = useRef<THREE.Group>(null)
  const { outer, inner } = useMemo(
    () => ({ outer: new THREE.ConeGeometry(0.26, 0.8, 7), inner: new THREE.ConeGeometry(0.15, 0.5, 6) }),
    [],
  )
  useEffect(
    () => () => {
      outer.dispose()
      inner.dispose()
    },
    [outer, inner],
  )
  useFrame(({ clock }) => {
    const g = flame.current
    if (!g) return
    const t = clock.elapsedTime
    const k = motion.reduced ? 0.3 : 1
    g.scale.set(1 + Math.sin(t * 7.1) * 0.05 * k, 1 + (Math.sin(t * 9.3) * 0.1 + Math.sin(t * 3.7) * 0.06) * k, 1)
    g.rotation.y = t * 0.4
  })
  return (
    <group>
      <group position={[PIT.x, 0, PIT.z]}>
        {/* ash bed, glowing coal bed and the stone ring */}
        <Cyl r={PIT.r - 0.2} h={0.08} pos={[0, 0.04, 0]} color={P.iron} seg={18} receive />
        <Cyl r={PIT.r - 0.4} h={0.03} pos={[0, 0.1, 0]} color={P.ember} seg={16} lit={1.8} />
        <Dots points={STONES_LOW} material={pencil(P.stoneShade)} radius={0.17} />
        <Dots points={STONES_TOP} material={pencil(P.stone)} radius={0.13} />
        <Dots points={COALS} material={glow(P.tangerine, 2.4, { always: true })} radius={0.06} />
        {/* crossed logs */}
        {[0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => (
          <group key={a} rotation={[0, a, 0]}>
            <Cyl r={0.07} h={0.85} pos={[0, 0.2, 0]} rot={[0, 0, Math.PI / 2 - 0.25]} color={P.woodDark} seg={7} />
          </group>
        ))}
        {/* flame */}
        <group ref={flame} name="animated" position={[0, 0.22, 0]}>
          <mesh geometry={outer} material={glow(P.tangerine, 1.2, { always: true })} position={[0, 0.4, 0]} />
          <mesh geometry={inner} material={glow(P.flame, 1.6)} position={[0, 0.22, 0]} />
        </group>
        {/* toasting stick resting on the east stones, two marshmallows on its tip */}
        <group position={[0.55, 0.38, 0.25]} rotation={STICK_ROT}>
          <Cyl r={0.015} h={1.1} pos={[0.3, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.wood} seg={5} />
          <group position={[-0.2, 0, 0]}>
            <Dots points={MALLOWS} material={pencil(P.beige)} radius={0.045} />
          </group>
        </group>
        <Collide x={PIT.x} z={PIT.z} r={PIT.r - 0.1} />
      </group>
      {PIT.chairs.map((a) => (
        <Deckchair key={a} a={a} />
      ))}
    </group>
  )
}
