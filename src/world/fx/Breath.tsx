import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useWorld } from '../core/store'
import { gust } from '../core/wind'
import { npcPoses } from '../characters/npcPoses'

const MAX = 48
const LIFE = 1.4
const EVERY = 2.4
const NPC_EVERY = 3.2
const NPC_RANGE = 16

/** Soft white breath puffs in the cold air while the player or nearby NPCs stand still. */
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
    lastSpawn: 0,
    lastNpcSpawn: new Map<string, number>(),
    last: { x: 0, z: 0 },
    yaw: Math.PI / 4,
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
    const { player, photo, dialogue } = useWorld.getState()
    const dx = player.x - s.last.x
    const dz = player.z - s.last.z
    const moved = Math.hypot(dx, dz)
    if (moved > 0.002) s.yaw = Math.atan2(dx, dz)
    s.last.x = player.x
    s.last.z = player.z
    const still = moved < 0.01
    if (!photo && (still || dialogue) && t - s.lastSpawn > EVERY) {
      s.lastSpawn = t
      const i = s.next
      s.next = (i + 1) % MAX
      s.x[i] = player.x + Math.sin(s.yaw) * 0.3
      s.y[i] = 1.0
      s.z[i] = player.z + Math.cos(s.yaw) * 0.3
      s.born[i] = t
    }
    if (!photo) {
      let idx = 0
      for (const [id, pose] of npcPoses) {
        idx++
        if (pose.moving) continue
        if (Math.hypot(pose.x - player.x, pose.z - player.z) > NPC_RANGE) continue
        // first sight: pretend the last puff was a staggered while ago, so NPCs in range don't all puff on the same frame
        const last = s.lastNpcSpawn.get(id) ?? t - NPC_EVERY + ((idx * 0.53) % NPC_EVERY)
        if (t - last > NPC_EVERY) {
          s.lastNpcSpawn.set(id, t + ((idx * 0.37) % 0.9))
          const i = s.next
          s.next = (i + 1) % MAX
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
      const k = (t - (s.born[i] as number)) / LIFE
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
