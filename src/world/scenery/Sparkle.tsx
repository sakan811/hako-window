import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { particleShare } from '../core/quality'
import { inBounds, type Bounds } from '../core/sections'
import { rng } from './util'

/** Ground glints round each lamp, and frost glints on the glass roof. */
const PER_LAMP = 8
const HALL_COUNT = 48
/** Furthest a glint lands from its lamp. */
const REACH = 3.4
const TIME = { value: 0 }

// Matches MarketHall.tsx barrel-vault geometry
const HALL_BASE_Y = 3.5
const HALL_APEX_Y = 5.5

const VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aFrost;
  uniform float uTime;
  varying float vTw;
  varying float vFrost;
  void main() {
    // sparse, sharp twinkle: most of the time the point is invisible
    float freq = mix(2.4, 1.9, aFrost);
    float s = max(0.0, sin(uTime * freq + aPhase));
    vTw = pow(s, mix(14.0, 18.0, aFrost));
    vFrost = aFrost;
    gl_PointSize = mix(3.0 + 9.0 * vTw, 2.5 + 7.5 * vTw, aFrost);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const FRAG = /* glsl */ `
  varying float vTw;
  varying float vFrost;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    float a = (1.0 - smoothstep(0.0, 1.0, d)) * vTw;
    if (a < 0.02) discard;
    // above 1.0 so the bloom pass picks it up; frost glints on the glass hall lean slightly icy
    vec3 col = mix(vec3(2.4, 2.4, 2.8), vec3(2.1, 2.5, 3.0), vFrost);
    gl_FragColor = vec4(col * a, a);
  }
`

/** Tiny glints on the ground snow near the lamps inside `bounds`, plus subtle frost glints on the glass market hall roof if it is there. */
export function Sparkle({ bounds }: { bounds?: Bounds }) {
  const { geometry, material, count } = useMemo(() => {
    const r = rng(2024)
    const spots = [...LAYOUT.hallwayLamps, ...LAYOUT.streetLamps].filter((l) => inBounds(bounds, l.x, l.z))
    const hall = LAYOUT.marketHall
    const hallCount = inBounds(bounds, hall.x, hall.z) ? HALL_COUNT : 0
    const count = spots.length * PER_LAMP + hallCount
    const halfW = hall.width / 2
    const halfD = hall.depth / 2
    const arcR = (halfW * halfW + (HALL_APEX_Y - HALL_BASE_Y) ** 2) / (2 * (HALL_APEX_Y - HALL_BASE_Y))
    const arcCy = HALL_APEX_Y - arcR

    const pos = new Float32Array(count * 3)
    const phase = new Float32Array(count)
    const frost = new Float32Array(count)

    let hallPlaced = 0
    for (let i = 0; i < count; i++) {
      // Interleave hall roof frost glints evenly so quality scaling keeps both ground and roof glints proportional
      const isHall = hallPlaced < hallCount && (i % Math.floor(count / hallCount) === 0 || count - i <= hallCount - hallPlaced)
      if (isHall) {
        const lx = (r() * 2 - 1) * (halfW - 0.3)
        const lz = (r() * 2 - 1) * (halfD - 0.25)
        const ly = arcCy + Math.sqrt(Math.max(0, arcR * arcR - lx * lx)) + 0.04
        pos[i * 3] = hall.x + lx
        pos[i * 3 + 1] = ly
        pos[i * 3 + 2] = hall.z + lz
        phase[i] = r() * 6.283
        frost[i] = 1
        hallPlaced++
      } else {
        const s = spots[Math.floor(r() * spots.length)]
        if (!s) continue
        const a = r() * Math.PI * 2
        const d = 0.4 + r() * (REACH - 0.4)
        pos[i * 3] = s.x + Math.cos(a) * d
        pos[i * 3 + 1] = 0.05 + r() * 0.25
        pos[i * 3 + 2] = s.z + Math.sin(a) * d
        phase[i] = r() * 6.283
        frost[i] = 0
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    geometry.setAttribute('aFrost', new THREE.BufferAttribute(frost, 1))
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: TIME },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geometry, material, count }
  }, [bounds])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame(({ clock }) => {
    TIME.value = clock.elapsedTime
    const n = Math.floor(count * particleShare())
    if (geometry.drawRange.count !== n) geometry.setDrawRange(0, n)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
