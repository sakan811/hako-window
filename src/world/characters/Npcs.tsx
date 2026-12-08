import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { CylinderGeometry, MeshBasicMaterial, RingGeometry } from 'three'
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
import { spawn } from '../interact/bursts'

const DOING_EMOTE: Partial<Record<ActivityKind, CharacterEmote>> = { wave: 'wave', play: 'dance', sip: 'sip', wish: 'pray', warm: 'warm', pet: 'pet', ring: 'ring' }

/** Activity sounds play only for NPCs this close to the camera focus. */
const AUDIBLE_DIST = 14
/** Glyph barks show only within this distance of the camera focus. */
const BARK_DIST = 22
/** Standing NPCs glance at a neighbour this close. */
const HEAD_DIST = 3.5
/** Bystanders this close to someone doing an activity glance over at them. */
const REACT_DIST = 5
/** Chance a bystander also shows a small heart / note. */
const REACT_BURST = 0.18
/** A press that moved more than this (px) was a camera drag, not a click on a person. */
const CLICK_PX = 6

/** Live NPC positions, keyed by id, written by each Speaker every frame. */
type Registry = Record<string, Point>

// shared by every NPC: an invisible pick capsule (clicks and hover hit this, not the whole character)
// and the gold ring shown under the person the camera follows
const HIT_GEO = new CylinderGeometry(0.42, 0.42, 1.8, 8)
const HIT_MAT = new MeshBasicMaterial({ visible: false })
const RING_GEO = new RingGeometry(0.42, 0.52, 32).rotateX(-Math.PI / 2)
const RING_MAT = glow(P.goldLight, 1.2)

function onPick(id: string) {
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (e.delta > CLICK_PX) return
      e.stopPropagation()
      useWorld.getState().setWatching(id)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      useWorld.getState().setHovered(id)
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      const w = useWorld.getState()
      if (w.hovered === id) w.setHovered(null)
      document.body.style.cursor = ''
    },
  }
}

/** Plain-object registry write (kept out of component scope; plain objects iterate without per-frame allocation). */
function publish(registry: Registry, id: string, p: Point) {
  registry[id] = p
}

