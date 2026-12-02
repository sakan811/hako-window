import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { rng } from './util'

const COUNT = 1500
const HALF_X = 46
const Z0 = -20
const Z_SPAN = 70
const TOP = 14

/** Soft round white sprite for each flake. */
function makeFlakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.85)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}

/** Gentle falling snow over the map. */
export function Snow() {
  const { geometry, material, drift } = useMemo(() => {
    const r = rng(99)
    const pos = new Float32Array(COUNT * 3)
    // per flake: fall speed, sway phase, sway amplitude
    const drift = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (r() * 2 - 1) * HALF_X
      pos[i * 3 + 1] = r() * TOP
      pos[i * 3 + 2] = Z0 + r() * Z_SPAN
      drift[i * 3] = 0.3 + r() * 0.35
      drift[i * 3 + 1] = r() * Math.PI * 2
      drift[i * 3 + 2] = 0.2 + r() * 0.4
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const material = new THREE.PointsMaterial({
      map: makeFlakeTexture(),
      color: P.snow,
      size: 6,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
    })
    return { geometry, material, drift }
  }, [])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < COUNT; i++) {
      const fall = drift[i * 3] as number
      const phase = drift[i * 3 + 1] as number
      const amp = drift[i * 3 + 2] as number
      let y = (arr[i * 3 + 1] as number) - fall * dt
      if (y < 0) y += TOP
      arr[i * 3 + 1] = y
      arr[i * 3] = (arr[i * 3] as number) + Math.sin(t * 0.6 + phase) * amp * dt * 0.5
    }
    attr.needsUpdate = true
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
