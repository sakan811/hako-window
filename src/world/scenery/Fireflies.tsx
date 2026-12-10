import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { particleShare } from '../core/quality'
import { useWorld } from '../core/store'
import { rng } from './util'

const PER_SPOT = 10

/** Tiny warm lights drifting over the koi pond and the bamboo groves. They glow brighter near the camera focus. */
export function Fireflies() {
  const { geometry, material, anchors, seeds } = useMemo(() => {
    const spots = [LAYOUT.pond, ...LAYOUT.bambooGroves]
    const count = spots.length * PER_SPOT
    const r = rng(2024)
    const anchors = new Float32Array(count * 3)
    const seeds = new Float32Array(count * 3)
    spots.forEach((s, si) => {
      for (let j = 0; j < PER_SPOT; j++) {
        // Interleave spots so low particleShare() keeps fireflies over both the pond and every bamboo grove
        const i = j * spots.length + si
        const a = r() * Math.PI * 2
        const rad = 0.8 + r() * 2.2
        anchors[i * 3] = s.x + Math.cos(a) * rad
        anchors[i * 3 + 1] = 0.6 + r() * 1.6
        anchors[i * 3 + 2] = s.z + Math.sin(a) * rad
        seeds[i * 3] = r() * 6.28
        seeds[i * 3 + 1] = 0.3 + r() * 0.5
        seeds[i * 3 + 2] = 0.4 + r() * 0.8
      }
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    const material = new THREE.PointsMaterial({
      size: 5,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geometry, material, anchors, seeds }
  }, [])

  const base = useMemo(() => new THREE.Color(P.goldLight), [])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute
    const col = geometry.getAttribute('color') as THREE.BufferAttribute
    const { x: px, z: pz } = useWorld.getState().focus
    const n = anchors.length / 3
    const drawn = Math.floor(n * particleShare())
    for (let i = 0; i < drawn; i++) {
      const ph = seeds[i * 3] as number
      const sp = seeds[i * 3 + 1] as number
      const wob = seeds[i * 3 + 2] as number
      const ax = anchors[i * 3] as number
      const az = anchors[i * 3 + 2] as number
      pos.setXYZ(
        i,
        ax + Math.sin(t * sp + ph) * wob,
        (anchors[i * 3 + 1] as number) + Math.sin(t * sp * 1.7 + ph * 2) * 0.25,
        az + Math.cos(t * sp * 0.8 + ph) * wob,
      )
      const near = 1 - Math.min(1, Math.hypot(px - ax, pz - az) / 9)
      const blink = 0.5 + 0.5 * Math.sin(t * (0.8 + sp) + ph * 3)
      const k = (0.25 + 0.75 * blink) * (0.45 + 0.55 * near) * 2
      col.setXYZ(i, base.r * k, base.g * k, base.b * k)
    }
    pos.needsUpdate = true
    col.needsUpdate = true
    if (geometry.drawRange.count !== drawn) geometry.setDrawRange(0, drawn)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
