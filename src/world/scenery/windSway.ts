import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { applyGlowLevel, applyPencilSurface, pencilKind } from '../core/materials'
import { motion } from '../core/motion'
import { gust } from '../core/wind'

export interface WindUniforms {
  uTime: { value: number }
  uWind: { value: number }
}

const SHARED: WindUniforms = {
  uTime: { value: 0 },
  uWind: { value: 0.04 },
}

let lastUpdatedFrame = -1

/**
 * Keeps the shared wind uniforms in sync with `gust(t)`. Safe to call from multiple components:
 * only the first call per frame updates the values.
 */
export function useWindUniforms(): WindUniforms {
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (lastUpdatedFrame === t) return
    lastUpdatedFrame = t
    const calm = motion.reduced ? 0.25 : 1
    SHARED.uTime.value = t
    SHARED.uWind.value = (0.04 + gust(t) * 0.11) * calm
  })
  return SHARED
}

export interface SwayOpts {
  /** Height scale for ground-rooted objects (sway grows with y^2), or negative for hanging objects (sway grows downward). */
  heightScale?: number
  /** Spatial frequency of the wind wave. */
  freq?: number
  /** Sway amplitude multiplier. */
  amp?: number
  /** Whether the material is rendered with InstancedMesh. */
  instanced?: boolean
}

/**
 * Clones `base` and injects GPU vertex wind sway driven by the shared `gust(t)` uniforms.
 * Caller should dispose the returned material on unmount.
 */
export function withWindSway<T extends THREE.Material>(base: T, opts: SwayOpts = {}): T {
  const { heightScale = 3.6, freq = 2.1, amp = 1.0, instanced = true } = opts
  const mat = base.clone() as T
  const hanging = heightScale < 0
  const span = Math.abs(heightScale)
  const kind = pencilKind(base)
  mat.onBeforeCompile = (shader) => {
    if (kind) applyPencilSurface(shader, kind)
    if (base.userData.glowLevel) applyGlowLevel(shader)
    Object.assign(shader.uniforms, SHARED)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime, uWind;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 pcWp = ${instanced ? 'instanceMatrix * vec4(transformed, 1.0)' : 'modelMatrix * vec4(transformed, 1.0)'};
float pcH = ${
          hanging
            ? `clamp((0.2 - transformed.y) / ${span.toFixed(2)}, 0.0, 1.0)`
            : `clamp(transformed.y / ${span.toFixed(2)}, 0.0, 1.0)`
        };
float pcSway = sin(uTime * ${freq.toFixed(2)} + pcWp.x * 0.55 + pcWp.z * 0.45) * uWind * (pcH * pcH) * ${amp.toFixed(2)};
transformed.x += pcSway;
transformed.z += pcSway * 0.45;`,
      )
  }
  mat.customProgramCacheKey = () => `wind_${kind ?? 'none'}${base.userData.glowLevel ? 'g' : ''}_${heightScale}_${freq}_${amp}_${instanced ? 1 : 0}`
  return mat
}
