import { useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { gust, weatherAt } from '../core/wind'
import { motion } from '../core/motion'
import type { V3 } from './parts'

/** Keeps the moving group out of a StaticBatch. */
const LIVE = { live: true }

interface SwayProps {
  /** Pivot point in the parent's local space; children keep their existing parent-space coordinates. */
  pivot: V3
  /** Idle swing amplitude (radians) about x and z. */
  rx?: number
  rz?: number
  /** Extra amplitude added in gusts. */
  gustRx?: number
  gustRz?: number
  speed?: number
  /** Per-instance phase seed (any number). */
  phase?: number
  children: ReactNode
}

/** Swings its children about a pivot: a slow idle sway plus a stronger flutter while the wind gusts. */
export function Sway({ pivot, rx = 0, rz = 0, gustRx = 0, gustRz = 0, speed = 1, phase = 0, children }: SwayProps) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    const w = gust(t)
    const { windScale } = weatherAt(t)
    const idleScale = 0.7 + 0.35 * windScale
    const gustAmp = w * (0.9 + 0.35 * windScale)
    const s = Math.sin(t * speed + phase) * 0.7 + Math.sin(t * speed * 2.3 + phase * 1.7) * 0.3
    const k = motion.reduced ? 0.3 : 1
    g.rotation.x = (rx * idleScale + gustRx * gustAmp) * s * k
    g.rotation.z = (rz * idleScale + gustRz * gustAmp) * s * k
  })
  return (
    <group position={pivot} ref={ref} userData={LIVE}>
      <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
    </group>
  )
}
