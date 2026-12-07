import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { BoxGeometry, CircleGeometry } from 'three'
import type { Group } from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow } from '../core/materials'
import { resolveMovement, useWorld } from '../core/store'
import { newFollower, steerTarget, type Follower } from '../core/nav'
import { useCollider } from '../core/useCollider'
import { Character, type CharacterEmote } from './Character'
import { lerpAngle } from './angle'
import { marketPhase } from '../core/phase'
import { BARK_GLYPHS, setGlyph, useBubbleMaterial } from './Bubble'
import { NPCS, type NpcDef, type NpcRoute, type Point } from './npcData'
import { npcPoses } from './npcPoses'
import { occupied, pickActivity, type Activity, type ActivityKind } from '../interact/activities'

const DOING_EMOTE: Partial<Record<ActivityKind, CharacterEmote>> = { wave: 'wave', play: 'dance', sip: 'sip', wish: 'pray', warm: 'warm', pet: 'pet', ring: 'ring' }

const NEAR_DIST = 2.2
const FACE_DIST = 3.5
const WAVE_DIST = 5
const GREET_DIST = 4.5
const GREET_COOLDOWN = 90
const HEAD_DIST = 6

/** Live NPC positions, keyed by id, written by each Speaker every frame. */
type Registry = Record<string, Point>

// the "!" prompt bubble: shared geometry and cached materials instead of fresh ones per NPC
const BUBBLE_DISC = new CircleGeometry(0.2, 20)
const BUBBLE_BAR = new BoxGeometry(0.07, 0.2, 0.01)
const BUBBLE_DOT = new CircleGeometry(0.04, 12)
const CREAM = glow(P.cream, 1)
const RED = glow(P.redDeep, 1)

/** Plain-object registry write (kept out of component scope; plain objects iterate without per-frame allocation). */
function publish(registry: Registry, id: string, p: Point) {
  registry[id] = p
}

const SEP_DIST = 1.1
/** dev only: unreachable waypoints already reported (npc id + waypoint), so the warning is not repeated per frame */
const warnedUnreachable = new Set<string>()
type StepOut = { moving: boolean; yaw: number }

/**
 * Move `p` one step toward (tx, tz) along a path around colliders, nudged away from nearby NPCs so walkers do not
 * stack. Returns true when the goal is reached, unreachable, or the NPC has been stalled for ~1.5 s.
 */
function walkStep(
  p: Point,
  f: Follower,
  stall: { current: number },
  tx: number,
  tz: number,
  speed: number,
  dt: number,
  registry: Registry,
  selfId: string,
  out: StepOut,
  wpIdx: number | string,
): boolean {
  out.moving = false
  const wp = steerTarget(f, p.x, p.z, tx, tz, 0.08)
  if (!wp) {
    // an empty path far from the goal means unreachable (not arrived); keep treating it as done but make it visible in dev
    if (import.meta.env.DEV && f.path.length === 0 && Math.hypot(tx - p.x, tz - p.z) > 0.5) {
      const key = `${selfId}#${wpIdx}`
      if (!warnedUnreachable.has(key)) {
        warnedUnreachable.add(key)
        console.warn(`[npc] ${selfId}: waypoint ${wpIdx} (${tx}, ${tz}) is unreachable from (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`)
      }
    }
    return true
  }
  const ex = wp.x - p.x
  const ez = wp.z - p.z
  const dist = Math.hypot(ex, ez)
  if (dist < 1e-4) return true
  const step = Math.min(dist, speed * dt)
  let vx = (ex / dist) * step
  let vz = (ez / dist) * step
  for (const id in registry) {
    if (id === selfId) continue
    const q = registry[id] as Point
    const dx = p.x - q.x
    const dz = p.z - q.z
    const d2 = dx * dx + dz * dz
    if (d2 < SEP_DIST * SEP_DIST && d2 > 1e-6) {
      const d = Math.sqrt(d2)
      const k = (1 - d / SEP_DIST) * speed * dt * 0.8
      vx += (dx / d) * k
      vz += (dz / d) * k
    }
  }
  const next = resolveMovement(p.x + vx, p.z + vz, 0.4)
  const moved = Math.hypot(next.x - p.x, next.z - p.z)
  const progress = dist - Math.hypot(wp.x - next.x, wp.z - next.z)
  // stalled (pinned, sliding sideways, or oscillating): re-plan once at 0.5 s, give up at 1.5 s
  const prevStall = stall.current
  stall.current = progress < step * 0.2 ? prevStall + dt : 0
  if (prevStall <= 0.5 && stall.current > 0.5) f.version = -1
  if (stall.current > 1.5) {
    stall.current = 0
    return true
  }
  p.x = next.x
  p.z = next.z
  out.moving = moved > 1e-4
  out.yaw = Math.atan2(ex, ez)
  return false
}

