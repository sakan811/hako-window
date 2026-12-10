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

  const bollards = useMemo(() => {
    const bz = embZ - 0.24 // water-side edge of the stone coping (coping spans embZ ± 0.36, top at y = 0.64)
    const baseMs: THREE.Matrix4[] = []
    const postMs: THREE.Matrix4[] = []
    const capMs: THREE.Matrix4[] = []
    const hornMs: THREE.Matrix4[] = []
    const ropeMs: THREE.Matrix4[] = []
    const snowMs: THREE.Matrix4[] = []
    for (const bx of LAYOUT.river.bollards) {
      baseMs.push(xf(bx, 0.67, bz))
      postMs.push(xf(bx, 0.84, bz))
      capMs.push(xf(bx, 1.02, bz))
      hornMs.push(xf(bx, 0.94, bz, { rz: Math.PI / 2 }))
      ropeMs.push(xf(bx, 0.76, bz))
      snowMs.push(xf(bx, 1.065, bz))
    }
    return [
      instanced(new THREE.CylinderGeometry(0.11, 0.125, 0.06, 8), pencil(P.clayDeep), baseMs),
      instanced(new THREE.CylinderGeometry(0.075, 0.085, 0.3, 8), pencil(P.iron), postMs),
      instanced(new THREE.CylinderGeometry(0.105, 0.095, 0.06, 8), pencil(P.iron), capMs),
      instanced(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 6), pencil(P.clayDeep), hornMs),
      instanced(new THREE.CylinderGeometry(0.095, 0.095, 0.07, 8), pencil(P.kraft), ropeMs),
      instanced(new THREE.CylinderGeometry(0.085, 0.105, 0.035, 8), pencil(P.snow, { kind: 'snow' }), snowMs),
    ]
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
      {bollards.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.3, embZ]} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.0, embZ]} />
      <LanternBarge />
    </group>
  )
}

/**
 * Slow-drifting miniature lantern barge gliding along a stadium loop inside the display case:
 * eastbound along the south channel, turning smoothly under the bridge deck at +turnX,
 * westbound along the north channel, and returning under the bridge deck at -turnX.
 */
