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
import { rideClock } from './rideState'

const HORSES = 6
const RING_R = 1.9
const HORSE_COLORS = [P.cream, P.stone, P.pink, P.cream, P.stone, P.coatMustard]
const RIM_BULBS = ringPoints(24, 3.0, 3.36)
const PLATFORM_BULBS = ringPoints(24, 2.55, 0.34)

export function Carousel() {
  const { x, z } = LAYOUT.carousel
  const spinRef = useRef<THREE.Group>(null)
  const horseRefs = useRef<Array<THREE.Group | null>>([])

  // Eight alternating tangerine/beige sectors make the striped conical canopy.
  const canopyGeos = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => new THREE.ConeGeometry(3.0, 1.4, 4, 1, false, (i * Math.PI) / 4, Math.PI / 4)),
    [],
  )
  const trimGeo = useMemo(() => new THREE.TorusGeometry(3.0, 0.06, 6, 40), [])

  useFrame((state, dt) => {
    if (useWorld.getState().photoPaused) return
    if (spinRef.current) {
      spinRef.current.rotation.y += Math.min(dt, 0.05) * (motion.reduced ? 0.07 : 0.22)
      rideClock.carousel = spinRef.current.rotation.y
    }
    rideClock.elapsed = state.clock.elapsedTime
    const t = motion.reduced ? 0 : state.clock.elapsedTime
    horseRefs.current.forEach((h, i) => {
      if (h) h.position.y = 0.05 + 0.12 * Math.sin(t * 1.8 + i * 1.05)
    })
  })

  return (
    <group position={[x, 0, z]}>
      <Collide x={x} z={z} r={2.8} />
      <group ref={spinRef} userData={RIGID}>
        {/* platform */}
        <Cyl r={2.6} h={0.25} pos={[0, 0.125, 0]} color={P.beige} receive />
        <Cyl r={2.35} h={0.08} pos={[0, 0.29, 0]} color={P.clay} />
        <Dots points={PLATFORM_BULBS} material={glow(P.warmLight, 2.5)} radius={0.07} />

        {/* central pole, hidden inside the canopy at the top */}
        <Cyl r={0.12} h={3.9} pos={[0, 2.25, 0]} color={P.gold} />

        {/* canopy */}
        {canopyGeos.map((g, i) => (
          <mesh
            key={i}
            geometry={g}
            material={pencil(i % 2 === 0 ? P.tangerine : P.beige, { kind: 'paper' })}
            position={[0, 4.1, 0]}
            castShadow
          />
        ))}
        <mesh geometry={trimGeo} material={pencil(P.gold)} position={[0, 3.4, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <Dots points={RIM_BULBS} material={glow(P.warmLight, 2.5)} radius={0.07} />

        {/* horses on fixed poles; each horse bobs up and down along its pole */}
        {Array.from({ length: HORSES }, (_, i) => {
          const a = (i / HORSES) * Math.PI * 2
          const hx = Math.cos(a) * RING_R
          const hz = Math.sin(a) * RING_R
          return (
            <group key={i}>
              <Cyl r={0.05} h={3.3} pos={[hx, 1.95, hz]} color={P.gold} seg={6} />
              <group
                position={[hx, 0.05, hz]}
                rotation={[0, -a - Math.PI / 2, 0]}
                ref={(el: THREE.Group | null) => {
                  horseRefs.current[i] = el
                }}
                userData={RIGID}
              >
                <Horse color={HORSE_COLORS[i % HORSE_COLORS.length] ?? P.cream} />
              </group>
            </group>
          )
        })}
      </group>
    </group>
  )
}

function Horse({ color }: { color: string }) {
  const legs: [number, number][] = [
    [0.3, 0.1],
    [0.3, -0.1],
    [-0.3, 0.1],
    [-0.3, -0.1],
  ]
  return (
    <>
      <Box size={[0.95, 0.32, 0.3]} pos={[0, 1.1, 0]} color={color} />
      <Box size={[0.22, 0.45, 0.2]} pos={[0.5, 1.38, 0]} rot={[0, 0, -0.4]} color={color} />
      <Box size={[0.32, 0.22, 0.2]} pos={[0.66, 1.6, 0]} color={color} />
      <Box size={[0.06, 0.1, 0.06]} pos={[0.6, 1.75, 0]} color={color} />
      <Box size={[0.08, 0.35, 0.08]} pos={[-0.52, 1.2, 0]} rot={[0, 0, 0.5]} color={P.woodDark} />
      {legs.map(([lx, lz], i) => (
        <Box key={i} size={[0.1, 0.5, 0.1]} pos={[lx, 0.7, lz]} color={color} />
      ))}
      <Box size={[0.5, 0.08, 0.3]} pos={[-0.05, 1.3, 0]} color={P.clay} />
    </>
  )
}
