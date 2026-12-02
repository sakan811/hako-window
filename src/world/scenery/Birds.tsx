import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { rng } from './util'

interface Perch {
  x: number
  y: number
  z: number
}

interface BirdState {
  perch: number
  target: number
  flying: boolean
  t: number
  flightDur: number
  waitUntil: number
  yaw: number
  hopPhase: number
  bodyColor: string
  breastColor: string
}

const BIRD_COUNT = 10

function buildPerches(): Perch[] {
  const out: Perch[] = []
  for (const b of LAYOUT.hallwayBenches) out.push({ x: b.x, y: 0.92, z: b.z })
  for (const p of LAYOUT.pavilions) out.push({ x: p.x + 1.1, y: 3.1, z: p.z + 1.1 })
  for (let i = 0; i < LAYOUT.riversideLamps.length; i += 3) {
    const l = LAYOUT.riversideLamps[i]
    if (l) out.push({ x: l.x, y: 3.42, z: l.z })
  }
  out.push(
    { x: LAYOUT.statue.x + 0.45, y: 1.95, z: LAYOUT.statue.z + 0.45 },
    { x: LAYOUT.pond.x, y: 1.06, z: LAYOUT.pond.z + 0.5 },
    { x: LAYOUT.cocoaHut.x - 1.1, y: 2.55, z: LAYOUT.cocoaHut.z + 0.8 },
    { x: LAYOUT.bandstand.x + 1.5, y: 3.4, z: LAYOUT.bandstand.z - 1.2 },
    { x: LAYOUT.shrine.x - 1.8, y: 2.9, z: LAYOUT.shrine.z + 1.4 },
    { x: LAYOUT.bigTree.x + 1.15, y: 0.94, z: LAYOUT.bigTree.z + 1.15 },
  )
  return out
}

