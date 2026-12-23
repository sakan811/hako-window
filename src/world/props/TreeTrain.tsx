import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'
import { instanced, xf } from '../scenery/util'
import { DECK_Y } from './GreatTree'
import { Box, Cyl, Dots, useDisposable, type V3 } from './parts'

/** Centre line of the railway round the foot of the great tree. */
const TRACK_R = 6.45
const RAIL_Y = DECK_Y + 0.09
const SLEEPERS = 96
/** m/s of a wind-up toy train */
const SPEED = 0.9
/** arc length between coupled cars (m) */
const SPACING = 1.12

const WHEEL_ROT: V3 = [Math.PI / 2, 0, 0]
function Wheels({ xs }: { xs: readonly number[] }) {
  return (
    <>
      {xs.flatMap((x) => [-0.22, 0.22].map((z) => <Cyl key={`${x}${z}`} r={0.12} h={0.05} pos={[x, 0.12, z]} rot={WHEEL_ROT} color={P.iron} seg={10} />))}
    </>
  )
}

/** Little steam engine, nose toward +x. */
function Engine() {
  return (
    <>
      <Box size={[0.95, 0.1, 0.42]} pos={[0, 0.24, 0]} color={P.iron} />
      <Cyl r={0.19} h={0.58} pos={[0.17, 0.46, 0]} rot={[0, 0, Math.PI / 2]} color={P.coatGreen} seg={12} />
      <Cyl r={0.2} h={0.05} pos={[0.44, 0.46, 0]} rot={[0, 0, Math.PI / 2]} color={P.gold} seg={12} />
      <Cyl r={0.06} h={0.24} pos={[0.32, 0.74, 0]} color={P.iron} seg={8} />
      <Cyl r={0.09} h={0.05} pos={[0.32, 0.87, 0]} color={P.gold} seg={8} />
      <Cyl r={0.07} h={0.1} pos={[0.08, 0.68, 0]} color={P.gold} seg={8} />
      <Box size={[0.36, 0.5, 0.44]} pos={[-0.28, 0.54, 0]} color={P.red} />
      <Box size={[0.2, 0.18, 0.46]} pos={[-0.27, 0.63, 0]} color={P.warmLight} lit={1.6} />
      <Box size={[0.46, 0.05, 0.54]} pos={[-0.28, 0.81, 0]} color={P.redDeep} />
      <Box size={[0.4, 0.04, 0.46]} pos={[-0.28, 0.85, 0]} color={P.snow} />
      <Cyl r={0.06} h={0.05} pos={[0.49, 0.62, 0]} rot={[0, 0, Math.PI / 2]} color={P.warmLight} lit={2.6} seg={8} />
      <Box size={[0.12, 0.1, 0.4]} pos={[0.52, 0.16, 0]} rot={[0, 0, 0.4]} color={P.red} />
      <Wheels xs={[-0.3, 0.02, 0.32]} />
    </>
  )
}

const TOYS: V3[] = [
  [-0.22, 0.5, 0.08],
  [0.02, 0.53, -0.07],
  [0.24, 0.5, 0.06],
]
/** An open wagon with a load, by `i`: presents, baubles, logs, or the guard's van. */
function Wagon({ i }: { i: number }) {
  const body = [P.teal, P.tangerine, P.gold, P.red][i % 4] ?? P.teal
  if (i === 3) {
    return (
      <>
        <Box size={[0.86, 0.5, 0.42]} pos={[0, 0.46, 0]} color={body} />
        {[-0.22, 0.22].map((x) => (
          <Box key={x} size={[0.2, 0.18, 0.44]} pos={[x, 0.54, 0]} color={P.warmLight} lit={1.5} />
        ))}
        <Box size={[0.96, 0.05, 0.52]} pos={[0, 0.74, 0]} color={P.woodDark} />
        <Box size={[0.9, 0.04, 0.44]} pos={[0, 0.78, 0]} color={P.snow} />
        <Wheels xs={[-0.27, 0.27]} />
      </>
    )
  }
  return (
    <>
      <Box size={[0.86, 0.22, 0.42]} pos={[0, 0.32, 0]} color={body} />
      <Box size={[0.9, 0.04, 0.46]} pos={[0, 0.44, 0]} color={P.cream} />
      {i === 0 && (
        <>
          <Box size={[0.3, 0.28, 0.3]} pos={[-0.2, 0.58, 0]} color={P.clay} />
          <Box size={[0.32, 0.29, 0.06]} pos={[-0.2, 0.58, 0]} color={P.goldLight} />
          <Box size={[0.26, 0.2, 0.28]} pos={[0.18, 0.55, 0.02]} rot={[0, 0.3, 0]} color={P.cream} />
        </>
      )}
      {i === 1 && <Dots points={TOYS} material={pencil(P.goldLight)} radius={0.13} />}
      {i === 2 && [-0.1, 0.1].map((z) => <Cyl key={z} r={0.09} h={0.76} pos={[0, 0.52, z]} rot={[0, 0, Math.PI / 2]} color={P.wood} seg={7} />)}
      <Wheels xs={[-0.27, 0.27]} />
    </>
  )
}

/** The toy railway that circles the foot of the great tree: a steam engine, three loaded wagons and a guard's van. */
export function TreeTrain() {
  const cars = useRef<(THREE.Group | null)[]>([])
  const angle = useRef(0)
  const rail = useDisposable(() => new THREE.TorusGeometry(TRACK_R, 0.025, 4, 96).rotateX(Math.PI / 2), [])
  const sleepers = useMemo(
    () =>
      instanced(
        new THREE.BoxGeometry(0.6, 0.04, 0.12),
        pencil(P.woodDark),
        Array.from({ length: SLEEPERS }, (_, i) => {
          const a = (i / SLEEPERS) * Math.PI * 2
          return xf(Math.cos(a) * TRACK_R, DECK_Y + 0.03, Math.sin(a) * TRACK_R, { ry: -a })
        }),
      ),
    [],
  )
  useFrame((_, dt) => {
    if (useWorld.getState().photoPaused) return
    angle.current += (Math.min(dt, 0.05) * SPEED * (motion.reduced ? 0.25 : 1)) / TRACK_R
    cars.current.forEach((g, i) => {
      if (!g) return
      const a = angle.current - (i * SPACING) / TRACK_R
      g.position.set(Math.cos(a) * TRACK_R, RAIL_Y, Math.sin(a) * TRACK_R)
      g.rotation.y = -a - Math.PI / 2 // nose along the direction of travel
    })
  })
  return (
    <group position={[LAYOUT.grove.x, 0, LAYOUT.grove.z]}>
      <primitive object={sleepers} />
      {[-0.2, 0.2].map((d) => (
        <mesh key={d} geometry={rail} material={pencil(P.iron)} position={[0, RAIL_Y - 0.02, 0]} scale={[1 + d / TRACK_R, 1, 1 + d / TRACK_R]} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <group
          key={i}
          ref={(g) => {
            cars.current[i] = g
          }}
          userData={RIGID}
        >
          {i === 0 ? <Engine /> : <Wagon i={i - 1} />}
        </group>
      ))}
    </group>
  )
}
