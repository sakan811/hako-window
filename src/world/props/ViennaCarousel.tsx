import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'
import { Box, Collide, Cyl, Dots, ringPoints } from './parts'

// A small Viennese children's carousel: a round, open pavilion with eight gold posts, a scalloped red-and-cream cone roof with a
// gold finial, and a turning floor with four horses and four sleighs round a mirrored centre column. Origin: the pavilion's centre.
const { x: CX, z: CZ, r: R } = LAYOUT.vienna.carousel
const POSTS = 8
const SEATS = 8
const RING_R = 1.45
const ROOF_Y = 3.1
const RIM_BULBS = ringPoints(20, R - 0.1, ROOF_Y - 0.12)
const FLOOR_BULBS = ringPoints(20, R - 0.2, 0.36)
const SEAT_COLORS = [P.cream, P.pink, P.tangerine, P.teaGreen]

/** One horse (even seats) or sleigh (odd seats), facing along local +x of its group; the ring group is turned to face tangentially. */
function Seat({ horse, color }: { horse: boolean; color: string }) {
  return horse ? (
    <group>
      <Box size={[0.7, 0.3, 0.26]} pos={[0, 0.78, 0]} color={color} />
      <Box size={[0.2, 0.42, 0.2]} pos={[0.38, 1.0, 0]} color={color} rot={[0, 0, -0.3]} />
      <Box size={[0.26, 0.14, 0.18]} pos={[0.52, 1.18, 0]} color={color} />
      <Box size={[0.14, 0.16, 0.06]} pos={[0.34, 1.16, 0]} color={P.clay} />
      {[-0.26, 0.26].flatMap((lx) => [-0.08, 0.08].map((lz) => <Box key={`${lx}${lz}`} size={[0.07, 0.4, 0.07]} pos={[lx, 0.42, lz]} color={color} />))}
      <Box size={[0.3, 0.06, 0.28]} pos={[0, 0.96, 0]} color={P.red} />
      <Box size={[0.06, 0.4, 0.06]} pos={[-0.38, 0.9, 0]} color={P.cream} rot={[0, 0, 0.7]} />
    </group>
  ) : (
    <group>
      <Box size={[0.8, 0.12, 0.5]} pos={[0, 0.5, 0]} color={color} />
      <Box size={[0.8, 0.34, 0.06]} pos={[0, 0.72, -0.22]} color={color} />
      <Box size={[0.8, 0.34, 0.06]} pos={[0, 0.72, 0.22]} color={color} />
      <Box size={[0.06, 0.5, 0.5]} pos={[-0.4, 0.75, 0]} color={P.gold} rot={[0, 0, 0.3]} />
      <Box size={[0.9, 0.04, 0.06]} pos={[0.1, 0.4, 0.2]} color={P.gold} />
      <Box size={[0.9, 0.04, 0.06]} pos={[0.1, 0.4, -0.2]} color={P.gold} />
    </group>
  )
}

/** The carousel pavilion. Its floor and horses turn slowly (gentler with reduced motion). Colliders: the centre and a ring round the rim. */
export function ViennaCarousel() {
  const spin = useRef<THREE.Group>(null)
  const roofGeos = useMemo(() => Array.from({ length: 8 }, (_, i) => new THREE.ConeGeometry(R + 0.25, 1.2, 4, 1, false, (i * Math.PI) / 4, Math.PI / 4)), [])
  const trimGeo = useMemo(() => new THREE.TorusGeometry(R + 0.02, 0.05, 6, 40), [])
  const bulbs = useMemo(() => glow(P.warmLight, 2.4), [])
  useFrame((_, dt) => {
    if (useWorld.getState().photoPaused) return
    if (spin.current) spin.current.rotation.y += Math.min(dt, 0.05) * (motion.reduced ? 0.06 : 0.3)
  })
  const ring = useMemo(() => Array.from({ length: POSTS }, (_, i) => (i / POSTS) * Math.PI * 2), [])
  return (
    <group position={[CX, 0, CZ]}>
      <Cyl r={R} h={0.22} pos={[0, 0.11, 0]} color={P.beige} seg={20} receive />
      <Cyl r={R - 0.25} h={0.06} pos={[0, 0.25, 0]} color={P.clay} seg={20} />
      <Dots points={FLOOR_BULBS} material={bulbs} radius={0.06} />
      {/* open pavilion: gold posts, the cone roof in red and cream, bulbs under the rim */}
      {ring.map((a, i) => (
        <Cyl key={i} r={0.07} h={ROOF_Y - 0.2} pos={[Math.cos(a) * (R - 0.15), (ROOF_Y - 0.2) / 2 + 0.2, Math.sin(a) * (R - 0.15)]} color={P.gold} seg={6} />
      ))}
      {roofGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(i % 2 === 0 ? P.red : P.cream, { kind: 'paper' })} position={[0, ROOF_Y + 0.6, 0]} castShadow />
      ))}
      <mesh geometry={trimGeo} material={pencil(P.gold)} position={[0, ROOF_Y, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <Dots points={RIM_BULBS} material={bulbs} radius={0.05} />
      <Cyl r={0.05} h={0.7} pos={[0, ROOF_Y + 1.4, 0]} color={P.gold} seg={6} />
      <mesh position={[0, ROOF_Y + 1.8, 0]} material={glow(P.goldLight, 2.2)}>
        <sphereGeometry args={[0.16, 8, 6]} />
      </mesh>
      {/* the turning ring: a mirrored column, poles, four horses and four sleighs */}
      <group ref={spin} userData={RIGID}>
        <Cyl r={0.3} h={ROOF_Y - 0.2} pos={[0, (ROOF_Y - 0.2) / 2 + 0.2, 0]} color={P.cream} seg={10} />
        <Cyl r={0.32} h={0.12} pos={[0, 1.2, 0]} color={P.gold} seg={10} />
        <Cyl r={0.32} h={0.12} pos={[0, 2.3, 0]} color={P.gold} seg={10} />
        {Array.from({ length: SEATS }, (_, i) => {
          const a = (i / SEATS) * Math.PI * 2
          return (
            <group key={i} position={[Math.cos(a) * RING_R, 0.3, Math.sin(a) * RING_R]} rotation={[0, -a - Math.PI / 2, 0]}>
              <Cyl r={0.03} h={ROOF_Y - 0.6} pos={[0, (ROOF_Y - 0.6) / 2, 0]} color={P.gold} seg={5} />
              <group position={[0, 0.05 * (i % 2), 0]}>
                <Seat horse={i % 2 === 0} color={SEAT_COLORS[(i >> 1) % SEAT_COLORS.length] ?? P.cream} />
              </group>
            </group>
          )
        })}
      </group>
      <Collide x={CX} z={CZ} r={1.9} />
      {ring.map((a, i) => (
        <Collide key={i} x={CX + Math.cos(a) * 2.0} z={CZ + Math.sin(a) * 2.0} r={0.6} />
      ))}
    </group>
  )
}
