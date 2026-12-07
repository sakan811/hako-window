import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const WATER_Y = -0.45
/** The river, embankment and railing span x -HALF..HALF (wider than the walkable area). */
const HALF = LAYOUT.river.length / 2
const SPAN = HALF * 2

/** Wrap x into [-HALF, HALF] so glints drift across the visible river. */
const wrap = (v: number) => ((((v + HALF) % SPAN) + SPAN) % SPAN) - HALF

const WATER_VERT = /* glsl */ `
uniform float uTime;
uniform float uCalm;
varying vec2 vUv;
varying vec3 vWorld;
#include <fog_pars_vertex>

void main() {
  vUv = uv;
  vec3 pos = position;
  float w = (sin(pos.x * 0.35 + uTime * 1.1) * 0.035 + cos(pos.y * 0.9 + uTime * 0.8) * 0.025) * uCalm;
  // damp the swell towards both banks so the surface never bobs against the stone
  float edge = smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.82, uv.y);
  pos.z += w * edge;
  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`

const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uDeepColor;
uniform vec3 uShallowColor;
uniform vec3 uFoamColor;
uniform vec3 uWarmGlow;
uniform float uBridgeX0;
uniform float uBridgeX1;
varying vec2 vUv;
varying vec3 vWorld;
#include <fog_pars_fragment>

float wHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float wNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x),
    mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  // Dual-scrolling stylized caustic ripples
  vec2 p1 = vWorld.xz * vec2(0.55, 0.85) + vec2(uTime * 0.14, uTime * 0.05);
  vec2 p2 = vWorld.xz * vec2(0.85, 0.55) - vec2(uTime * 0.09, -uTime * 0.07);
  float c1 = wNoise(p1);
  float c2 = wNoise(p2);
  float caustic = (c1 + c2) * 0.5;

  // Stepped toon bands for the colored-pencil water look
  float band1 = smoothstep(0.46, 0.52, caustic);
  float band2 = smoothstep(0.68, 0.73, caustic);
  vec3 col = mix(uDeepColor, uShallowColor, band1 * 0.65 + band2 * 0.35);

  // Crisp shoreline foam along both banks and around the bridge piers
  float edgeDist = min(vUv.y, 1.0 - vUv.y);
  float pierDist = min(abs(vWorld.x - uBridgeX0), abs(vWorld.x - uBridgeX1));
  float shoreMask = 1.0 - smoothstep(0.02, 0.11, edgeDist);
  float pierMask = (1.0 - smoothstep(0.45, 1.15, pierDist)) * smoothstep(0.05, 0.2, edgeDist);
  float foamNoise = wNoise(vWorld.xz * 1.4 + vec2(uTime * 0.25, 0.0));
  float foam = step(0.42, max(shoreMask, pierMask * 0.85) + foamNoise * 0.38 - 0.15);
  col = mix(col, uFoamColor, foam * 0.55);

  // Shimmering warm lantern & bridge reflection columns
  float bridgeRefl = exp(-pow(pierDist * 0.45, 2.0)) * (0.4 + 0.6 * sin(vWorld.z * 3.5 + uTime * 2.2 + c1 * 4.0));
  float lampGrid = exp(-pow((fract((vWorld.x + 3.0) / 8.0) - 0.5) * 4.2, 2.0));
  float southBank = smoothstep(0.35, 0.0, vUv.y);
  float warmShimmer = (bridgeRefl * 0.55 + lampGrid * southBank * 0.65) * smoothstep(0.35, 0.75, c1);
  col += uWarmGlow * warmShimmer * 0.28;

  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`

interface GlintSeed {
  x: number
  z: number
  speed: number
}

/** Small bright streaks that drift along the water. Positions are updated per frame via a ref. */
function Glints({ color, count, seed, z }: { color: string; count: number; seed: number; z: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const streakGeo = useMemo(() => new THREE.PlaneGeometry(1.4, 0.07).rotateX(-Math.PI / 2), [])
  const mat4 = useMemo(() => new THREE.Matrix4(), [])
  const material = glow(color, 0.9)
  const seeds = useMemo<GlintSeed[]>(() => {
    const r = rng(seed)
    return Array.from({ length: count }, () => ({
      x: r() * SPAN - HALF,
      z: z + (r() - 0.5) * 6,
      speed: 0.6 + r() * 0.8,
    }))
  }, [count, seed, z])

  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i]
      if (!s) continue
      mat4.makeTranslation(wrap(s.x + t * s.speed), WATER_Y + 0.08, s.z)
      mesh.setMatrixAt(i, mat4)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={ref} args={[streakGeo, material, count]} />
}

/** Water strip with GPU-animated toon waves, shoreline foam, reflections, glints, stone embankment and railing. */
export function River() {
  const { z, width, length } = LAYOUT.river
  const embZ = LAYOUT.embankmentZ - 0.2

  const waterGeo = useMemo(() => new THREE.PlaneGeometry(length, width, 80, 8), [length, width])
  const waterMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          ...THREE.UniformsLib.fog,
          uTime: { value: 0 },
          uCalm: { value: 1 },
          uDeepColor: { value: new THREE.Color(P.water) },
          uShallowColor: { value: new THREE.Color(P.waterLight) },
          uFoamColor: { value: new THREE.Color(P.snow) },
          uWarmGlow: { value: new THREE.Color(P.warmLight) },
          uBridgeX0: { value: LAYOUT.bridge.towerXs[0] },
          uBridgeX1: { value: LAYOUT.bridge.towerXs[1] },
        },
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        fog: true,
      }),
    [],
  )

  const railing = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    for (let x = -HALF + 0.5; x <= HALF - 0.5; x += 0.9) ms.push(xf(x, 0.9, embZ))
    return instanced(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 5), pencil(P.iron), ms)
  }, [embZ])

  const railGeo = useMemo(() => new THREE.BoxGeometry(SPAN, 0.05, 0.05), [])
  const wallGeo = useMemo(() => new THREE.BoxGeometry(SPAN, 1.4, 0.5), [])
  const slopeGeo = useMemo(() => new THREE.PlaneGeometry(SPAN, 1.67, 1, 1), [])
  const copingGeo = useMemo(() => new THREE.BoxGeometry(SPAN + 0.2, 0.14, 0.72), [])

  const uniformsRef = useRef(waterMat.uniforms)

  useEffect(
    () => () => {
      waterGeo.dispose()
      waterMat.dispose()
      railGeo.dispose()
      wallGeo.dispose()
      copingGeo.dispose()
      slopeGeo.dispose()
    },
    [waterGeo, waterMat, railGeo, wallGeo, copingGeo, slopeGeo],
  )

  useFrame(({ clock }) => {
    uniformsRef.current.uTime!.value = clock.elapsedTime
    uniformsRef.current.uCalm!.value = motion.reduced ? 0.25 : 1
  })

  return (
    <group>
      <mesh geometry={waterGeo} material={waterMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, z]} />
      <Glints color={P.goldLight} count={18} seed={314} z={z} />
      <Glints color={P.coolLight} count={18} seed={315} z={z} />

      {/* Embankment wall, coping and railing */}
      <mesh geometry={wallGeo} material={pencil(P.stoneShade)} position={[0, -0.2, LAYOUT.embankmentZ - 0.2]} castShadow receiveShadow />
      <mesh geometry={copingGeo} material={pencil(P.stone)} position={[0, 0.57, LAYOUT.embankmentZ - 0.2]} castShadow />
      {/* Far bank: the grass shelves down into the water instead of ending in a vertical cliff */}
      <mesh
        geometry={slopeGeo}
        material={pencil(P.grassDark)}
        rotation={[-Math.PI / 2 + Math.atan2(-WATER_Y + 0.02, 1.6), 0, 0]}
        position={[0, WATER_Y / 2, z - width / 2 + 0.5 + 0.8]}
        receiveShadow
      />
      <primitive object={railing} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.3, embZ]} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.0, embZ]} />
    </group>
  )
}
