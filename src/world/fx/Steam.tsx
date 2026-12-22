import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { particleShare } from '../core/quality'
import { useRabbit } from '../core/rabbit'
import { inSection } from '../core/sections'
import { gust } from '../core/wind'
import { localToWorld } from '../props/parts'
import { rng } from '../scenery/util'

const PARTICLES_PER_EMITTER = 10

function makeSteamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}

/**
 * GPU-animated rising steam and chimney smoke wisps from hot food stalls, cocoa hut, and chimneys.
 * Motion and fade run in the vertex/fragment shaders so the CPU only updates two uniforms per frame.
 */
export function Steam() {
  const section = useRabbit((s) => s.section)
  const { geometry, material, texture, uniforms, totalCount } = useMemo(() => {
    const ay = LAYOUT.ashiyu
    const kb = LAYOUT.konbini
    const [kpx, kpz] = localToWorld(kb.x, kb.z, kb.rotY, -2.15, 1.5)
    const bc = LAYOUT.brazierCart
    const [bpx, bpz] = localToWorld(bc.x, bc.z, bc.rotY, 0.62, 0.2)
    const cn = LAYOUT.chestnutCart
    const [cdx, cdz] = localToWorld(cn.x, cn.z, cn.rotY, 0.45, 0)
    const iz = LAYOUT.flagshipIzakaya
    const [igx, igz] = localToWorld(iz.x, iz.z, iz.rotY, -1.75, -0.85)
    const all: Array<[number, number, number, number]> = [
      [LAYOUT.cocoaHut.x + 0.8, 3.9, LAYOUT.cocoaHut.z - 0.9, 1.2],
      [LAYOUT.warmingHut.x + 0.8, 2.5, LAYOUT.warmingHut.z - 0.5, 1.1],
      [LAYOUT.pub.x - 1.5, 7.1, LAYOUT.pub.z, 1.5],
      [LAYOUT.christmasHouse.x + 2.5, 5.4, LAYOUT.christmasHouse.z - 1.5, 1.5],
      [LAYOUT.imagawayakiCart.x, 1.45, LAYOUT.imagawayakiCart.z, 0.9],
      [LAYOUT.doubleDecker.x - 0.4, 2.0, LAYOUT.doubleDecker.z + 1.4, 0.9],
      [kpx, 1.25, kpz, 0.85], // konbini oden pot
      [bpx, 1.45, bpz, 0.85], // mulled wine pot
      [cdx, 1.35, cdz, 0.85], // chestnut roaster
      [igx, 1.3, igz, 0.9], // flagship izakaya grill
      ...([-0.7, 0, 0.7] as const).map((lx): [number, number, number, number] => {
        const [ax, az] = localToWorld(ay.x, ay.z, ay.rotY, lx, 0)
        return [ax, 0.48, az, 0.95]
      }),
      ...LAYOUT.yatai.map((y): [number, number, number, number] => [y.x, 1.35, y.z, y.kind === 'oden' ? 1.05 : 0.85]),
    ]

    // only what stands in the active section steams (everything on the hub)
    const emitters = section === '' ? all : all.filter(([ex, , ez]) => inSection(section, ex, ez))

    const totalCount = emitters.length * PARTICLES_PER_EMITTER
    const pos = new Float32Array(totalCount * 3)
    const seed = new Float32Array(totalCount * 3)
    const r = rng(707)

    emitters.forEach(([ex, ey, ez, scale], ei) => {
      for (let j = 0; j < PARTICLES_PER_EMITTER; j++) {
        const idx = ei * PARTICLES_PER_EMITTER + j
        pos[idx * 3] = ex + (r() - 0.5) * 0.18
        pos[idx * 3 + 1] = ey
        pos[idx * 3 + 2] = ez + (r() - 0.5) * 0.18
        seed[idx * 3] = j / PARTICLES_PER_EMITTER + r() * 0.08
        seed[idx * 3 + 1] = 0.75 + r() * 0.45
        seed[idx * 3 + 2] = scale * (0.8 + r() * 0.4)
      }
    })

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))

    const uniforms = {
      uTime: { value: 0 },
      uWind: { value: 0 },
    }

    const texture = makeSteamTexture()
    const material = new THREE.PointsMaterial({
      map: texture,
      color: P.cream,
      size: 16,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })

    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute vec3 aSeed;
uniform float uTime, uWind;
varying float vSteamAlpha;`,
        )
        .replace(
          '#include <begin_vertex>',
          `vec3 transformed = position;
float age = fract(uTime * 0.26 * aSeed.y + aSeed.x);
float pulse = 0.76 + 0.30 * sin(uTime * 0.85 + position.x * 0.7 + position.z * 0.5);
transformed.y += age * 2.1 * aSeed.z;
transformed.x += sin(age * 6.283 + aSeed.x * 12.0) * 0.14 * age + uWind * age;
transformed.z += cos(age * 5.0 + aSeed.x * 9.0) * 0.10 * age;
vSteamAlpha = sin(age * 3.14159) * 0.34 * pulse;`,
        )
        .replace(
          'gl_PointSize = size;',
          'gl_PointSize = size * (0.55 + fract(uTime * 0.26 * aSeed.y + aSeed.x) * 1.15) * aSeed.z * (0.88 + 0.16 * sin(uTime * 0.85 + position.x * 0.7 + position.z * 0.5));',
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying float vSteamAlpha;`,
        )
        .replace(
          'vec4 diffuseColor = vec4( diffuse, opacity );',
          'vec4 diffuseColor = vec4( diffuse, opacity * vSteamAlpha );',
        )
    }

    return { geometry, material, texture, uniforms, totalCount }
  }, [section])

  const u = useRef(uniforms)
  const geoRef = useRef(geometry)
  useEffect(() => {
    u.current = uniforms
    geoRef.current = geometry
  }, [uniforms, geometry])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
      texture.dispose()
    }
  }, [geometry, material, texture])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const calm = motion.reduced ? 0.3 : 1
    u.current.uTime.value = t * calm
    u.current.uWind.value = 0.25 + gust(t) * 0.95
    const target = Math.floor(totalCount * particleShare())
    if (geoRef.current.drawRange.count !== target) {
      geoRef.current.setDrawRange(0, target)
    }
    void dt
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
}
