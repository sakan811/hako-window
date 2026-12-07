import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const _c = new THREE.Color()

/**
 * Gentle candle-like flicker for instanced glow meshes: each instance gets its own phase and its
 * brightness is written through instanceColor (a multiplier on the glow colour). Updates ~20 times a second.
 */
function applyFlicker(meshes: THREE.InstancedMesh[], t: number, amp: number, speed: number): void {
  for (const m of meshes) {
    for (let i = 0; i < m.count; i++) {
      const ph = ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1) * 6.283
      const k =
        1 + amp * (Math.sin(t * speed + ph) * 0.5 + Math.sin(t * speed * 2.7 + ph * 1.9) * 0.3 + Math.sin(t * speed * 7.1 + ph * 3.3) * 0.2)
      m.setColorAt(i, _c.setScalar(k))
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
}

export function useFlicker(meshes: THREE.InstancedMesh[], amp = 0.1, speed = 3): void {
  const acc = useRef(0)
  useFrame(({ clock }, dt) => {
    acc.current += dt
    if (acc.current < 0.05) {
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
