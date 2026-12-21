import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useWorld } from '../core/store'
import { gust } from '../core/wind'
import { PARTICLE_SHARE, quality } from '../core/quality'
import { npcPoses } from '../characters/npcPoses'

const MAX = 48
const LIFE = 1.4
const NPC_EVERY = 3.2
const NPC_RANGE = 16

/** Soft white breath puffs in the cold air while NPCs near the camera focus stand still. */
export function Breath() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const st = useRef({
    born: new Float32Array(MAX).fill(-1e9),
    x: new Float32Array(MAX),
    y: new Float32Array(MAX),
    z: new Float32Array(MAX),
    // 1 while a slot's instance is visible; starts at 1 so the first frame hides every slot once
    shown: new Uint8Array(MAX).fill(1),
    next: 0,
    lastNpcSpawn: new Map<string, number>(),
  })
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const col = useMemo(() => new THREE.Color(), [])
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 32
    c.height = 32
    const ctx = c.getContext('2d')
    if (ctx) {
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 32, 32)
    }
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => tex.dispose(), [tex])

  useFrame(({ clock, camera }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    const s = st.current
    const { focus, photo } = useWorld.getState()
    const activeMax = quality.level === 0 ? 0 : Math.max(8, Math.round(MAX * PARTICLE_SHARE[quality.level]))
    if (!photo && activeMax > 0) {
      let idx = 0
      for (const [id, pose] of npcPoses) {
        idx++
        if (pose.moving) continue
        if (Math.hypot(pose.x - focus.x, pose.z - focus.z) > NPC_RANGE) continue
        // first sight: pretend the last puff was a staggered while ago, so NPCs in range don't all puff on the same frame
        const last = s.lastNpcSpawn.get(id) ?? t - NPC_EVERY + ((idx * 0.53) % NPC_EVERY)
        if (t - last > NPC_EVERY) {
          s.lastNpcSpawn.set(id, t + ((idx * 0.37) % 0.9))
          const i = s.next % activeMax
          s.next = (i + 1) % activeMax
          s.x[i] = pose.x + Math.sin(pose.yaw) * 0.28
          s.y[i] = 0.96
          s.z[i] = pose.z + Math.cos(pose.yaw) * 0.28
          s.born[i] = t
        }
      }
    }
    const g = gust(t)
    let dirty = false
    for (let i = 0; i < MAX; i++) {
      const k = i < activeMax ? (t - (s.born[i] as number)) / LIFE : 1
      if (k < 0 || k >= 1) {
        if (!s.shown[i]) continue
        s.shown[i] = 0
        dummy.scale.setScalar(0)
        col.setScalar(0)
      } else {
        s.shown[i] = 1
        dummy.position.set((s.x[i] as number) + k * (0.25 + g * 0.8), (s.y[i] as number) + k * 0.4, (s.z[i] as number) + k * 0.15)
        dummy.scale.setScalar(0.15 + k * 0.4)
        col.setScalar(0.35 * (1 - k))
      }
      dummy.quaternion.copy(camera.quaternion)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      m.setColorAt(i, col)
      dirty = true
    }
    if (dirty) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false} renderOrder={5}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </instancedMesh>
  )
}
