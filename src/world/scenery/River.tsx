import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const WATER_Y = -0.45

/** Wrap x into [-20, 20] so glints drift across the visible river. */
const wrap = (v: number) => ((((v + 20) % 40) + 40) % 40) - 20

/** Water strip with a gently rippling surface, glints, stone embankment and railing. */
export function River() {
  const { z, width, length } = LAYOUT.river
  const embZ = LAYOUT.embankmentZ - 0.2

  const waterGeo = useMemo(() => new THREE.PlaneGeometry(length, width, 80, 8), [length, width])
  const streakGeo = useMemo(() => new THREE.PlaneGeometry(1.4, 0.07).rotateX(-Math.PI / 2), [])

  const streakSets = useMemo(() => {
    const r = rng(314)
    const make = (n: number, color: string) => {
      const seeds = Array.from({ length: n }, () => ({
        x: r() * 40 - 20,
        z: z + (r() - 0.5) * 6,
        speed: 0.6 + r() * 0.8,
      }))
      return { im: new THREE.InstancedMesh(streakGeo, glow(color, 0.9), n), seeds }
    }
    return [make(9, P.goldLight), make(9, P.coolLight)]
  }, [z, streakGeo])

  const railing = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    for (let x = -19.5; x <= 19.5; x += 0.9) ms.push(xf(x, 0.9, embZ))
    return instanced(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 5), pencil(P.iron), ms)
  }, [embZ])

  const railGeo = useMemo(() => new THREE.BoxGeometry(40, 0.05, 0.05), [])
  const wallGeo = useMemo(() => new THREE.BoxGeometry(40, 1.4, 0.5), [])
  const copingGeo = useMemo(() => new THREE.BoxGeometry(40.2, 0.14, 0.72), [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const attr = waterGeo.attributes.position as THREE.BufferAttribute
    // Plane is rotated flat, so local z is world up.
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i)
      const y = attr.getY(i)
      attr.setZ(i, Math.sin(x * 0.35 + t * 1.1) * 0.03 + Math.cos(y * 0.9 + t * 0.8) * 0.02)
    }
    attr.needsUpdate = true

    for (const set of streakSets) {
      set.seeds.forEach((s, i) => {
        set.im.setMatrixAt(i, xf(wrap(s.x + t * s.speed), WATER_Y + 0.08, s.z))
      })
      set.im.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <mesh geometry={waterGeo} material={pencil(P.water, { emissive: P.waterLight, emissiveIntensity: 0.18 })} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, z]} receiveShadow />
      {streakSets.map((set, i) => (
        <primitive key={i} object={set.im} />
      ))}

      {/* Embankment wall, coping and railing */}
      <mesh geometry={wallGeo} material={pencil(P.stoneShade)} position={[0, -0.2, LAYOUT.embankmentZ - 0.2]} castShadow receiveShadow />
      <mesh geometry={copingGeo} material={pencil(P.stone)} position={[0, 0.57, LAYOUT.embankmentZ - 0.2]} castShadow />
      <primitive object={railing} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.3, embZ]} />
      <mesh geometry={railGeo} material={pencil(P.iron)} position={[0, 1.0, embZ]} />
    </group>
  )
}
