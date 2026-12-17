import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { motion } from '../core/motion'
import { quality } from '../core/quality'

const _c = new THREE.Color()

/**
 * Soft candle-like breathing for instanced glow meshes: each instance gets its own slow phase and its brightness
 * is written through instanceColor (a multiplier on the glow colour). Only slow waves (under ~1 rad/s) and a small
 * amplitude, so lamps drift gently instead of shimmering; reduced motion holds them steady. The day / night switch is
 * not done here: every glow() material follows the shared glowLevel uniform (core/daycycle.ts).
 */
const MAX_AMP = 0.06
const MAX_SPEED = 1

export interface FlickerOpts {
  /** raise the amplitude clamp (window flicker needs more than a lamp) */
  maxAmp?: number
  /** offsets every instance's phase, so single-instance meshes (one per window) do not pulse in step */
  seed?: number
  /** slow travelling swell along x + 0.8 z: a chase down a string of bulbs. `amp` is the swell depth, `k` radians per metre. */
  /** per-instance brightness multiplier (0..1) owned by the caller, e.g. the lamplighter's lit factor */
  gain?: Float32Array
  wave?: { amp: number; speed: number; k: number }
}

function applyFlicker(meshes: THREE.InstancedMesh[], t: number, amp: number, speed: number, o?: FlickerOpts): void {
  const calm = motion.reduced || quality.level === 0
  const a = motion.reduced ? 0 : Math.min(amp, o?.maxAmp ?? MAX_AMP)
  const sp = Math.min(speed, MAX_SPEED)
  const seed = (o?.seed ?? 0) * 7.31
  const w = o?.wave
  const wa = w && !calm ? w.amp : 0
  for (const m of meshes) {
    // three picks the instance-colour shader variant when a mesh first renders: if instanceColor appears afterwards,
    // the material has to be rebuilt once or the multiplier is silently ignored
    const fresh = !m.instanceColor
    const mat = m.instanceMatrix.array
    for (let i = 0; i < m.count; i++) {
      const ph = (Math.abs(Math.sin((i + seed) * 12.9898 + 4.1) * 43758.5453) % 1) * 6.283
      let k = 1 + a * (Math.sin(t * sp + ph) * 0.65 + Math.sin(t * sp * 0.43 + ph * 1.9) * 0.35)
      if (w && wa > 0) k *= 1 + wa * Math.sin(t * w.speed - ((mat[i * 16 + 12] ?? 0) + (mat[i * 16 + 14] ?? 0) * 0.8) * w.k)
      if (o?.gain) k *= o.gain[i] ?? 1
      m.setColorAt(i, _c.setScalar(k))
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    if (fresh && m.instanceColor) (Array.isArray(m.material) ? m.material : [m.material]).forEach((mt) => (mt.needsUpdate = true))
  }
}

export function useFlicker(meshes: THREE.InstancedMesh[], amp = 0.1, speed = 3, opts?: FlickerOpts): void {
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
    applyFlicker(meshes, clock.elapsedTime, amp, speed, opts)
  })
}
