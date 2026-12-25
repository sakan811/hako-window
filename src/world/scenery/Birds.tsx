import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { pencil } from '../core/materials'
import { rng } from './util'
import { quality } from '../core/quality'
import { useWorld } from '../core/store'
import { marketPhase } from '../core/phase'
import { NPCS } from '../characters/npcData'
import { npcPoses } from '../characters/npcPoses'
import { FEEDER_GRANDPA } from '../sim/ids'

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

interface SparrowState {
  x: number
  z: number
  startX: number
  startZ: number
  targetX: number
  targetZ: number
  yaw: number
  mode: 'peck' | 'hop' | 'flutter'
  t: number
  dur: number
  arc: number
  seed: number
}

const BIRD_COUNT = 10
const SPARROW_COUNT = 4
// Clear patch on the +z side of the chestnut cart, well away from cart colliders (r 0.45) and buyer spot (+x end)
const SPARROW_HOME_X = LAYOUT.chestnutCart.x - 0.15
const SPARROW_HOME_Z = LAYOUT.chestnutCart.z + 1.05
const SPARROW_CRUMBS: ReadonlyArray<[number, number]> = [
  [-0.22, -0.1],
  [0.14, 0.08],
  [-0.04, 0.2],
  [0.26, -0.14],
  [-0.3, 0.16],
  [0.04, -0.2],
]

// Grandpa feeds the pigeons: while he stands at his scheduled idle spot, a ground perch appears at his feet (crumbs in
// front of him), a few birds land and peck there, and they scatter when someone walks close. Read from his NpcDef and
// his live pose, so moving his schedule moves the crumbs.
const FEEDER_ID = FEEDER_GRANDPA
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
    { x: LAYOUT.cocoaHut.x - 1.1, y: 3.2, z: LAYOUT.cocoaHut.z + 1.2 },
    { x: LAYOUT.bandstand.x + 1.5, y: 3.4, z: LAYOUT.bandstand.z - 1.2 },
    { x: LAYOUT.shrine.x - 1.8, y: 2.9, z: LAYOUT.shrine.z + 1.4 },
    { x: LAYOUT.bigTree.x + 1.15, y: 0.94, z: LAYOUT.bigTree.z + 1.15 },
  )
  return out
}

