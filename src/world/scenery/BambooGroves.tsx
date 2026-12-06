import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { applyPencilSurface, pencil, type PencilKind } from '../core/materials'
import { gust } from '../core/wind'
import { Collide } from '../props/parts'
import { instanced, rng, xf } from './util'

const STALKS_PER_GROVE = 14

function makeWindMat(
  baseColor: string,
  uniforms: { uTime: { value: number }; uWind: { value: number } },
  isStalk: boolean,
  kind: PencilKind,
): THREE.MeshToonMaterial {
  const mat = pencil(baseColor, { kind }).clone()
  mat.onBeforeCompile = (shader) => {
    applyPencilSurface(shader, kind)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime, uWind;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 pcWp = instanceMatrix * vec4(transformed, 1.0);
float pcH = ${isStalk ? 'clamp(transformed.y + 0.5, 0.0, 1.0)' : 'clamp(pcWp.y / 4.5, 0.0, 1.0)'};
float pcSway = sin(uTime * 1.9 + pcWp.x * 0.7 + pcWp.z * 0.5) * uWind * (pcH * pcH);
transformed.x += pcSway;
transformed.z += pcSway * 0.45;`,
      )
  }
  // The shader text depends on isStalk and kind, which onBeforeCompile.toString() cannot see.
  mat.customProgramCacheKey = () => `bamboo_${isStalk ? 1 : 0}_${kind}`
  return mat
}

/** Clusters of bamboo wearing a little snow; instanced stalks, leaf tufts and snow caps. One collider per grove. */
export function BambooGroves() {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uWind: { value: 0.05 } }), [])
  const u = useRef(uniforms)

  const { stalks, tufts, snow, mats } = useMemo(() => {
    const r = rng(2024)
    const stalkMs: THREE.Matrix4[] = []
    const stalkCols: string[] = []
    const tuftMs: THREE.Matrix4[] = []
    const snowMs: THREE.Matrix4[] = []
    for (const g of LAYOUT.bambooGroves) {
      for (let i = 0; i < STALKS_PER_GROVE; i++) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * g.r
        const px = g.x + Math.cos(a) * d
        const pz = g.z + Math.sin(a) * d
        const h = 3.2 + r() * 2.3
        const lean = (r() - 0.5) * 0.12
        stalkMs.push(xf(px, h / 2, pz, { sy: h, rz: lean, rx: (r() - 0.5) * 0.1 }))
        stalkCols.push(r() < 0.5 ? P.bamboo : P.pineLight)
        tuftMs.push(xf(px + lean * -h * 0.5, h - 0.35, pz, { sx: 1 + r() * 0.5, sy: 0.9, sz: 1 + r() * 0.5, ry: r() * Math.PI }))
        snowMs.push(xf(px + lean * -h * 0.5, h - 0.05, pz, { sx: 0.9, sz: 0.9 }))
      }
    }
    const stalkMat = makeWindMat(P.white, uniforms, true, 'default')
    const tuftMat = makeWindMat(P.pineLight, uniforms, false, 'foliage')
    const snowMat = makeWindMat(P.snow, uniforms, false, 'snow')
    return {
      stalks: instanced(new THREE.CylinderGeometry(0.045, 0.06, 1, 6), stalkMat, stalkMs, stalkCols),
      tufts: instanced(new THREE.IcosahedronGeometry(0.42, 0).scale(1, 0.55, 1), tuftMat, tuftMs),
      snow: instanced(new THREE.SphereGeometry(0.3, 6, 4).scale(1, 0.3, 1), snowMat, snowMs),
      mats: [stalkMat, tuftMat, snowMat],
    }
  }, [uniforms])

  useEffect(() => {
    return () => {
      stalks.geometry.dispose()
      tufts.geometry.dispose()
      snow.geometry.dispose()
      mats.forEach((m) => m.dispose())
    }
  }, [stalks, tufts, snow, mats])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const calm = motion.reduced ? 0.25 : 1
    u.current.uTime.value = t
    u.current.uWind.value = (0.04 + gust(t) * 0.09) * calm
  })

  return (
    <group>
      <primitive object={stalks} />
      <primitive object={tufts} />
      <primitive object={snow} />
      {LAYOUT.bambooGroves.map((g, i) => (
        <Collide key={i} x={g.x} z={g.z} r={g.r * 0.85} />
      ))}
    </group>
  )
}
