import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Cyl } from './parts'

const BELL_PROFILE = [
  [0, -0.5],
  [0.9, -0.5],
  [0.85, -0.4],
  [0.6, 0.4],
  [0.35, 0.95],
  [0.14, 1.2],
  [0, 1.25],
] as const

// Ceiling height under the hall's glass vault at a given x (see MarketHall).
const HALL_ARC_R = (49 + 4) / 4
const HALL_ARC_CY = 5.5 - HALL_ARC_R
const ceilingY = (localX: number) => HALL_ARC_CY + Math.sqrt((HALL_ARC_R - 0.12) ** 2 - localX * localX) - 0.1

export function Bells() {
  const refs = useRef<Array<THREE.Group | null>>([])

  const bellGeo = useMemo(
    () => new THREE.LatheGeometry(BELL_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 32),
    [],
  )
  const clapperGeo = useMemo(() => new THREE.SphereGeometry(0.14, 10, 8), [])
  const yokeGeo = useMemo(() => new THREE.TorusGeometry(0.12, 0.03, 6, 14), [])
  const loopGeo = useMemo(() => new THREE.TorusGeometry(0.2, 0.07, 8, 16), [])
  const knotGeo = useMemo(() => new THREE.SphereGeometry(0.07, 8, 6), [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    refs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(t * 0.9 + i * 1.7) * (motion.reduced ? 0.015 : 0.05)
    })
  })

  const { x: hx } = LAYOUT.marketHall
  return (
    <>
      {LAYOUT.bells.map((b, i) => {
        const localX = b.x - hx
        const roof = ceilingY(localX)
        // Yoke hangs from the roof; clamp so a bell never pokes through the glass.
        const yoke = Math.min(b.y, roof - 0.2)
        const chainLen = roof - yoke
        return (
          <group key={i}>
            <Cyl r={0.03} h={chainLen} pos={[b.x, yoke + chainLen / 2, b.z]} color={P.iron} seg={4} />
            <group
              position={[b.x, yoke, b.z]}
              ref={(el: THREE.Group | null) => {
                refs.current[i] = el
              }}
              userData={RIGID}
            >
              <mesh geometry={yokeGeo} material={pencil(P.gold)} position={[0, 0.05, 0]} />
              <group position={[0, -1.25, 0]}>
                <mesh
                  geometry={bellGeo}
                  material={pencil(P.gold, { emissive: P.gold, emissiveIntensity: 0.15 })}
                  castShadow
                />
                <mesh geometry={clapperGeo} material={pencil(P.iron)} position={[0, -0.45, 0]} />
              </group>
              {/* tangerine bow with two loops and ribbon tails on the camera-facing side */}
              <group position={[0, -0.3, 0.45]}>
                <mesh geometry={loopGeo} material={pencil(P.tangerine)} position={[-0.2, 0, 0]} scale={[1, 1.3, 0.5]} rotation={[0, 0, 0.3]} />
                <mesh geometry={loopGeo} material={pencil(P.tangerine)} position={[0.2, 0, 0]} scale={[1, 1.3, 0.5]} rotation={[0, 0, -0.3]} />
                <mesh geometry={knotGeo} material={pencil(P.clay)} position={[0, 0, 0.02]} />
                <Box size={[0.08, 0.5, 0.03]} pos={[-0.06, -0.35, 0]} rot={[0, 0, 0.15]} color={P.tangerine} kind="paper" />
                <Box size={[0.08, 0.5, 0.03]} pos={[0.06, -0.35, 0]} rot={[0, 0, -0.15]} color={P.tangerine} kind="paper" />
              </group>
            </group>
          </group>
        )
      })}
    </>
  )
}
