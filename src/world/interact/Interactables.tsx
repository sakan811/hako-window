import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { ACTIVITIES, occupied } from './activities'
import { bursts, type Burst } from './bursts'
import { quality } from '../core/quality'
import { motion } from '../core/motion'

const POOL = 32
type Kind = Burst['kind']
type Slot = { kind: Kind; age: number; x: number; y: number; z: number; ph: number }
type Spec = { life: number; rise: number; s0: number; s1: number; pop: boolean; n: number; gap: number; spread: number; sway: number; mode: 'bill' | 'flat' | 'none' }
const KINDS: Record<Kind, Spec> = {
  heart: { life: 1.6, rise: 0.9, s0: 0.22, s1: 0, pop: true, n: 3, gap: 0.18, spread: 0.3, sway: 0.12, mode: 'bill' },
  steam: { life: 2.2, rise: 1.1, s0: 0.1, s1: 0.24, pop: false, n: 4, gap: 0.18, spread: 0.3, sway: 0.12, mode: 'none' },
  note: { life: 2.4, rise: 1.1, s0: 0.3, s1: 0, pop: true, n: 3, gap: 0.45, spread: 0.5, sway: 0.3, mode: 'bill' },
  sparkle: { life: 1.1, rise: 0.4, s0: 0.26, s1: 0, pop: true, n: 5, gap: 0.1, spread: 0.7, sway: 0.05, mode: 'bill' },
  snow: { life: 0.7, rise: 0.25, s0: 0.06, s1: 0.2, pop: false, n: 2, gap: 0.04, spread: 0.15, sway: 0.05, mode: 'none' },
  ripple: { life: 2.0, rise: 0, s0: 0.2, s1: 1.5, pop: false, n: 2, gap: 0.6, spread: 0, sway: 0, mode: 'flat' },
  ember: { life: 1.5, rise: 1.6, s0: 0.08, s1: 0.015, pop: false, n: 4, gap: 0.12, spread: 0.45, sway: 0.2, mode: 'none' },
}

