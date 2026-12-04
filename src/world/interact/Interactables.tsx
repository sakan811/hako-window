import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { ACTIVITIES } from './activities'
import { bursts, type Burst } from './bursts'

const POOL = 10
type Slot = { kind: Burst['kind']; age: number; x: number; y: number; z: number; ph: number }
const LIFE = { heart: 1.6, steam: 2.2 }

/** Short-lived floating hearts and cocoa steam puffs, driven by a small pool of meshes. */
function Effects() {
  const refs = useRef<Array<THREE.Mesh | null>>([])
  const state = useRef<Slot[]>(Array.from({ length: POOL }, () => ({ kind: 'heart', age: 99, x: 0, y: 0, z: 0, ph: 0 })))
  const heartGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, -0.5)
    s.bezierCurveTo(-0.9, 0.1, -0.5, 0.8, 0, 0.35)
    s.bezierCurveTo(0.5, 0.8, 0.9, 0.1, 0, -0.5)
    return new THREE.ShapeGeometry(s)
  }, [])
  const puffGeo = useMemo(() => new THREE.SphereGeometry(1, 8, 6), [])
  const heartMat = useMemo(() => glow(P.red, 2.5), [])
  const puffMat = useMemo(() => pencil(P.snow), [])
  useEffect(() => () => {
    heartGeo.dispose()
    puffGeo.dispose()
  }, [heartGeo, puffGeo])

  useFrame(({ camera }, dt) => {
    while (bursts.length) {
      const b = bursts.pop()!
      const n = b.kind === 'heart' ? 3 : 4
      for (let k = 0; k < n; k++) {
        let slot: Slot | undefined
        for (const c of state.current) {
          if (c.age >= LIFE[c.kind]) {
            slot = c
            break
          }
        }
        if (!slot) break
        slot.kind = b.kind
        slot.age = -k * 0.18
        slot.x = b.x + (Math.random() - 0.5) * 0.3
        slot.y = b.y
        slot.z = b.z + (Math.random() - 0.5) * 0.3
        slot.ph = Math.random() * 6
      }
    }
    for (let i = 0; i < POOL; i++) {
      const s = state.current[i] as Slot
      const m = refs.current[i]
      if (!m) continue
      s.age += dt
      const life = LIFE[s.kind]
      if (s.age < 0 || s.age >= life) {
        m.visible = false
        continue
      }
      const t = s.age / life
      m.visible = true
      m.position.set(s.x + Math.sin(s.ph + s.age * 3) * 0.12, s.y + t * (s.kind === 'heart' ? 0.9 : 1.1), s.z)
      const sc = s.kind === 'heart' ? 0.22 * Math.sin(Math.PI * Math.min(1, t * 1.3)) + 0.001 : 0.1 + t * 0.14
      m.scale.setScalar(Math.max(0.001, sc))
      // geometry and material only change when the slot's kind changes
      if (m.userData.kind !== s.kind) {
        m.userData.kind = s.kind
        m.geometry = s.kind === 'heart' ? heartGeo : puffGeo
        m.material = s.kind === 'heart' ? heartMat : puffMat
      }
      if (s.kind === 'heart') m.quaternion.copy(camera.quaternion)
      else m.quaternion.identity()
    }
  })

  return (
    <>
      {Array.from({ length: POOL }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m
          }}
          visible={false}
          geometry={heartGeo}
          material={heartMat}
        />
      ))}
    </>
  )
}

/** Registers the world's "Press E" interactions: every entry in ACTIVITIES. */
export function Interactables() {
  useEffect(() => {
    const { addInteractable, removeInteractable, setEmote } = useWorld.getState()
    const ids: string[] = []
    for (const a of ACTIVITIES) {
      ids.push(a.id)
      const run =
        a.kind === 'sit' && a.seat
          ? () => {
              const s = useWorld.getState()
              if (s.seat) {
                s.setSeat(null)
                s.setEmote(null)
              } else {
                s.setSeat({ ...a.seat!, exitX: a.x, exitZ: a.z })
              }
            }
          : () => {
              a.perform(true)
              if (a.kind === 'wave') setEmote('wave')
            }
      addInteractable({ id: a.id, x: a.x, z: a.z, r: a.r, prompt: a.prompt, run })
    }

    return () => ids.forEach(removeInteractable)
  }, [])

  return <Effects />
}