/** Tiny stylized winter birds (robins & sparrows) that perch, hop, and flutter between landmarks. */
export function Birds({ bounds }: { bounds?: Bounds }) {
  const perches = useMemo(() => buildPerches().filter((p) => inBounds(bounds, p.x, p.z)), [bounds])
  const hasFeeder = FEED_SPOT !== null && inBounds(bounds, FEED_SPOT.x, FEED_SPOT.z)
  const hasSparrows = inBounds(bounds, SPARROW_HOME_X, SPARROW_HOME_Z)
  // the feeder perch is one past the static ones: on the ground in front of grandpa, moved every frame
  const regular = perches.length
  const FEED = regular
  const feedPerch = useRef<Perch>({ x: FEED_SPOT?.x ?? 0, y: FEED_Y, z: FEED_SPOT?.z ?? 0 })
  const perchAt = (k: number): Perch | undefined => (k === FEED ? feedPerch.current : perches[k])
  const states = useMemo<BirdState[]>(() => {
    const r = rng(404)
    return Array.from({ length: Math.min(BIRD_COUNT, regular) }, (_, i) => {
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

  const sparrowStates = useMemo<SparrowState[]>(() => {
    const r = rng(709)
    return Array.from({ length: hasSparrows ? SPARROW_COUNT : 0 }, (_, i) => {
      const a = (i / SPARROW_COUNT) * Math.PI * 2 + 0.4
      const rad = 0.24 + (i % 2) * 0.14
      const sx = SPARROW_HOME_X + Math.cos(a) * rad
      const sz = SPARROW_HOME_Z + Math.sin(a) * rad
      return {
        x: sx,
        z: sz,
        startX: sx,
        startZ: sz,
        targetX: sx,
        targetZ: sz,
        yaw: Math.atan2(SPARROW_HOME_X - sx, SPARROW_HOME_Z - sz),
        mode: 'peck',
        t: r() * 1.4,
        dur: 1.8 + r() * 1.8,
        arc: 0.06,
        seed: r() * 6.28,
      }
    })
  }, [hasSparrows])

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
    // tiny handmade winter sparrow geometries (feet touch y = 0)
    const sparrowBody = new THREE.SphereGeometry(0.085, 8, 6)
    sparrowBody.scale(0.9, 0.85, 1.25)
    const sparrowBelly = new THREE.SphereGeometry(0.072, 7, 5)
    sparrowBelly.scale(0.88, 0.72, 1.05)
    const sparrowHead = new THREE.SphereGeometry(0.058, 8, 6)
    const sparrowCap = new THREE.SphereGeometry(0.052, 7, 5)
    sparrowCap.scale(0.95, 0.6, 1.05)
    const sparrowBeak = new THREE.ConeGeometry(0.018, 0.05, 4)
    sparrowBeak.rotateX(Math.PI / 2)
    const sparrowWing = new THREE.BoxGeometry(0.12, 0.018, 0.085)
    sparrowWing.translate(0.06, 0, 0)
    const sparrowTail = new THREE.BoxGeometry(0.045, 0.016, 0.1)
    const sparrowFoot = new THREE.BoxGeometry(0.014, 0.045, 0.03)
    const nutCrumb = new THREE.SphereGeometry(0.028, 5, 4)
    return {
      body,
      head,
      beak,
      wing,
      tail,
      crumb,
      sparrowBody,
      sparrowBelly,
      sparrowHead,
      sparrowCap,
      sparrowBeak,
      sparrowWing,
      sparrowTail,
      sparrowFoot,
      nutCrumb,
    }
  }, [])

  useEffect(
    () => () => {
      geos.body.dispose()
      geos.head.dispose()
      geos.beak.dispose()
      geos.wing.dispose()
      geos.tail.dispose()
      geos.crumb.dispose()
      geos.sparrowBody.dispose()
      geos.sparrowBelly.dispose()
      geos.sparrowHead.dispose()
      geos.sparrowCap.dispose()
      geos.sparrowBeak.dispose()
      geos.sparrowWing.dispose()
      geos.sparrowTail.dispose()
      geos.sparrowFoot.dispose()
      geos.nutCrumb.dispose()
    },
    [geos],
  )

  const birdRefs = useRef<Array<THREE.Group | null>>([])
  const wingLRefs = useRef<Array<THREE.Mesh | null>>([])
  const wingRRefs = useRef<Array<THREE.Mesh | null>>([])
  const statesRef = useRef(states)
  const sparrowRefs = useRef<Array<THREE.Group | null>>([])
  const sparrowWingLRefs = useRef<Array<THREE.Mesh | null>>([])
  const sparrowWingRRefs = useRef<Array<THREE.Mesh | null>>([])
  const sparrowStatesRef = useRef(sparrowStates)
  const crumbRef = useRef<THREE.Group>(null)
  const birdTime = useRef(0)
  const feed = useRef({ active: false, scatterUntil: 0, nextCheck: 0 })
  // each bird's offset round the crumbs, so they do not stand in one spot
  const spotX = (i: number) => Math.cos(i * 2.4) * (0.22 + (i % 3) * 0.1)
  const spotZ = (i: number) => Math.sin(i * 2.4) * (0.22 + (i % 3) * 0.1)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    if (useWorld.getState().photoPaused) return
    // their own clock: it starts with the district (so they do not all take off at once) and stands still in a paused photo
    birdTime.current += dt
    const now = birdTime.current
    const calm = motion.reduced ? 0.35 : 1
    const list = statesRef.current

    // ---- the feeder perch: on while grandpa stands still at his scheduled spot ----
    const fp = feedPerch.current
    const fd = feed.current
    const pose = npcPoses.get(FEEDER_ID)
    const standing =
      hasFeeder && !!pose && !!FEED_SPOT && marketPhase(clock.elapsedTime) === FEED_PHASE && !pose.moving && Math.hypot(pose.x - FEED_SPOT.x, pose.z - FEED_SPOT.z) < 0.8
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
      // fewer birds on weak devices (tier 2 shows all)
      const shown = quality.level === 0 ? 5 : quality.level === 1 ? 7 : list.length
      if (grp.visible !== i < shown) grp.visible = i < shown
      if (i >= shown) continue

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

    // ---- winter sparrows hopping, pecking crumbs and fluttering near the chestnut cart ----
    const sparrows = sparrowStatesRef.current
    for (let i = 0; i < sparrows.length; i++) {
      const sp = sparrows[i]
      const grp = sparrowRefs.current[i]
      if (!sp || !grp) continue
      sp.t += dt * calm
      const wl = sparrowWingLRefs.current[i]
      const wr = sparrowWingRRefs.current[i]

      if (sp.mode === 'peck') {
        if (sp.t >= sp.dur) {
          // pick next crumb offset inside the safe patch (radius <= 0.42 m)
          const hash = Math.sin(now * 9.7 + i * 5.3 + sp.seed) * 0.5 + 0.5
          const angle = hash * Math.PI * 2
          const rad = 0.12 + ((hash * 7.3) % 1) * 0.3
          sp.startX = sp.x
          sp.startZ = sp.z
          sp.targetX = SPARROW_HOME_X + Math.cos(angle) * rad
          sp.targetZ = SPARROW_HOME_Z + Math.sin(angle) * rad
          sp.yaw = Math.atan2(sp.targetX - sp.startX, sp.targetZ - sp.startZ)
          const doFlutter = !motion.reduced && ((hash * 11.1) % 1) < 0.28
          sp.mode = doFlutter ? 'flutter' : 'hop'
          sp.t = 0
          sp.dur = doFlutter ? 0.65 + (i % 2) * 0.15 : 0.38 + (i % 2) * 0.08
          sp.arc = doFlutter ? 0.18 + (i % 3) * 0.04 : 0.055
        } else {
          const peckWave = Math.sin(now * 6.2 * calm + sp.seed)
          const peck = peckWave > 0.35 ? ((peckWave - 0.35) / 0.65) * 0.55 : 0
          const lookSide = Math.sin(now * 1.4 * calm + sp.seed) * 0.25
          grp.position.set(sp.x, 0, sp.z)
          grp.rotation.set(peck, sp.yaw + lookSide, 0)
          if (wl) wl.rotation.z = -0.12
          if (wr) wr.rotation.z = 0.12
        }
      } else {
        const u = Math.min(1, sp.t / sp.dur)
        sp.x = sp.startX + (sp.targetX - sp.startX) * u
        sp.z = sp.startZ + (sp.targetZ - sp.startZ) * u
        const y = sp.mode === 'flutter' ? Math.sin(u * Math.PI) * sp.arc : Math.abs(Math.sin(u * Math.PI * 2)) * sp.arc
        grp.position.set(sp.x, y, sp.z)
        grp.rotation.set(sp.mode === 'flutter' ? -Math.cos(u * Math.PI) * 0.25 : 0.12, sp.yaw, 0)
        const flap = sp.mode === 'flutter' ? Math.sin(now * 28 + i * 2.1) * 0.78 * calm : Math.sin(u * Math.PI * 2) * 0.22 * calm
        if (wl) wl.rotation.z = flap
        if (wr) wr.rotation.z = -flap
        if (u >= 1) {
          sp.x = sp.targetX
          sp.z = sp.targetZ
          sp.mode = 'peck'
          sp.t = 0
          sp.dur = 1.6 + ((Math.sin(now * 5.1 + i * 3.7) * 0.5 + 0.5) * 2.2)
          grp.position.set(sp.x, 0, sp.z)
          grp.rotation.set(0, sp.yaw, 0)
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
            name="animated"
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
      {/* roasted-chestnut crumbs and winter sparrows near the chestnut cart */}
      <group position={[SPARROW_HOME_X, 0, SPARROW_HOME_Z]} visible={hasSparrows}>
        {SPARROW_CRUMBS.map(([cx, cz], k) => (
          <mesh key={k} geometry={geos.nutCrumb} material={pencil(k % 2 === 0 ? P.beige : P.clay)} position={[cx, 0.025, cz]} />
        ))}
      </group>
      {sparrowStates.map((sp, i) => (
        <group
          key={`sparrow-${i}`}
          name="animated"
          ref={(el) => {
            sparrowRefs.current[i] = el
          }}
          position={[sp.x, 0, sp.z]}
          rotation={[0, sp.yaw, 0]}
        >
          <mesh geometry={geos.sparrowFoot} material={pencil(P.woodDark)} position={[0.028, 0.0225, 0.01]} />
          <mesh geometry={geos.sparrowFoot} material={pencil(P.woodDark)} position={[-0.028, 0.0225, 0.01]} />
          <mesh geometry={geos.sparrowBody} material={pencil(P.clay)} position={[0, 0.085, 0]} castShadow />
          <mesh geometry={geos.sparrowBelly} material={pencil(P.beige)} position={[0, 0.068, 0.015]} />
          <mesh geometry={geos.sparrowHead} material={pencil(P.clay)} position={[0, 0.145, 0.065]} castShadow />
          <mesh geometry={geos.sparrowCap} material={pencil(P.woodDark)} position={[0, 0.175, 0.055]} />
          <mesh geometry={geos.sparrowBeak} material={pencil(P.tangerine)} position={[0, 0.14, 0.13]} />
          <mesh geometry={geos.sparrowTail} material={pencil(P.woodDark)} position={[0, 0.095, -0.12]} rotation={[0.35, 0, 0]} />
          <mesh
            ref={(el) => {
              sparrowWingLRefs.current[i] = el
            }}
            geometry={geos.sparrowWing}
            material={pencil(P.woodDark)}
            position={[0.048, 0.105, 0]}
          />
          <mesh
            ref={(el) => {
              sparrowWingRRefs.current[i] = el
            }}
            geometry={geos.sparrowWing}
            material={pencil(P.woodDark)}
            position={[-0.048, 0.105, 0]}
            scale={[-1, 1, 1]}
          />
        </group>
      ))}
    </group>
  )
}
