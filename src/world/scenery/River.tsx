import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const WATER_Y = -0.45
/** The river, embankment and railing span x -HALF..HALF (wider than the walkable area). */
const HALF = 60
const SPAN = HALF * 2

/** Wrap x into [-HALF, HALF] so glints drift across the visible river. */
const wrap = (v: number) => ((((v + HALF) % SPAN) + SPAN) % SPAN) - HALF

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

/** Water strip with a gently rippling surface, glints, stone embankment and railing. */
export function River() {
  const { z, width, length } = LAYOUT.river
  const embZ = LAYOUT.embankmentZ - 0.2

  const waterGeo = useMemo(() => new THREE.PlaneGeometry(length, width, 80, 8), [length, width])
  const waterRef = useRef<THREE.Mesh>(null)

  const railing = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    for (let x = -HALF + 0.5; x <= HALF - 0.5; x += 0.9) ms.push(xf(x, 0.9, embZ))
    return instanced(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 5), pencil(P.iron), ms)
  }, [embZ])

  const railGeo = useMemo(() => new THREE.BoxGeometry(SPAN, 0.05, 0.05), [])
  const wallGeo = useMemo(() => new THREE.BoxGeometry(SPAN, 1.4, 0.5), [])
  const copingGeo = useMemo(() => new THREE.BoxGeometry(SPAN + 0.2, 0.14, 0.72), [])

  useFrame(({ clock }) => {
    const geo = waterRef.current?.geometry
    if (!geo) return
    const t = clock.elapsedTime
    const attr = geo.getAttribute('position') as THREE.BufferAttribute
    // Plane is rotated flat, so local z is world up.
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i)
      const y = attr.getY(i)
      attr.setZ(i, Math.sin(x * 0.35 + t * 1.1) * 0.03 + Math.cos(y * 0.9 + t * 0.8) * 0.02)
    }
    attr.needsUpdate = true
    geo.computeVertexNormals()
  })

  return (
    <group>
      <mesh ref={waterRef} geometry={waterGeo} material={pencil(P.water, { emissive: P.waterLight, emissiveIntensity: 0.18 })} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, z]} receiveShadow />
      <Glints color={P.goldLight} count={18} seed={314} z={z} />
      <Glints color={P.coolLight} count={18} seed={315} z={z} />

      {/* Embankment wall, coping and railing */}
      <mesh geometry={wallGeo} material={pencil(P.stoneShade)} position={[0, -0.2, LAYOUT.embankmentZ - 0.2]} castShadow receiveShadow />
      <mesh geometry={copingGeo} material={pencil(P.stone)} position={[0, 0.57, LAYOUT.embankmentZ - 0.2]} castShadow />
      <primitive object={railing} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.3, embZ]} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.0, embZ]} />
    </group>
  )
}