function IdleCollider({ x, z }: { x: number; z: number }) {
  useCollider(x, z, 0.4)
  return null
}

/** Stationary partner for a pair (e.g. a couple) that turns to face the main NPC. */
function Companion({ x, z, faceX, faceZ, outfit }: { x: number; z: number; faceX: number; faceZ: number; outfit: NpcDef['outfit'] }) {
  useCollider(x, z, 0.4)
  const yaw = Math.atan2(faceX - x, faceZ - z)
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <Character {...outfit} walking={false} />
    </group>
  )
}

function activeRoute(def: NpcDef, t: number): NpcRoute {
  if (!def.schedule) return def.route
  const ph = marketPhase(t)
  return def.schedule.find((e) => e.phase === ph)?.route ?? def.route
}

function Speaker({ def, registry }: { def: NpcDef; registry: Registry }) {
  const { outfit } = def
  const start: Point = def.route.kind === 'idle' ? def.route : (def.route.points[0] ?? { x: 0, z: 0 })

  const root = useRef<Group>(null)
  const bubble = useRef<Group>(null)
  const barkGroup = useRef<Group>(null)
  const barkMat = useBubbleMaterial()
  const pos = useRef<Point>({ x: start.x, z: start.z })
  const yaw = useRef(def.route.kind === 'idle' ? def.route.rotY : 0)
  const pointIdx = useRef(0)
  const stall = useRef(0)
  const follower = useRef<Follower>(null as unknown as Follower)
  follower.current ??= newFollower()
  const stepRes = useRef<StepOut>(null as unknown as StepOut)
  stepRes.current ??= { moving: false, yaw: 0 }
  const pause = useRef(0)
  const walkingRef = useRef(false)
  const [walking, setWalking] = useState(false)
  const [waving, setWaving] = useState(false)
  const wavingRef = useRef(false)
  const photo = useWorld((s) => s.photo)
  const baseYaw = useRef(def.route.kind === 'idle' ? def.route.rotY : 0)
  const clock = useRef(def.id.length * 3.7)
  const glance = useRef(0)
  const glanceT = useRef(0)
  const look = useRef(0)
  const lastRoute = useRef<NpcRoute>(def.route)
  const scheduleDone = useRef(false)
  const greetedAt = useRef(-1e9)
  const greetUntil = useRef(0)
  const barkUntil = useRef(0)
  const nextBark = useRef(0)
  // a hobby in progress: walking to the spot ('go'), then doing it ('do')
  const act = useRef<{ spot: Activity; stage: 'go' | 'do'; until: number; faceYaw: number; key: string } | null>(null)
  const nextOuting = useRef(0)
  const seatY = useRef(0)
  const [doing, setDoing] = useState<CharacterEmote | null>(null)
  // scheduled NPCs only block the player while they stand still at an idle spot
  const colliderId = useId()
  const hasCollider = useRef(false)
  useEffect(
    () => () => {
      if (hasCollider.current) useWorld.getState().removeCollider(colliderId)
      hasCollider.current = false
    },
    [colliderId],
  )
  const doingRef = useRef<CharacterEmote | null>(null)

  useFrame(({ clock: three }, delta) => {
    const w = useWorld.getState()
    if (w.photo) return
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const now = three.elapsedTime
    const route = activeRoute(def, now)
    if (route !== lastRoute.current) {
      lastRoute.current = route
      pointIdx.current = 0
      pause.current = 0
      stall.current = 0
      scheduleDone.current = false
    }
    const p = pos.current
    const dxp = w.player.x - p.x
    const dzp = w.player.z - p.z
    const d2p = dxp * dxp + dzp * dzp
    const near = d2p < FACE_DIST * FACE_DIST
    const talking = w.dialogue !== null

    // greet once when the player walks up, then not again for a while
    if (!talking && d2p < GREET_DIST * GREET_DIST && now - greetedAt.current > GREET_COOLDOWN) {
      greetedAt.current = now
      greetUntil.current = now + 2.5
      setGlyph(barkMat, '♪')
      barkUntil.current = now + 2.5
    }
    const greeting = now < greetUntil.current

    let moving = false
    let moveYaw: number | null = null
    const sr = stepRes.current
    sr.moving = false
    const cur = act.current
    if (cur && cur.stage === 'do' && now >= cur.until && !talking) {
      // done: stand up from a seat, free the spot and carry on with the route
      if (cur.spot.seat) {
        p.x = cur.spot.x
        p.z = cur.spot.z
        seatY.current = 0
      }
      occupied.delete(cur.spot.id)
      act.current = null
      pause.current = 1.5
      nextOuting.current = now + 25 + Math.random() * 35
    } else if (cur && !near && !talking && !greeting && cur.stage === 'go') {
      const s0 = cur.spot
      const arrived = walkStep(p, follower.current, stall, s0.x, s0.z, 0.95, dt, registry, def.id, sr, cur.key) || Math.hypot(p.x - s0.x, p.z - s0.z) < 0.7
      if (arrived && Math.hypot(p.x - s0.x, p.z - s0.z) > 1.5) {
        // walkStep gave up (pinned or unreachable): drop the outing instead of snapping onto a far-away seat
        sr.moving = false
        occupied.delete(s0.id)
        act.current = null
        pause.current = 1.5
        nextOuting.current = now + 25 + Math.random() * 35
      } else if (arrived) {
        sr.moving = false
        if (s0.seat) {
          p.x = s0.seat.x
          p.z = s0.seat.z
          seatY.current = s0.seat.y
        }
        cur.stage = 'do'
        cur.until = now + s0.secs * (0.8 + Math.random() * 0.5)
        cur.faceYaw = s0.seat ? s0.seat.rotY : Math.atan2(s0.tx - p.x, s0.tz - p.z)
        s0.perform(d2p < 12 * 12)
      }
      if (sr.moving) {
        moving = true
        moveYaw = sr.yaw
      }
    }
    if (!act.current && def.hobbies && route.kind === 'wander' && now > nextOuting.current && !near && !talking) {
      if (nextOuting.current === 0) nextOuting.current = now + 8 + Math.random() * 20
      else {
        nextOuting.current = now + 10
        const spot = pickActivity(def.hobbies, p.x, p.z, 26, w.player)
        if (spot) {
          occupied.set(spot.id, def.id)
          act.current = { spot, stage: 'go', until: 0, faceYaw: 0, key: `hobby:${spot.id}` }
          follower.current.version = -1
          stall.current = 0
        }
      }
    }
    const doNow = act.current?.stage === 'do' ? act.current : null
    const wantDoing: CharacterEmote | null = doNow ? (doNow.spot.seat ? 'sit' : (DOING_EMOTE[doNow.spot.kind] ?? null)) : null
    if (doingRef.current !== wantDoing) {
      doingRef.current = wantDoing
      setDoing(wantDoing)
    }
    if (!near && !talking && !greeting && !act.current) {
      if (route.kind === 'wander' && route.points.length > 0) {
        if (pause.current > 0) {
          pause.current -= dt
        } else {
          const pt = route.points[pointIdx.current % route.points.length]
          if (pt && walkStep(p, follower.current, stall, pt.x, pt.z, route.speed, dt, registry, def.id, sr, pointIdx.current % route.points.length)) {
            pointIdx.current = (pointIdx.current + 1) % route.points.length
            pause.current = 1 + Math.random() * 2
          }
        }
      } else if (def.schedule && route.kind === 'idle' && !scheduleDone.current) {
        if (walkStep(p, follower.current, stall, route.x, route.z, 0.9, dt, registry, def.id, sr, 'schedule')) {
          scheduleDone.current = true
        }
      }
      if (sr.moving) {
        moving = true
        moveYaw = sr.yaw
      }
    }

    // Face the player when close, otherwise the idle default or the walk direction.
    const wantWave = (w.emote === 'wave' && !talking && d2p < WAVE_DIST * WAVE_DIST) || greeting
    if (wavingRef.current !== wantWave) {
      wavingRef.current = wantWave
      setWaving(wantWave)
    }
    if (doNow && !moving) baseYaw.current = doNow.faceYaw
    else if (route.kind === 'idle' && !moving) baseYaw.current = route.rotY
    else if (moveYaw !== null) baseYaw.current = moveYaw
    let offset = 0
    if (!moving) {
      if (def.idle === 'sway') offset = Math.sin(clock.current * 1.3) * 0.18
      else if (def.idle === 'look') {
        glanceT.current -= dt
        if (glanceT.current <= 0) {
          glanceT.current = 2 + Math.random() * 3
          glance.current = (Math.random() - 0.5) * 1.4
        }
        offset = glance.current
      }
    }
    const toPlayer = Math.atan2(dxp, dzp)
    const faceYaw = near || wantWave ? toPlayer : baseYaw.current + offset
    yaw.current = lerpAngle(yaw.current, faceYaw, 1 - Math.exp(-6 * dt))

    // the head leads: it looks at a nearby player before the body turns (clamped so the neck stays sane)
    let headTarget = 0
    if (d2p < HEAD_DIST * HEAD_DIST) {
      const rel = Math.atan2(Math.sin(toPlayer - yaw.current), Math.cos(toPlayer - yaw.current))
      headTarget = Math.max(-1, Math.min(1, rel))
    }
    look.current += (headTarget - look.current) * (1 - Math.exp(-5 * dt))

    // ambient bark: a small glyph bubble now and then, more often when a neighbour is close ("chatter")
    if (nextBark.current === 0) nextBark.current = now + 6 + Math.random() * 25
    if (now > nextBark.current && now > barkUntil.current) {
      let neighbour = false
      for (const id in registry) {
        const q = registry[id] as Point
        if (id !== def.id && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 3.5 * 3.5) neighbour = true
      }
      nextBark.current = now + (neighbour ? 7 + Math.random() * 6 : 20 + Math.random() * 20)
      if (d2p < 10 * 10) {
        const g = neighbour ? BARK_GLYPHS[Math.floor(Math.random() * 3)] : BARK_GLYPHS[Math.floor(Math.random() * BARK_GLYPHS.length)]
        setGlyph(barkMat, g ?? '…')
        barkUntil.current = now + 3
      }
    }

    const g = root.current
    if (g) {
      const rink = LAYOUT.iceRink
      const onIce =
        Math.abs(p.x - rink.x) < rink.width / 2 && Math.abs(p.z - rink.z) < rink.depth / 2
      g.position.set(p.x, seatY.current || (onIce ? 0.1 : 0), p.z)
      g.rotation.y = yaw.current
    }
    publish(registry, def.id, p)
    if (def.schedule) {
      const standing = route.kind === 'idle' && scheduleDone.current && !act.current && !moving
      if (standing && !hasCollider.current) {
        useWorld.getState().addCollider({ id: colliderId, x: p.x, z: p.z, r: 0.4 })
        hasCollider.current = true
      } else if (!standing && hasCollider.current && (route.kind !== 'idle' || !scheduleDone.current)) {
        useWorld.getState().removeCollider(colliderId)
        hasCollider.current = false
      }
    }
    const pose = npcPoses.get(def.id)
    if (pose) {
      pose.x = p.x
      pose.z = p.z
      pose.yaw = yaw.current
      pose.moving = moving
    } else {
      npcPoses.set(def.id, { x: p.x, z: p.z, yaw: yaw.current, moving })
    }

    if (walkingRef.current !== moving) {
      walkingRef.current = moving
      setWalking(moving)
    }

    const prompt = w.nearbyNpc?.id === def.id && !talking
    if (bubble.current) bubble.current.visible = prompt
    if (barkGroup.current) barkGroup.current.visible = !prompt && !talking && now < barkUntil.current
  })

  return (
    <group ref={root} position={[start.x, 0, start.z]}>
      <Character {...outfit} walking={walking} emote={doing ?? (waving ? 'wave' : null)} paused={photo} lookRef={look} />
      <Billboard ref={barkGroup} position={[0, 1.85, 0]} visible={false}>
        <mesh material={barkMat}>
          <planeGeometry args={[0.4, 0.4]} />
        </mesh>
      </Billboard>
      <Billboard ref={bubble} position={[0, 1.85, 0]} visible={false}>
        <mesh geometry={BUBBLE_DISC} material={CREAM} />
        <mesh position={[0, 0.03, 0.002]} geometry={BUBBLE_BAR} material={RED} />
        <mesh position={[0, -0.11, 0.003]} geometry={BUBBLE_DOT} material={RED} />
      </Billboard>
      {def.route.kind === 'idle' && !def.schedule && <IdleCollider x={def.route.x} z={def.route.z} />}
    </group>
  )
}

