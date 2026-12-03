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

    LAYOUT.hallwayBenches.forEach((b, i) => {
      const [sx, sz] = localToWorld(b.x, b.z, b.rotY, 0, 0.08)
      const [ex, ez] = localToWorld(b.x, b.z, b.rotY, 0, 1.0)
      add(`bench-${i}`, b.x, b.z, 1.8, 'sit down', () => {
        const s = useWorld.getState()
        if (s.seat) {
          s.setSeat(null)
          s.setEmote(null)
        } else {
          s.setSeat({ x: sx, y: 0.44, z: sz, rotY: b.rotY, exitX: ex, exitZ: ez })
        }
      })
    })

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

    // Tokyo shrine offering box
    const shrine = LAYOUT.shrine
    const [sx, sz] = localToWorld(shrine.x, shrine.z, shrine.rotY, 0, 2.3)
    add('shrine', sx, sz, 2.0, 'make a wish at the shrine', () => {
      chime([659.25, 880.0, 1046.5])
      spawn({ kind: 'heart', x: sx, y: 1.4, z: sz })
    })

    // Ema wish-plaque wall
    const ema = LAYOUT.emaWall
    const [ex, ez] = localToWorld(ema.x, ema.z, ema.rotY, 0, 1.0)
    add('ema', ex, ez, 1.8, 'hang a wish plaque', () => {
      softTone(440, 0.45)
      softTone(554.37, 0.65)
      spawn({ kind: 'heart', x: ex, y: 1.5, z: ez })
    })

    // Koi pond
    const pond = LAYOUT.pond
    add('pond', pond.x, pond.z, pond.r + 1.1, 'watch the koi under the ice', () => {
      chime([587.33, 783.99])
      spawn({ kind: 'heart', x: pond.x, y: 0.9, z: pond.z })
    })

    // Imagawayaki cart
    const cart = LAYOUT.imagawayakiCart
    const [ix, iz] = localToWorld(cart.x, cart.z, cart.rotY, 0, 1.4)
    add('imagawayaki', ix, iz, 1.8, 'get a warm imagawayaki', () => {
      softTone(220, 0.8)
      softTone(293.66, 0.8)
      spawn({ kind: 'steam', x: ix, y: 1.35, z: iz })
    })

    // Cozy house fireplace (local 2.5, -3.35)
    const house = LAYOUT.christmasHouse
    const [fx, fz] = localToWorld(house.x, house.z, 0, 2.5, -2.3)
    const [fireX, fireZ] = localToWorld(house.x, house.z, 0, 2.5, -3.35)
    add('fireplace', fx, fz, 1.9, 'warm your hands by the fire', () => {
      softTone(196, 0.9)
      softTone(261.63, 0.9)
      spawn({ kind: 'steam', x: fireX, y: 0.9, z: fireZ })
    })

    // Pub interior (local frame: bar at z -0.7, hearth on the +x wall)
    const pub = LAYOUT.pub
    const [pbx, pbz] = localToWorld(pub.x, pub.z, pub.rotY, -1.3, 0.3)
    add('pub-pint', pbx, pbz, 1.8, 'raise a glass at the bar', () => {
      chime([392.0, 493.88, 587.33])
      spawn({ kind: 'heart', x: pbx, y: 1.6, z: pbz })
    })
    const [pfx, pfz] = localToWorld(pub.x, pub.z, pub.rotY, 2.4, -0.6)
    const [pfireX, pfireZ] = localToWorld(pub.x, pub.z, pub.rotY, 3.25, -0.6)
    add('pub-fire', pfx, pfz, 1.8, 'warm your hands by the pub fire', () => {
      softTone(174.61, 0.9)
      softTone(220, 0.9)
      spawn({ kind: 'steam', x: pfireX, y: 0.9, z: pfireZ })
    })

    // Konbini interior (checkout counter along the -x wall)
    const kb = LAYOUT.konbini
    const [kcx, kcz] = localToWorld(kb.x, kb.z, kb.rotY, -1.3, 1.4)
    const [kpotX, kpotZ] = localToWorld(kb.x, kb.z, kb.rotY, -2.15, 1.5)
    add('konbini-oden', kcx, kcz, 1.8, 'buy a hot oden', () => {
      chime([783.99, 987.77])
      spawn({ kind: 'steam', x: kpotX, y: 1.5, z: kpotZ })
    })

    // Grand Christmas tree in the hallway
    const tree = LAYOUT.bigTree
    add('big-tree', tree.x, tree.z, 2.8, 'admire the grand tree', () => {
      chime([523.25, 659.25, 783.99, 1046.5])
      spawn({ kind: 'heart', x: tree.x, y: 1.8, z: tree.z })
    })

    // London red telephone box
    const phone = LAYOUT.phoneBoxes[0]
    if (phone) {
      const [px, pz] = localToWorld(phone.x, phone.z, phone.rotY, 0, 1.0)
      add('phone', px, pz, 1.7, 'pick up the red phone', () => {
        chime([698.46, 880.0])
      })
    }

    // Snowman & snowman family
    add('snowman', LAYOUT.snowman.x, LAYOUT.snowman.z, 1.8, 'wave to the snowman', () => {
      setEmote('wave')
      spawn({ kind: 'heart', x: LAYOUT.snowman.x, y: 1.5, z: LAYOUT.snowman.z })
    })
    add('snowman-family', LAYOUT.snowmanFamily.x, LAYOUT.snowmanFamily.z, 2.0, 'wave to the snow family', () => {
      setEmote('wave')
      spawn({ kind: 'heart', x: LAYOUT.snowmanFamily.x, y: 1.5, z: LAYOUT.snowmanFamily.z })
    })

    return () => ids.forEach(removeInteractable)
  }, [])

  return <Effects />
}