/** Tiny stylized winter birds (robins & sparrows) that perch, hop, and flutter between landmarks. */
export function Birds() {
  const perches = useMemo(() => buildPerches(), [])
  const states = useMemo<BirdState[]>(() => {
    const r = rng(404)
    return Array.from({ length: BIRD_COUNT }, (_, i) => {
      const p = i % perches.length
      return {
        perch: p,
        target: (p + 3) % perches.length,
        flying: false,
        t: 0,
        flightDur: 2.0 + r() * 1.2,
        waitUntil: 2 + r() * 8,
        yaw: r() * Math.PI * 2,
        hopPhase: r() * 6.28,
        bodyColor: i % 2 === 0 ? P.woodDark : P.stoneShade,
        breastColor: i % 2 === 0 ? P.red : P.cream,
      }
    })
  }, [perches])

  const geos = useMemo(() => {
    const body = new THREE.SphereGeometry(0.11, 7, 5)
    body.scale(0.85, 0.9, 1.35)
    const head = new THREE.SphereGeometry(0.07, 7, 5)
    const beak = new THREE.ConeGeometry(0.025, 0.07, 4)
    beak.rotateX(Math.PI / 2)
    const wing = new THREE.BoxGeometry(0.16, 0.02, 0.1)
    wing.translate(0.08, 0, 0)
    const tail = new THREE.BoxGeometry(0.06, 0.02, 0.12)
    return { body, head, beak, wing, tail }
  }, [])

  useEffect(
    () => () => {
      geos.body.dispose()
      geos.head.dispose()
      geos.beak.dispose()
      geos.wing.dispose()
      geos.tail.dispose()
    },
    [geos],
  )

  const birdRefs = useRef<Array<THREE.Group | null>>([])
  const wingLRefs = useRef<Array<THREE.Mesh | null>>([])
  const wingRRefs = useRef<Array<THREE.Mesh | null>>([])
  const statesRef = useRef(states)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const now = clock.elapsedTime
    const calm = motion.reduced ? 0.35 : 1
    const list = statesRef.current

    for (let i = 0; i < list.length; i++) {
      const s = list[i]
      const grp = birdRefs.current[i]
      if (!s || !grp) continue

      const a = perches[s.perch]
      const b = perches[s.target]
      if (!a || !b) continue

      if (!s.flying) {
        if (now >= s.waitUntil) {
          s.flying = true
          s.t = 0
          let next = (s.perch + 1 + Math.floor(((Math.sin(now * 13.7 + i * 7.3) * 0.5 + 0.5) * (perches.length - 1)))) % perches.length
          if (next === s.perch) next = (s.perch + 1) % perches.length
          s.target = next
          const nb = perches[next]
          if (nb) s.yaw = Math.atan2(nb.x - a.x, nb.z - a.z)
        } else {
          // Gentle perched hop / peck
          const hop = Math.max(0, Math.sin(now * 3.5 * calm + s.hopPhase))
          const hopY = hop > 0.85 ? Math.sin(((hop - 0.85) / 0.15) * Math.PI) * 0.07 : 0
          const peck = Math.sin(now * 2.1 + s.hopPhase) > 0.7 ? 0.25 : 0
          grp.position.set(a.x, a.y + hopY, a.z)
          grp.rotation.set(peck, s.yaw + Math.sin(now * 0.6 + i) * 0.3, 0)
          const wl = wingLRefs.current[i]
          const wr = wingRRefs.current[i]
          if (wl) wl.rotation.z = -0.15
          if (wr) wr.rotation.z = 0.15
        }
      } else {
        s.t += (dt * calm) / s.flightDur
        if (s.t >= 1) {
          s.flying = false
          s.perch = s.target
          s.waitUntil = now + 4 + ((i * 2.3 + now) % 7)
          grp.position.set(b.x, b.y, b.z)
          grp.rotation.set(0, s.yaw, 0)
        } else {
          const u = s.t
          const arc = Math.sin(u * Math.PI) * (1.8 + 0.15 * Math.hypot(b.x - a.x, b.z - a.z))
          const px = a.x + (b.x - a.x) * u
          const py = a.y + (b.y - a.y) * u + arc
          const pz = a.z + (b.z - a.z) * u
          grp.position.set(px, py, pz)
          grp.rotation.set(-Math.cos(u * Math.PI) * 0.35, s.yaw, 0)
          const flap = Math.sin(now * 26 + i * 2) * 0.85
          const wl = wingLRefs.current[i]
          const wr = wingRRefs.current[i]
          if (wl) wl.rotation.z = flap
          if (wr) wr.rotation.z = -flap
        }
      }
    }
  })

  return (
    <group>
      {states.map((s, i) => {
        const p = perches[s.perch] ?? { x: 0, y: 1, z: 0 }
        return (
          <group
            key={i}
            ref={(el) => {
              birdRefs.current[i] = el
            }}
            position={[p.x, p.y, p.z]}
          >
            <mesh geometry={geos.body} material={pencil(s.bodyColor)} position={[0, 0.09, 0]} castShadow />
            <mesh geometry={geos.head} material={pencil(s.breastColor)} position={[0, 0.17, 0.08]} castShadow />
            <mesh geometry={geos.beak} material={pencil(P.gold)} position={[0, 0.16, 0.16]} />
            <mesh geometry={geos.tail} material={pencil(s.bodyColor)} position={[0, 0.11, -0.15]} rotation={[0.35, 0, 0]} />
            <mesh
              ref={(el) => {
                wingLRefs.current[i] = el
              }}
              geometry={geos.wing}
              material={pencil(s.bodyColor)}
              position={[0.06, 0.12, 0]}
            />
            <mesh
              ref={(el) => {
                wingRRefs.current[i] = el
              }}
              geometry={geos.wing}
              material={pencil(s.bodyColor)}
              position={[-0.06, 0.12, 0]}
              scale={[-1, 1, 1]}
            />
          </group>
        )
      })}
    </group>
  )
}
