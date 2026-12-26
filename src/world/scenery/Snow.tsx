import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { motion } from '../core/motion'
import { particleShare } from '../core/quality'
import { useRabbit } from '../core/rabbit'
import { sectionDef, type Bounds } from '../core/sections'
import { gust, weatherAt } from '../core/wind'
import { rng } from './util'

/** Flakes over the whole case; a section gets its share by area, so the snowfall looks equally dense everywhere. */
const COUNT = 3000
/** On the overview the houses are no bigger than a flake: fewer and smaller there, or they bury the models. */
const HUB_SHARE = 0.35
const HUB_SIZE = 3.5
/** The whole case, stopping 1 m short of its near and far edge so no flake (swaying up to ~0.5 m) leaves the glass. */
const CASE: Bounds = { minX: -46, maxX: 46, minZ: LAYOUT.diorama.minZ + 1, maxZ: LAYOUT.diorama.maxZ - 1 }
const area = (b: Bounds) => (b.maxX - b.minX) * (b.maxZ - b.minZ)
/** Where flakes start (m), well under LAYOUT.diorama.glassTop; higher in the grove, so it snows on the top of the great tree too. */
const TOP = 14
const GROVE_TOP = LAYOUT.grove.tree.height + 4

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
 * Gentle falling snow over the active section (the whole case on the hub). Flake motion runs in the vertex shader (fall, sway and wind drift are pure
 * functions of time), so the CPU only updates four uniforms per frame.
 * The stock PointsMaterial is kept (patched with onBeforeCompile) so fog, the sprite map and sizing still work.
 */
export function Snow() {
  const section = useRabbit((s) => s.section)
  const b: Bounds = sectionDef(section) ?? CASE
  const top = section === 'grove' ? GROVE_TOP : TOP
  const hub = section === ''
  const count = Math.round(((COUNT * area(b) * top) / (area(CASE) * TOP)) * (hub ? HUB_SHARE : 1))
  const { geometry, material, uniforms } = useMemo(() => {
    const spanX = (b.maxX - b.minX).toFixed(1)
    const r = rng(99)
    const pos = new Float32Array(count * 3)
    // per flake: fall speed, sway phase, sway amplitude
    const drift = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = b.minX + r() * (b.maxX - b.minX)
      pos[i * 3 + 1] = r() * top
      pos[i * 3 + 2] = b.minZ + r() * (b.maxZ - b.minZ)
      drift[i * 3] = 0.3 + r() * 0.35
      drift[i * 3 + 1] = r() * Math.PI * 2
      drift[i * 3 + 2] = 0.2 + r() * 0.4
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('aDrift', new THREE.BufferAttribute(drift, 3))
    const uniforms = {
      uTime: { value: 0 },
      uFall: { value: 0 }, // accumulated vertical fall distance so speed changes stay smooth
      uWind: { value: 0 }, // accumulated wind drift in metres
      uSway: { value: 1 }, // phase wind + 2 * gust: gusts widen the sway
      uCalm: { value: 1 }, // 1, or lower with reduced motion
    }
    const material = new THREE.PointsMaterial({
      map: makeFlakeTexture(),
      color: P.snow,
      size: hub ? HUB_SIZE : 6,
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
uniform float uTime, uFall, uWind, uSway, uCalm;`,
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = position;
transformed.y = mod(position.y - aDrift.x * uFall, ${top.toFixed(1)});
float sway = -cos(uTime * 0.6 + aDrift.y) / 0.6 * aDrift.z * 0.5 * uSway * uCalm;
transformed.x = mod(position.x + sway + uWind - (${b.minX.toFixed(1)}), ${spanX}) + (${b.minX.toFixed(1)});`,
        )
    }
    // the bounds are baked into the shader text, so each area needs its own program
    material.customProgramCacheKey = () => `snow-${b.minX}-${spanX}-${top}`
    return { geometry, material, uniforms }
  }, [b, count, top, hub])

  const u = useRef(uniforms)
  useEffect(() => {
    u.current = uniforms
  }, [uniforms])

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
    const w = weatherAt(t)
    const dt = Math.min(delta, 0.05)
    const calm = motion.reduced ? 0.5 : 1
    u.current.uTime.value = t
    u.current.uFall.value += (0.75 + w.snowRate * 0.35) * calm * dt
    u.current.uWind.value += g * (2.0 + w.windScale * 0.8) * dt
    u.current.uSway.value = 0.85 + w.windScale * 0.25 + 2 * g
    u.current.uCalm.value = calm
    const density = Math.min(1, Math.max(0.2, w.snowRate / 1.35))
    const n = Math.floor(count * particleShare() * density)
    if (geometry.drawRange.count !== n) geometry.setDrawRange(0, n)
  })

  return (
    <>
      <points geometry={geometry} material={material} frustumCulled={false} />
      {(section === '' || section === 'hall') && <HallwayGust map={material.map} />}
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
    const w = weatherAt(t)
    u.current.uTime.value = t
    u.current.uTravel.value += (2 + g * 14) * Math.min(delta, 0.05)
    // only visible while the swell is strong, scaled by current snowfall rate
    const share = particleShare() * Math.min(1, Math.max(0.25, w.snowRate / 1.2))
    const n = g > 0.25 ? Math.floor(GUST_COUNT * share * Math.min(1, (g - 0.25) * 3)) : 0
    if (geometry.drawRange.count !== n) geometry.setDrawRange(0, n)
  })
  return <points geometry={geometry} material={material} frustumCulled={false} visible />
}