/** The latest activity someone started (who, where); `seq` bumps per event so each Speaker reacts once, O(1) per frame. */
const lastAct = { seq: 0, x: 0, z: 0, by: '' }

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
  const ring = useRef<Group>(null)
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
  const photo = useWorld((s) => s.photo)
  const baseYaw = useRef(def.route.kind === 'idle' ? def.route.rotY : 0)
  const clock = useRef(def.id.length * 3.7)
  const glance = useRef(0)
  const glanceT = useRef(0)
  const look = useRef(0)
  const lastRoute = useRef<NpcRoute>(def.route)
  const scheduleDone = useRef(false)
  // who to glance at while standing: a nearby NPC, re-picked every couple of seconds
  const glanceAt = useRef<Point | null>(null)
  const nextGlanceAt = useRef(0)
  // bystander reaction: the last activity event seen, the point to look at and until when
  const seenAct = useRef(lastAct.seq)
  const reactPt = useRef<Point>({ x: 0, z: 0 })
  const reactUntil = useRef(0)
  const barkUntil = useRef(0)
  const nextBark = useRef(0)
  // a hobby in progress: walking to the spot ('go'), then doing it ('do')
  const act = useRef<{ spot: Activity; stage: 'go' | 'do'; until: number; faceYaw: number; key: string } | null>(null)
  const nextOuting = useRef(0)
  const seatY = useRef(0)
  const [doing, setDoing] = useState<CharacterEmote | null>(null)
  // scheduled NPCs only block other walkers while they stand still at an idle spot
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
  const pick = useMemo(() => onPick(def.id), [def.id])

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
    const dxf = w.focus.x - p.x
    const dzf = w.focus.z - p.z
    const d2f = dxf * dxf + dzf * dzf

    let moving = false
    let moveYaw: number | null = null
    const sr = stepRes.current
    sr.moving = false
    const cur = act.current
    if (cur && cur.stage === 'do' && now >= cur.until) {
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
    } else if (cur && cur.stage === 'go') {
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
        s0.perform(d2f < AUDIBLE_DIST * AUDIBLE_DIST)
        lastAct.seq++
        lastAct.x = p.x
        lastAct.z = p.z
        lastAct.by = def.id
      }
      if (sr.moving) {
        moving = true
        moveYaw = sr.yaw
      }
    }
    if (!act.current && def.hobbies && route.kind === 'wander' && now > nextOuting.current) {
      if (nextOuting.current === 0) nextOuting.current = now + 8 + Math.random() * 20
      else {
        nextOuting.current = now + 10
        const spot = pickActivity(def.hobbies, p.x, p.z, 26)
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
    if (!act.current) {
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

    // Face the activity, the idle default or the walk direction.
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
    yaw.current = lerpAngle(yaw.current, baseYaw.current + offset, 1 - Math.exp(-6 * dt))

    // someone nearby just started an activity: look over for 2-3 s, now and then with a little heart or note
    if (seenAct.current !== lastAct.seq) {
      seenAct.current = lastAct.seq
      const ax = lastAct.x - p.x
      const az = lastAct.z - p.z
      const d2a = ax * ax + az * az
      if (lastAct.by !== def.id && act.current?.stage !== 'do' && d2a < REACT_DIST * REACT_DIST && d2a > 0.36) {
        reactPt.current.x = lastAct.x
        reactPt.current.z = lastAct.z
        glanceAt.current = reactPt.current
        reactUntil.current = now + 2 + Math.random()
        nextGlanceAt.current = reactUntil.current
        if (Math.random() < REACT_BURST && d2f < BARK_DIST * BARK_DIST) {
          spawn({ kind: Math.random() < 0.5 ? 'heart' : 'note', x: p.x, y: 2.0, z: p.z, n: 1 })
        }
      }
    }
    // standing still, the head turns toward the nearest neighbour now and then (clamped so the neck stays sane)
    if (now > nextGlanceAt.current) {
      nextGlanceAt.current = now + 1.5 + Math.random() * 2
      let best: Point | null = null
      let bestD2 = HEAD_DIST * HEAD_DIST
      for (const id in registry) {
        if (id === def.id) continue
        const q = registry[id] as Point
        const d2 = (q.x - p.x) ** 2 + (q.z - p.z) ** 2
        if (d2 < bestD2) {
          bestD2 = d2
          best = q
        }
      }
      glanceAt.current = best
    }
    let headTarget = 0
    const ga = glanceAt.current
    if (ga && (!moving || now < reactUntil.current)) {
      const to = Math.atan2(ga.x - p.x, ga.z - p.z)
      const rel = Math.atan2(Math.sin(to - yaw.current), Math.cos(to - yaw.current))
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
      if (d2f < BARK_DIST * BARK_DIST) {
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

    const watched = w.watching === def.id
    if (ring.current) ring.current.visible = watched
    if (barkGroup.current) barkGroup.current.visible = !watched && now < barkUntil.current
  })

  return (
    <group ref={root} position={[start.x, 0, start.z]}>
      <Character {...outfit} walking={walking} emote={doing} paused={photo} lookRef={look} />
      <mesh geometry={HIT_GEO} material={HIT_MAT} position={[0, 0.9, 0]} {...pick} />
      {/* follow ring: above the walk-in floors (top 0.06) and >= 10 mm clear of ground decals (~0.03), so it never hides or flickers */}
      <group ref={ring} visible={false}>
        <mesh geometry={RING_GEO} material={RING_MAT} position={[0, 0.075, 0]} />
      </group>
      <Billboard ref={barkGroup} position={[0, 1.85, 0]} visible={false}>
        <mesh material={barkMat}>
          <planeGeometry args={[0.4, 0.4]} />
        </mesh>
      </Billboard>
      {def.route.kind === 'idle' && !def.schedule && <IdleCollider x={def.route.x} z={def.route.z} />}
    </group>
  )
}

/** All market NPCs. Click one to have the camera follow it (CameraRig) and overhear what it says (HUD). */
export function Npcs() {
  const registry = useMemo<Registry>(() => ({}), [])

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