/** Short-lived hearts, steam, music notes, sparkles, snow puffs, ripples and embers, driven by a small pool of meshes. */
function Effects() {
  const refs = useRef<Array<THREE.Mesh | null>>([])
  const state = useRef<Slot[]>(Array.from({ length: POOL }, () => ({ kind: 'heart', age: 99, x: 0, y: 0, z: 0, ph: 0 })))
  const flatQ = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), [])
  const geos = useMemo(() => {
    const heart = new THREE.Shape()
    heart.moveTo(0, -0.5)
    heart.bezierCurveTo(-0.9, 0.1, -0.5, 0.8, 0, 0.35)
    heart.bezierCurveTo(0.5, 0.8, 0.9, 0.1, 0, -0.5)
    // music note: an oval head and a stem with a flag
    const head = new THREE.Shape()
    head.absellipse(-0.1, -0.5, 0.3, 0.22, 0, Math.PI * 2, false, 0.4)
    const stem = new THREE.Shape()
    stem.moveTo(0.14, -0.45)
    stem.lineTo(0.14, 0.6)
    stem.lineTo(0.5, 0.35)
    stem.lineTo(0.5, 0.15)
    stem.lineTo(0.26, 0.3)
    stem.lineTo(0.26, -0.45)
    // four-point sparkle
    const sp = new THREE.Shape()
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const r = i % 2 ? 0.22 : 0.6
      if (i) sp.lineTo(Math.sin(a) * r, Math.cos(a) * r)
      else sp.moveTo(0, r)
    }
    return {
      heart: new THREE.ShapeGeometry(heart),
      note: new THREE.ShapeGeometry([head, stem]),
      sparkle: new THREE.ShapeGeometry(sp),
      puff: new THREE.SphereGeometry(1, 8, 6),
      ring: new THREE.RingGeometry(0.82, 1, 24),
    }
  }, [])
  const mats = useMemo(() => {
    // glow() is cached and shared: clone before changing side.
    const ring = glow(P.waterLight, 1.6).clone()
    ring.side = THREE.DoubleSide
    return {
      heart: glow(P.red, 2.5),
      note: glow(P.goldLight, 2.2),
      sparkle: glow(P.cream, 2.6),
      puff: pencil(P.snow),
      ring,
      ember: glow(P.ember, 3),
    }
  }, [])
  useEffect(() => () => {
    Object.values(geos).forEach((g) => g.dispose())
  }, [geos])
  // only the ring is our own clone; the other glow()/pencil() materials are shared caches
  useEffect(() => () => mats.ring.dispose(), [mats])
  const pick = (k: Kind) => ({
    geometry: k === 'heart' ? geos.heart : k === 'note' ? geos.note : k === 'sparkle' ? geos.sparkle : k === 'ripple' ? geos.ring : geos.puff,
    material: k === 'heart' ? mats.heart : k === 'note' ? mats.note : k === 'sparkle' ? mats.sparkle : k === 'ripple' ? mats.ring : k === 'ember' ? mats.ember : mats.puff,
  })

  useFrame(({ camera }, dt) => {
    while (bursts.length) {
      const b = bursts.pop()!
      const sp = KINDS[b.kind]
      let n = b.n ?? sp.n
      if (quality.level === 0 || motion.reduced) n = Math.max(1, Math.ceil(n / 2))
      for (let k = 0; k < n; k++) {
        let slot: Slot | undefined
        for (const c of state.current) {
          if (c.age >= KINDS[c.kind].life) {
            slot = c
            break
          }
        }
        if (!slot) break
        slot.kind = b.kind
        slot.age = -k * sp.gap
        slot.x = b.x + (Math.random() - 0.5) * sp.spread
        slot.y = b.y + (b.kind === 'sparkle' ? Math.random() * 0.5 : 0)
        slot.z = b.z + (Math.random() - 0.5) * sp.spread
        slot.ph = Math.random() * 6
      }
    }
    for (let i = 0; i < POOL; i++) {
      const s = state.current[i] as Slot
      const m = refs.current[i]
      if (!m) continue
      s.age += dt
      const sp = KINDS[s.kind]
      if (s.age < 0 || s.age >= sp.life) {
        m.visible = false
        continue
      }
      const t = s.age / sp.life
      m.visible = true
      m.position.set(s.x + Math.sin(s.ph + s.age * 3) * sp.sway, s.y + t * sp.rise, s.z)
      const sc = sp.pop ? sp.s0 * Math.sin(Math.PI * Math.min(1, t * 1.3)) + 0.001 : sp.s0 + (sp.s1 - sp.s0) * t
      m.scale.setScalar(Math.max(0.001, sc))
      // geometry and material only change when the slot's kind changes
      if (m.userData.kind !== s.kind) {
        m.userData.kind = s.kind
        const { geometry, material } = pick(s.kind)
        m.geometry = geometry
        m.material = material
      }
      if (sp.mode === 'bill') m.quaternion.copy(camera.quaternion)
      else if (sp.mode === 'flat') m.quaternion.copy(flatQ)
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
          geometry={geos.heart}
          material={mats.heart}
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
              } else if (!occupied.has(a.id)) {
                occupied.set(a.id, 'player')
                a.perform(true)
                s.setSeat({ ...a.seat!, exitX: a.x, exitZ: a.z })
              }
            }
          : () => {
              a.perform(true)
              if (a.kind === 'wave') setEmote('wave')
            }
      addInteractable({ id: a.id, x: a.x, z: a.z, r: a.r, prompt: a.prompt, run })
    }

    // release the bench the player holds whenever the seat clears, however that happens
    const unsub = useWorld.subscribe((s, prev) => {
      if (prev.seat && !s.seat) for (const [id, who] of occupied) if (who === 'player') occupied.delete(id)
    })

    return () => {
      unsub()
      ids.forEach(removeInteractable)
    }
  }, [])

  return <Effects />
}
