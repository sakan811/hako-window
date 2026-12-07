import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { footstep } from '../../audio/ambience'
import { useWorld } from '../core/store'
import { npcPoses } from '../characters/npcPoses'

const MAX = 180
const STEP = 0.7
const LIFE = 40
const NPC_RANGE = 18
/** NPCs walk well under this per frame; a bigger jump is a seat snap or a stale track, not a step. */
const NPC_JUMP = 0.8

function makeState() {
  return {
    born: new Float32Array(MAX).fill(-1e9),
    x: new Float32Array(MAX),
    z: new Float32Array(MAX),
    yaw: new Float32Array(MAX),
    next: 0,
    side: 1,
    last: null as { x: number; z: number } | null,
    dist: 0,
    npcTrack: new Map<string, { x: number; z: number; dist: number; side: number }>(),
  }
}

/** Pencil-blue footprints that the player and nearby walking NPCs leave in the snow and that slowly fade out. */
export function Footprints() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  // lazy init: built once, not on every render
  const stateRef = useRef<ReturnType<typeof makeState>>(null as unknown as ReturnType<typeof makeState>)
  stateRef.current ??= makeState()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const geometry = useMemo(() => {
    const g = new THREE.CircleGeometry(0.11, 10)
    g.rotateX(-Math.PI / 2)
    g.scale(1, 1, 1.7)
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    const { x, z } = useWorld.getState().player
    const s = stateRef.current
    if (s.last) {
      const dx = x - s.last.x
      const dz = z - s.last.z
      const d = Math.hypot(dx, dz)
      if (d > 2) {
        s.dist = 0 // teleport or spawn jump: no print
      } else {
        s.dist += d
        if (d > 1e-4 && s.dist >= STEP) {
          s.dist = 0
          const yaw = Math.atan2(dx, dz)
          const i = s.next
          s.next = (i + 1) % MAX
          s.side = -s.side
          s.x[i] = x + Math.cos(yaw) * 0.16 * s.side
          s.z[i] = z - Math.sin(yaw) * 0.16 * s.side
          s.yaw[i] = yaw
          s.born[i] = t
          footstep()
        }
      }
      s.last.x = x
      s.last.z = z
    } else {
      s.last = { x, z }
    }

    for (const [id, pose] of npcPoses) {
      if (Math.hypot(pose.x - x, pose.z - z) > NPC_RANGE) continue
      let tr = s.npcTrack.get(id)
      if (!tr) {
        tr = { x: pose.x, z: pose.z, dist: 0, side: 1 }
        s.npcTrack.set(id, tr)
        continue
      }
      const dx = pose.x - tr.x
      const dz = pose.z - tr.z
      const d = Math.hypot(dx, dz)
      if (d > NPC_JUMP || !pose.moving) {
        // seat snaps and stand-ups happen while not moving: no print
        tr.dist = 0
      } else {
        tr.dist += d
        if (d > 1e-4 && tr.dist >= STEP) {
          tr.dist = 0
          const yaw = Math.atan2(dx, dz)
          const i = s.next
          s.next = (i + 1) % MAX
          tr.side = -tr.side
          s.x[i] = pose.x + Math.cos(yaw) * 0.14 * tr.side
          s.z[i] = pose.z - Math.sin(yaw) * 0.14 * tr.side
          s.yaw[i] = yaw
          s.born[i] = t
        }
      }
      tr.x = pose.x
      tr.z = pose.z
    }

    for (let i = 0; i < MAX; i++) {
      const age = (t - (s.born[i] as number)) / LIFE
      const k = age >= 1 || age < 0 ? 0 : 1 - age * age
      dummy.position.set(s.x[i] as number, 0.02, s.z[i] as number)
      dummy.rotation.set(0, s.yaw[i] as number, 0)
      dummy.scale.setScalar(Math.max(k, 0.0001))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, MAX]} frustumCulled={false}>
      <meshBasicMaterial color={P.nightDeep} transparent opacity={0.28} depthWrite={false} />
    </instancedMesh>
  )
}
