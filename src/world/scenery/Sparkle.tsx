import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { PARTICLE_SHARE, quality } from '../core/quality'
import { rng } from './util'

const COUNT = 220
const TIME = { value: 0 }

const VERT = /* glsl */ `
  attribute float aPhase;
  uniform float uTime;
  varying float vTw;
  void main() {
    // sparse, sharp twinkle: most of the time the point is invisible
    float s = max(0.0, sin(uTime * 2.4 + aPhase));
    vTw = pow(s, 14.0);
    gl_PointSize = 3.0 + 9.0 * vTw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const FRAG = /* glsl */ `
  varying float vTw;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    float a = (1.0 - smoothstep(0.0, 1.0, d)) * vTw;
    if (a < 0.02) discard;
    // above 1.0 so the bloom pass picks it up
    gl_FragColor = vec4(vec3(2.4, 2.4, 2.8) * a, a);
  }
`

/** Tiny glints on the ground snow, clustered near lamps where the light would catch the crystals. */
export function Sparkle() {
  const { geometry, material } = useMemo(() => {
    const r = rng(2024)
    const spots = [...LAYOUT.hallwayLamps, ...LAYOUT.streetLamps]
    const pos = new Float32Array(COUNT * 3)
    const phase = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      const s = spots[Math.floor(r() * spots.length)]
      if (!s) continue
      const a = r() * Math.PI * 2
      const d = 0.4 + r() * 3
      pos[i * 3] = s.x + Math.cos(a) * d
      pos[i * 3 + 1] = 0.05 + r() * 0.25
      pos[i * 3 + 2] = s.z + Math.sin(a) * d
      phase[i] = r() * 6.283
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: TIME },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geometry, material }
  }, [])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(({ clock }) => {
    TIME.value = clock.elapsedTime
    const n = Math.floor(COUNT * (PARTICLE_SHARE[quality.level] ?? 1))
    if (geometry.drawRange.count !== n) geometry.setDrawRange(0, n)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
