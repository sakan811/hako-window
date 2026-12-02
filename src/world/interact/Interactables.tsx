import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { localToWorld } from '../props/parts'
import { chime, softTone } from '../../audio/ambience'

// Reindeer sit at these offsets inside the pen (see ReindeerPen), head ~1 m up.
const REINDEER_OFFSETS: Array<[number, number]> = [
  [-0.5, 0.2],
  [0.9, 0.4],
]
const BELL_CHORDS = [
  [523.25, 659.25, 783.99],
  [587.33, 740.0, 880.0],
  [440.0, 554.37, 659.25],
]

type Burst = { kind: 'heart' | 'steam'; x: number; y: number; z: number }
const bursts: Burst[] = []
const spawn = (b: Burst) => {
  bursts.push(b)
}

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

/** Registers the world's "Press E" interactions: bells, benches, reindeer and the cocoa hut. */
export function Interactables() {
  useEffect(() => {
    const { addInteractable, removeInteractable, setEmote } = useWorld.getState()
    const ids: string[] = []
    const add = (id: string, x: number, z: number, r: number, prompt: string, run: () => void) => {
      ids.push(id)
      addInteractable({ id, x, z, r, prompt, run })
    }

    // bells hang in the market hall: one spot between them
    const bx = LAYOUT.bells.reduce((s, b) => s + b.x, 0) / LAYOUT.bells.length
    const bz = LAYOUT.bells.reduce((s, b) => s + b.z, 0) / LAYOUT.bells.length
    let chord = 0
    add('bells', bx, bz, 3.2, 'ring the bells', () => {
      const notes = BELL_CHORDS[chord++ % BELL_CHORDS.length]
      if (notes) chime(notes)
    })

    LAYOUT.hallwayBenches.forEach((b, i) =>
      add(`bench-${i}`, b.x, b.z, 1.6, 'sit down', () => setEmote('sit')),
    )

    const pen = LAYOUT.reindeerPen
    REINDEER_OFFSETS.forEach(([ox, oz], i) => {
      const x = pen.x + ox
      const z = pen.z + oz
      add(`reindeer-${i}`, x, z, 2.6, 'pet the reindeer', () => {
        softTone(330 + i * 70, 0.6)
        spawn({ kind: 'heart', x, y: 1.5, z })
      })
    })

    const hut = LAYOUT.cocoaHut
    const [cx, cz] = localToWorld(hut.x, hut.z, hut.rotY, 0, 1.9)
    add('cocoa', cx, cz, 1.8, 'get a hot cocoa', () => {
      softTone(196, 0.9)
      softTone(247, 0.9)
      const [px, pz] = localToWorld(hut.x, hut.z, hut.rotY, -0.35, 1.0)
      spawn({ kind: 'steam', x: px, y: 1.3, z: pz })
    })

    return () => ids.forEach(removeInteractable)
  }, [])

  return <Effects />
}