function LanternBarge() {
  const boatRef = useRef<THREE.Group>(null)
  const wakeRefs = useRef<(THREE.Mesh | null)[]>([])

  const geos = useMemo(
    () => ({
      hull: new THREE.BoxGeometry(2.0, 0.28, 0.82),
      bow: new THREE.CylinderGeometry(0.41, 0.34, 0.28, 6),
      deck: new THREE.BoxGeometry(1.9, 0.04, 0.72),
      gunwaleL: new THREE.BoxGeometry(2.05, 0.06, 0.06),
      cabin: new THREE.BoxGeometry(0.95, 0.3, 0.62),
      cabinRoof: new THREE.BoxGeometry(1.04, 0.06, 0.7),
      cabinSnow: new THREE.BoxGeometry(0.92, 0.035, 0.58),
      winSide: new THREE.BoxGeometry(0.24, 0.14, 0.04),
      pole: new THREE.CylinderGeometry(0.018, 0.02, 0.48, 6),
      arm: new THREE.BoxGeometry(0.18, 0.022, 0.022),
      lantern: new THREE.CylinderGeometry(0.085, 0.075, 0.17, 8),
      lanternCap: new THREE.CylinderGeometry(0.065, 0.08, 0.03, 8),
      wake: new THREE.RingGeometry(0.28, 0.38, 18).rotateX(-Math.PI / 2),
    }),
    [],
  )

  const wakeMats = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new THREE.MeshBasicMaterial({
            color: P.waterLight,
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
          }),
      ),
    [],
  )
  const wakeMatsRef = useRef(wakeMats)

  useEffect(
    () => () => {
      for (const g of Object.values(geos)) g.dispose()
      for (const m of wakeMats) m.dispose()
    },
    [geos, wakeMats],
  )

  useFrame(({ clock }) => {
    const boat = boatRef.current
    if (!boat) return
    const { southZ, northZ, turnX, speed } = LAYOUT.river.barge
    const midZ = (southZ + northZ) / 2
    const radius = Math.abs(southZ - northZ) / 2
    const straight = turnX * 2
    const arc = Math.PI * radius
    const perimeter = 2 * straight + 2 * arc

    const calm = motion.reduced ? 0.25 : 1
    const t = clock.elapsedTime
    // Start near the centre of the south channel so the barge is visible right away
    const dist = (((t * speed * calm + straight * 0.45) % perimeter) + perimeter) % perimeter

    let x = 0
    let z: number = southZ
    let heading = 0 // 0 = +x

    if (dist < straight) {
      // Eastbound along south channel
      x = -turnX + dist
      z = southZ
      heading = 0
    } else if (dist < straight + arc) {
      // East U-turn under bridge deck (south -> north)
      const a = ((dist - straight) / arc) * Math.PI
      x = turnX + Math.sin(a) * radius
      z = midZ + Math.cos(a) * radius
      heading = a
    } else if (dist < 2 * straight + arc) {
      // Westbound along north channel
      x = turnX - (dist - straight - arc)
      z = northZ
      heading = Math.PI
    } else {
      // West U-turn under bridge deck (north -> south)
      const a = ((dist - 2 * straight - arc) / arc) * Math.PI
      x = -turnX - Math.sin(a) * radius
      z = midZ - Math.cos(a) * radius
      heading = Math.PI + a
    }

    const bob = Math.sin(t * 1.4) * 0.018 * calm
    boat.position.set(x, WATER_Y + 0.08 + bob, z)
    boat.rotation.set(Math.sin(t * 1.1) * 0.025 * calm, heading, Math.cos(t * 0.9) * 0.015 * calm)

    // Trailing wake rings behind the stern (-x in boat local space), staggered in Y to avoid z-fighting
    for (let i = 0; i < 3; i++) {
      const wm = wakeRefs.current[i]
      const mat = wakeMatsRef.current[i]
      if (!wm || !mat) continue
      const phase = (t * 0.55 * calm + i / 3) % 1
      const sc = 0.75 + phase * 1.65
      wm.position.set(-1.35 - phase * 1.35, -0.045 + i * 0.013, 0)
      wm.scale.set(sc * 1.3, 1, sc * 0.85)
      mat.opacity = Math.sin(phase * Math.PI) * 0.36
    }
  })

  return (
    <group ref={boatRef} position={[0, WATER_Y + 0.08, LAYOUT.river.barge.southZ]}>
      {/* timber hull + rounded bow & stern */}
      <mesh geometry={geos.hull} material={pencil(P.clay)} position={[0, 0.04, 0]} castShadow receiveShadow />
      <mesh geometry={geos.bow} material={pencil(P.clay)} position={[1.0, 0.04, 0]} scale={[1.1, 1, 1]} castShadow />
      <mesh geometry={geos.bow} material={pencil(P.clay)} position={[-1.0, 0.04, 0]} scale={[0.9, 1, 1]} castShadow />
      <mesh geometry={geos.deck} material={pencil(P.wood)} position={[0, 0.19, 0]} receiveShadow />
      <mesh geometry={geos.gunwaleL} material={pencil(P.woodDark)} position={[0, 0.21, 0.39]} />
      <mesh geometry={geos.gunwaleL} material={pencil(P.woodDark)} position={[0, 0.21, -0.39]} />

      {/* low timber cabin with snow-dusted roof and warm glowing windows */}
      <mesh geometry={geos.cabin} material={pencil(P.wood)} position={[-0.22, 0.35, 0]} castShadow />
      <mesh geometry={geos.cabinRoof} material={pencil(P.clayDeep)} position={[-0.22, 0.52, 0]} castShadow />
      <mesh geometry={geos.cabinSnow} material={pencil(P.snow, { kind: 'snow' })} position={[-0.22, 0.565, 0]} />
      {[-0.45, 0.0].map((wx) =>
        [-0.31, 0.31].map((wz) => (
          <mesh key={`${wx}_${wz}`} geometry={geos.winSide} material={glow(P.warmLight, 1.7)} position={[wx, 0.36, wz]} />
        )),
      )}

      {/* bow lantern post with warm glowing paper/brass lantern (max y <= 0.68 above WATER_Y -> clears bridge deck) */}
      <mesh geometry={geos.pole} material={pencil(P.iron)} position={[0.95, 0.42, 0]} castShadow />
      <mesh geometry={geos.arm} material={pencil(P.iron)} position={[1.04, 0.65, 0]} />
      <mesh geometry={geos.lantern} material={glow(P.tangerine, 2.4)} position={[1.11, 0.54, 0]} />
      <mesh geometry={geos.lanternCap} material={pencil(P.iron)} position={[1.11, 0.63, 0]} />
      <mesh geometry={geos.lanternCap} material={pencil(P.iron)} position={[1.11, 0.45, 0]} />

      {/* subtle trailing wake rings */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            wakeRefs.current[i] = el
          }}
          geometry={geos.wake}
          material={wakeMats[i]}
          position={[-1.5 - i * 0.4, -0.045 + i * 0.013, 0]}
        />
      ))}
    </group>
  )
}
