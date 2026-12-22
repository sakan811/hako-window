import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { quality } from '../core/quality'
import { LIGHT_SOURCES } from '../core/lightSources'
import { inBounds, type Bounds } from '../core/sections'
import { bermY } from './util'

interface PoolDef {
  x: number
  z: number
  r: number
  color: string
  strength: number
  phase: number
}

function makePoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.45)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}

/**
 * Soft additive ground light pools under lamps, lanterns, stalls and festive trees.
 * Gives the night market warm-vs-cool contrast without extra real pointLights.
 * The list is core/lightSources.ts; `bounds` keeps only the pools on that section's slab.
 */
export function LightPools({ bounds }: { bounds?: Bounds }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const lastLamp = useRef(-1)

  const { pools, baseColors, geometry, texture } = useMemo(() => {
    const list: PoolDef[] = []
    for (const s of LIGHT_SOURCES) {
      if (!s.pool) continue
      const x = s.pool.x ?? s.x
      const z = s.pool.z ?? s.z
      if (!inBounds(bounds, x, z)) continue
      list.push({ x, z, r: s.pool.r, color: s.color, strength: s.pool.strength, phase: (x * 0.73 + z * 1.19) % 6.283 })
    }

    const baseColors = list.map((p) => new THREE.Color(p.color).multiplyScalar(p.strength))
    const geometry = new THREE.PlaneGeometry(1, 1)
    geometry.rotateX(-Math.PI / 2)
    const texture = makePoolTexture()

    return { pools: list, baseColors, geometry, texture }
  }, [bounds])

  const col = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const quat = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    pools.forEach((p, i) => {
      // above every ground decal it can overlap (path strips 0.018, snow 0.032, cobbles 0.05, plaza stones 0.08) by >= 10 mm
      pos.set(p.x, 0.09 + bermY(p.x, p.z) + (bermY(p.x, p.z) > 0 ? 0.12 : 0), p.z)
      scale.set(p.r * 2, 1, p.r * 2)
      m.compose(pos, quat, scale)
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, baseColors[i] ?? col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [pools, baseColors, col])

  useEffect(
    () => () => {
      geometry.dispose()
      texture.dispose()
    },
    [geometry, texture],
  )

  const lastUpdate = useRef(0)

  useFrame(({ clock }) => {
    const mesh = meshRef.current
    if (!mesh) return
    const t = clock.elapsedTime
    const lamp = day.lamp
    const lampChanged = Math.abs(lamp - lastLamp.current) >= 0.005
    const calm = motion.reduced || quality.level === 0
    if (calm && !lampChanged) return
    if (!lampChanged && t - lastUpdate.current < 1 / 15) return
    lastUpdate.current = t
    lastLamp.current = lamp
    for (let i = 0; i < pools.length; i++) {
      const p = pools[i]
      const b = baseColors[i]
      if (!p || !b) continue
      const flicker = calm ? 1 : 0.97 + 0.03 * Math.sin(t * 0.8 + p.phase)
      col.copy(b).multiplyScalar(flicker * lamp)
      mesh.setColorAt(i, col)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, pools.length]} frustumCulled={false} renderOrder={1} userData={{ noNormalPass: true }}>
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
