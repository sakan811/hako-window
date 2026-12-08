import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { rng } from './util'
import { marketPhase } from '../core/phase'
import { NPCS } from '../characters/npcData'
import { npcPoses } from '../characters/npcPoses'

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

// Grandpa feeds the pigeons: while he stands at his scheduled idle spot, a ground perch appears at his feet (crumbs in
// front of him), a few birds land and peck there, and they scatter when someone walks close. Read from his NpcDef and
// his live pose, so moving his schedule moves the crumbs.
const FEEDER_ID = 'grandpa'
const feedEntry = NPCS.find((n) => n.id === FEEDER_ID)?.schedule?.find((e) => e.route.kind === 'idle')
const FEED_PHASE = feedEntry?.phase ?? -1
const FEED_SPOT = feedEntry?.route.kind === 'idle' ? feedEntry.route : null
/** crumbs land this far in front of his feet */
const CRUMB_AHEAD = 0.8
/** at most this many birds at the crumbs */
const FEED_MAX = 5
/** a walker this close to the crumbs scatters the birds */
const SCATTER_DIST = 1.5
const FEED_Y = 0.04
const CRUMBS: Array<[number, number]> = [
  [0, 0],
  [0.18, 0.1],
  [-0.15, 0.14],
  [0.08, -0.17],
  [-0.2, -0.08],
  [0.26, -0.05],
]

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
  // the feeder perch is one past the static ones: on the ground in front of grandpa, moved every frame
  const regular = perches.length
  const FEED = regular
  const feedPerch = useRef<Perch>({ x: FEED_SPOT?.x ?? 0, y: FEED_Y, z: FEED_SPOT?.z ?? 0 })
  const perchAt = (k: number): Perch | undefined => (k === FEED ? feedPerch.current : perches[k])
  const states = useMemo<BirdState[]>(() => {
    const r = rng(404)
    return Array.from({ length: BIRD_COUNT }, (_, i) => {
      const p = i % regular
      return {
        perch: p,
        target: (p + 3) % regular,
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
  }, [regular])

  const geos = useMemo(() => {
    const body = new THREE.SphereGeometry(0.11, 7, 5)
    body.scale(0.85, 0.9, 1.35)
    const head = new THREE.SphereGeometry(0.07, 7, 5)
    const beak = new THREE.ConeGeometry(0.025, 0.07, 4)
    beak.rotateX(Math.PI / 2)
    const wing = new THREE.BoxGeometry(0.16, 0.02, 0.1)
    wing.translate(0.08, 0, 0)
    const tail = new THREE.BoxGeometry(0.06, 0.02, 0.12)
    const crumb = new THREE.SphereGeometry(0.045, 6, 4)
    return { body, head, beak, wing, tail, crumb }
  }, [])

  useEffect(
    () => () => {
      geos.body.dispose()
      geos.head.dispose()
      geos.beak.dispose()
      geos.wing.dispose()
      geos.tail.dispose()
      geos.crumb.dispose()
    },
    [geos],
  )

  const birdRefs = useRef<Array<THREE.Group | null>>([])
  const wingLRefs = useRef<Array<THREE.Mesh | null>>([])
  const wingRRefs = useRef<Array<THREE.Mesh | null>>([])
  const statesRef = useRef(states)
  const crumbRef = useRef<THREE.Group>(null)
  const feed = useRef({ active: false, scatterUntil: 0, nextCheck: 0 })
  // each bird's offset round the crumbs, so they do not stand in one spot
  const spotX = (i: number) => Math.cos(i * 2.4) * (0.22 + (i % 3) * 0.1)
  const spotZ = (i: number) => Math.sin(i * 2.4) * (0.22 + (i % 3) * 0.1)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const now = clock.elapsedTime
    const calm = motion.reduced ? 0.35 : 1
    const list = statesRef.current

    // ---- the feeder perch: on while grandpa stands still at his scheduled spot ----
    const fp = feedPerch.current
    const fd = feed.current
    const pose = npcPoses.get(FEEDER_ID)
    const standing =
      !!pose && !!FEED_SPOT && marketPhase(now) === FEED_PHASE && !pose.moving && Math.hypot(pose.x - FEED_SPOT.x, pose.z - FEED_SPOT.z) < 0.8
    if (pose && standing) {
      fp.x = pose.x + Math.sin(pose.yaw) * CRUMB_AHEAD
      fp.z = pose.z + Math.cos(pose.yaw) * CRUMB_AHEAD
    }
    if (standing && now > fd.nextCheck) {
      // a few times a second: anyone walking past close to the crumbs?
      fd.nextCheck = now + 0.25
      for (const [id, q] of npcPoses) {
        if (id !== FEEDER_ID && q.moving && (q.x - fp.x) ** 2 + (q.z - fp.z) ** 2 < SCATTER_DIST * SCATTER_DIST) {
          fd.scatterUntil = now + 5 + Math.random() * 3
          break
        }
      }
    }
    fd.active = standing && now > fd.scatterUntil
    if (crumbRef.current) {
      crumbRef.current.visible = standing
      crumbRef.current.position.set(fp.x, 0, fp.z)
    }
    let atFeed = 0
    // a bird keeps target === perch after landing, so this counts both those at the crumbs and those on the way
    for (const s of list) if (s.target === FEED) atFeed++

    for (let i = 0; i < list.length; i++) {
      const s = list[i]
      const grp = birdRefs.current[i]
      if (!s || !grp) continue

      const a = perchAt(s.perch)
      const b = perchAt(s.target)
      if (!a || !b) continue

      if (!s.flying) {
        const onFeed = s.perch === FEED
        if (now >= s.waitUntil || (onFeed && !fd.active)) {
          s.flying = true
          s.t = 0
          // a scattered bird leaves fast; otherwise birds drift over to the crumbs while there is room
          s.flightDur = onFeed && !fd.active ? 1.3 : 2.0 + ((i * 0.37) % 1.2)
          let next: number
          if (!onFeed && fd.active && atFeed < FEED_MAX && Math.sin(now * 7.1 + i * 3.3) > -0.3) {
            next = FEED
            atFeed++
          } else {
            const from = onFeed ? i % regular : s.perch
            next = (from + 1 + Math.floor((Math.sin(now * 13.7 + i * 7.3) * 0.5 + 0.5) * (regular - 1))) % regular
            if (next === s.perch) next = (next + 1) % regular
          }
          s.target = next
          const nb = perchAt(next)
          if (nb) s.yaw = Math.atan2(nb.x + (next === FEED ? spotX(i) : 0) - a.x, nb.z + (next === FEED ? spotZ(i) : 0) - a.z)
        } else {
          // Gentle perched hop / peck
          const hop = Math.max(0, Math.sin(now * 3.5 * calm + s.hopPhase))
          const hopY = hop > 0.85 ? Math.sin(((hop - 0.85) / 0.15) * Math.PI) * 0.07 : 0
          const peck = onFeed ? (Math.sin(now * 5.3 + s.hopPhase) > 0.2 ? 0.6 : 0) : Math.sin(now * 2.1 + s.hopPhase) > 0.7 ? 0.25 : 0
          grp.position.set(a.x + (onFeed ? spotX(i) : 0), a.y + hopY, a.z + (onFeed ? spotZ(i) : 0))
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
          s.flightDur = 2.0 + ((i * 0.37) % 1.2)
          s.waitUntil = now + (s.perch === FEED ? 10 + ((i * 3.1 + now) % 8) : 4 + ((i * 2.3 + now) % 7))
          if (s.perch === FEED) s.yaw = Math.atan2(-spotX(i), -spotZ(i)) + Math.PI * 0.5 * Math.sin(i)
          grp.position.set(b.x + (s.perch === FEED ? spotX(i) : 0), b.y, b.z + (s.perch === FEED ? spotZ(i) : 0))
          grp.rotation.set(0, s.yaw, 0)
        } else {
          const u = s.t
          const ax = a.x + (s.perch === FEED ? spotX(i) : 0)
          const az = a.z + (s.perch === FEED ? spotZ(i) : 0)
          const bx = b.x + (s.target === FEED ? spotX(i) : 0)
          const bz = b.z + (s.target === FEED ? spotZ(i) : 0)
          const arc = Math.sin(u * Math.PI) * (1.8 + 0.15 * Math.hypot(bx - ax, bz - az))
          const px = ax + (bx - ax) * u
          const py = a.y + (b.y - a.y) * u + arc
          const pz = az + (bz - az) * u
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
      {/* crumbs scattered in front of grandpa while he feeds the birds */}
      <group ref={crumbRef} visible={false}>
        {CRUMBS.map(([cx, cz], k) => (
          <mesh key={k} geometry={geos.crumb} material={pencil(P.beige)} position={[cx * 1.3, FEED_Y, cz * 1.3]} />
        ))}
      </group>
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
