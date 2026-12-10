import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { motion } from '../core/motion'

const _c = new THREE.Color()

/**
 * Soft candle-like breathing for instanced glow meshes: each instance gets its own slow phase and its brightness
 * is written through instanceColor (a multiplier on the glow colour). Only slow waves (under ~1 rad/s) and a small
 * amplitude, so lamps drift gently instead of shimmering; reduced motion holds them steady. The day / night switch is
 * not done here: every glow() material follows the shared glowLevel uniform (core/daycycle.ts).
 */
const MAX_AMP = 0.06
const MAX_SPEED = 1

function applyFlicker(meshes: THREE.InstancedMesh[], t: number, amp: number, speed: number): void {
  const a = motion.reduced ? 0 : Math.min(amp, MAX_AMP)
  const sp = Math.min(speed, MAX_SPEED)
  for (const m of meshes) {
    // three picks the instance-colour shader variant when a mesh first renders: if instanceColor appears afterwards,
    // the material has to be rebuilt once or the multiplier is silently ignored
    const fresh = !m.instanceColor
    for (let i = 0; i < m.count; i++) {
      const ph = (Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1) * 6.283
      const k = 1 + a * (Math.sin(t * sp + ph) * 0.65 + Math.sin(t * sp * 0.43 + ph * 1.9) * 0.35)
      m.setColorAt(i, _c.setScalar(k))
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    if (fresh && m.instanceColor) (Array.isArray(m.material) ? m.material : [m.material]).forEach((mt) => (mt.needsUpdate = true))
  }
}

export function useFlicker(meshes: THREE.InstancedMesh[], amp = 0.1, speed = 3): void {
  const acc = useRef(0)
  useFrame(({ clock }, dt) => {
    acc.current += dt
    if (acc.current < 0.07) {
      let ready = true
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i]
        if (m && !m.instanceColor && m.count !== 0) {
          ready = false
          break
        }
      }
      if (ready) return
    }
    acc.current = 0
    applyFlicker(meshes, clock.elapsedTime, amp, speed)
  })
}
