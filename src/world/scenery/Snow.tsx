import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { motion } from '../core/motion'
import { PARTICLE_SHARE, quality } from '../core/quality'
import { useWorld } from '../core/store'
import { gust } from '../core/wind'
import { rng } from './util'

const COUNT = 1500
const HALF_X = 46 // inside the case (LAYOUT.diorama x ±56)
const Z0 = -20
// stop 1 m short of the case's near edge so no flake (pushed up to 0.9 m by the player stir) leaves the glass
const Z_SPAN = LAYOUT.diorama.maxZ - 1 - Z0
const TOP = 14 // well under LAYOUT.diorama.glassTop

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

/**
 * Gentle falling snow over the map. Flake motion runs in the vertex shader (fall, sway, wind drift and the
 * stir around the player are pure functions of time), so the CPU only updates four uniforms per frame.
 * The stock PointsMaterial is kept (patched with onBeforeCompile) so fog, the sprite map and sizing still work.
 */
export function Snow() {
  const { geometry, material, uniforms } = useMemo(() => {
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
    geometry.setAttribute('aDrift', new THREE.BufferAttribute(drift, 3))
    const uniforms = {
      uTime: { value: 0 },
      uWind: { value: 0 }, // accumulated wind drift in metres
      uSway: { value: 1 }, // 1 + 2 * gust: gusts widen the sway
      uCalm: { value: 1 }, // 1, or lower with reduced motion
      uPlayer: { value: new THREE.Vector2() },
    }
    const material = new THREE.PointsMaterial({
      map: makeFlakeTexture(),
      color: P.snow,
      size: 6,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
    })
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute vec3 aDrift;
uniform float uTime, uWind, uSway, uCalm;
uniform vec2 uPlayer;`,
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = position;
float fall = aDrift.x * uCalm;
transformed.y = mod(position.y - fall * uTime, ${TOP.toFixed(1)});
float sway = -cos(uTime * 0.6 + aDrift.y) / 0.6 * aDrift.z * 0.5 * uSway * uCalm;
transformed.x = mod(position.x + sway + uWind + ${HALF_X.toFixed(1)}, ${(2 * HALF_X).toFixed(1)}) - ${HALF_X.toFixed(1)};
// near the ground, flakes are swept aside as if the walker stirs the air (stateless, so nothing accumulates)
if (transformed.y < 3.0) {
  vec2 d = transformed.xz - uPlayer;
  float dist = length(d);
  if (dist < 1.5 && dist > 0.01) transformed.xz += d / dist * (1.0 - dist / 1.5) * 0.9;
}`,
        )
    }
    return { geometry, material, uniforms }
  }, [])

  const u = useRef(uniforms)

  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
      geometry.dispose()
    },
    [geometry, material],
  )

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const g = gust(t)
    const dt = Math.min(delta, 0.05)
    const { x, z } = useWorld.getState().player
    u.current.uTime.value = t
    u.current.uWind.value += g * 2.5 * dt
    u.current.uSway.value = 1 + 2 * g
    u.current.uCalm.value = motion.reduced ? 0.5 : 1
    u.current.uPlayer.value.set(x, z)
    const n = Math.floor(COUNT * (PARTICLE_SHARE[quality.level] ?? 1))
    if (geometry.drawRange.count !== n) geometry.setDrawRange(0, n)
  })

  return (
    <>
      <points geometry={geometry} material={material} frustumCulled={false} />
      <HallwayGust map={material.map} />
    </>
  )
}

const GUST_COUNT = 140
const HALL_Z0 = LAYOUT.hallway.minZ
const HALL_LEN = LAYOUT.hallway.maxZ - LAYOUT.hallway.minZ

/** When a wind swell peaks, a ribbon of flakes sweeps south along the hallway in a loose spiral. */
function HallwayGust({ map }: { map: THREE.Texture | null }) {
  const { geometry, material, uniforms } = useMemo(() => {
    const r = rng(31)
    const pos = new Float32Array(GUST_COUNT * 3)
    const seed = new Float32Array(GUST_COUNT * 3)
    for (let i = 0; i < GUST_COUNT; i++) {
      pos[i * 3] = (r() * 2 - 1) * 3
      pos[i * 3 + 1] = 0.3 + r() * 2.2
      pos[i * 3 + 2] = r() * HALL_LEN
      seed[i * 3] = r() * 6.28
      seed[i * 3 + 1] = 0.6 + r() * 0.8
      seed[i * 3 + 2] = 0.5 + r() * 1.0
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))
    const uniforms = { uTime: { value: 0 }, uTravel: { value: 0 } }
    const material = new THREE.PointsMaterial({
      map,
      color: P.snow,
      size: 5,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
    })
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 aSeed;\nuniform float uTime, uTravel;`)
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = position;
float zz = mod(position.z + uTravel * aSeed.y, ${HALL_LEN.toFixed(1)});
transformed.z = ${HALL_Z0.toFixed(1)} + zz;
float ang = zz * 0.5 * aSeed.z + aSeed.x + uTime * 1.2;
transformed.x = position.x * 0.6 + sin(ang) * 1.1;
transformed.y = position.y + cos(ang) * 0.5 + 0.3;`,
        )
    }
    return { geometry, material, uniforms }
  }, [map])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  const u = useRef(uniforms)
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const g = gust(t)
    u.current.uTime.value = t
    u.current.uTravel.value += (2 + g * 14) * Math.min(delta, 0.05)
    // only visible while the swell is strong
    const share = PARTICLE_SHARE[quality.level] ?? 1
    const n = g > 0.25 ? Math.floor(GUST_COUNT * share * Math.min(1, (g - 0.25) * 3)) : 0
    if (geometry.drawRange.count !== n) geometry.setDrawRange(0, n)
  })
  return <points geometry={geometry} material={material} frustumCulled={false} visible />
}