/**
 * All market NPCs. Also tracks which NPC is closest to the player and publishes
 * it to the store (only changes when the answer changes).
 */
export function Npcs() {
  const registry = useMemo<Registry>(() => ({}), [])

  useFrame(() => {
    const { player, playerYaw, nearbyNpc, setNearbyNpc } = useWorld.getState()
    const fx = Math.sin(playerYaw)
    const fz = Math.cos(playerYaw)
    // Score = distance, minus a bonus for who you face, plus a penalty for passers-by so stall keepers
    // win over wanderers and ties are deterministic. The current target gets a small stickiness bonus.
    let best: NpcDef | null = null
    let bestScore = Infinity
    for (const def of NPCS) {
      const p = registry[def.id]
      if (!p) continue
      const dx = p.x - player.x
      const dz = p.z - player.z
      const d = Math.sqrt(dx * dx + dz * dz)
      if (d >= NEAR_DIST) continue
      const facing = d > 0.01 ? (dx * fx + dz * fz) / d : 1
      let score = d - 0.5 * Math.max(0, facing)
      if (def.route.kind === 'wander') score += 0.3
      if (nearbyNpc?.id === def.id) score -= 0.3
      if (score < bestScore) {
        bestScore = score
        best = def
      }
    }
    setNearbyNpc(best ? { id: best.id, name: best.name } : null)
  })

  return (
    <>
      {NPCS.map((def) => (
        <Fragment key={def.id}>
          <Speaker def={def} registry={registry} />
          {def.companion && def.route.kind === 'idle' && (
            <Companion
              x={def.companion.x}
              z={def.companion.z}
              faceX={def.route.x}
              faceZ={def.route.z}
              outfit={def.companion.outfit}
            />
          )}
        </Fragment>
      ))}
    </>
  )
}
