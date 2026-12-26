import { canSee, findPath, isFree } from '../core/nav'
import { LAYOUT } from '../core/layout'
import { ACTIVITIES, occupied, type Activity, type ActivityKind } from '../interact/activities'
import { spawn } from '../interact/bursts'
import type { Point } from '../characters/npcData'
import { RIDE_SLOTS, rideSeatPose, type RideKind } from '../props/rideState'
import { audible, clearCarry, dist, feel, fill, giveCarry, goAll, goTo, join, leave, notice, puff, rnd, say, sim, wait, walkStep, yawTo, type Agent, type Gen, type PerformanceKind, type Script, type Stage } from './core'
import { TALKS } from './talks'
import type { Emote, Need, Story, StoryStep, Talk } from './types'
import { lampCue, lampGoal } from './lamplight'
import { dog } from './dog'
import { overhead, type GatherPlan, type ProcessionPlan } from './cues'

/** What doing an activity looks like, and which needs it fills. */
const DOING: Partial<Record<ActivityKind, Emote>> = {
  wave: 'wave', play: 'dance', sip: 'sip', wish: 'pray', warm: 'warm', pet: 'pet', ring: 'ring', admire: 'lookup', post: 'point',
}
export const FILLS: Record<ActivityKind, Partial<Record<Need, number>>> = {
  sit: { rest: 0.7 }, sip: { food: 0.5, warmth: 0.3 }, warm: { warmth: 0.7 }, wish: { fun: 0.55, warmth: 0.1 }, watch: { fun: 0.4 }, admire: { fun: 0.35 },
  play: { fun: 0.6 }, wave: { fun: 0.3 }, pet: { fun: 0.4, company: 0.2 }, ring: { fun: 0.4 }, post: { company: 0.2, fun: 0.2 },
}

const KID_PACE = 1.35
export const pace = (a: Agent) => {
  const base = a.def.route.kind === 'wander' ? Math.max(0.7, a.def.route.speed) : a.person.role === 'kid' ? KID_PACE : 0.95
  return sim.heavySnow ? base * 1.12 : base
}
const name = (a: Agent) => a.def.name

/** Turn to face someone or something. */
function face(a: Agent, p: Point): void {
  a.faceYaw = yawTo(a, p)
}

// ---------------- doing things alone ----------------

const SNACK_ACTIVITIES = new Set(['imagawayaki', 'chestnuts', 'gingerbread', 'yakitori'])
const CUP_ACTIVITIES = new Set(['cocoa', 'pub-pint', 'tea-sip', 'vending-0', 'vending-1', 'table-0', 'table-1', 'mulled-wine', 'izakaya-sake', 'konbini-oden', 'hut-cocoa'])

function grantActivityProp(a: Agent, spot: Activity): void {
  if (spot.id === 'omikuji') giveCarry(a, 'omikuji', rnd(22, 36))
  else if (SNACK_ACTIVITIES.has(spot.id)) giveCarry(a, 'snack', rnd(20, 34))
  else if (CUP_ACTIVITIES.has(spot.id)) giveCarry(a, 'cup', rnd(22, 38))
}

/** Someone else already holds this spot (two scripts picked it in the same tick): the late one gives up instead of overwriting the claim. */
function heldByOther(a: Agent, spotId: string): boolean {
  const holder = occupied.get(spotId)
  return holder !== undefined && holder !== a.id
}

export function* doActivity(a: Agent, spot: Activity): Gen {
  if (spot.id === 'barrel-organ' || spot.id === 'bandstand') {
    yield* performAtStage(a, spot)
    return
  }
  if (heldByOther(a, spot.id)) return
  occupied.set(spot.id, a.id)
  try {
    a.status = `off to ${spot.label}`
    const far = dist(a, spot) > 36
    if (!(yield* goTo(a, spot.x, spot.z, far ? Math.max(1.05, pace(a)) : pace(a), 0.7, far ? 105 : 65))) return
    yield* enjoy(a, spot)
  } finally {
    stopEnjoying(a, spot)
  }
}

function* enjoy(a: Agent, spot: Activity): Gen {
  a.status = `stopping to ${spot.label}`
  if (spot.seat) {
    a.x = spot.seat.x
    a.z = spot.seat.z
    a.y = spot.seat.y
    a.faceYaw = spot.seat.rotY
  } else face(a, { x: spot.tx, z: spot.tz })
  a.emote = spot.seat ? 'sit' : (DOING[spot.kind] ?? null)
  spot.perform(audible(a))
  notice(a)
  yield* wait(spot.secs * rnd(0.8, 1.3))
  for (const [n, v] of Object.entries(FILLS[spot.kind])) fill(a, n as Need, v)
  grantActivityProp(a, spot)
  feel(a, 'happy')
}

/** Play at the barrel organ or bandstand, opening a live stage so passers-by gather in a semi-circle. */
export function* performAtStage(a: Agent, spot: Activity): Gen {
  if (heldByOther(a, spot.id)) return
  occupied.set(spot.id, a.id)
  clearCarry(a)
  const kind: PerformanceKind = spot.id === 'barrel-organ' ? 'organ' : 'carol'
  const stageYaw = spot.id === 'barrel-organ' ? 0 : Math.PI / 4
  try {
    a.status = `off to ${spot.label}`
    const far = dist(a, spot) > 36
    if (!(yield* goTo(a, spot.x, spot.z, far ? Math.max(1.05, pace(a)) : pace(a), 0.7, far ? 105 : 65))) return
    const stage: Stage = {
      id: spot.id,
      kind,
      x: spot.x,
      z: spot.z,
      yaw: stageYaw,
      performer: a,
      audience: new Map(),
      phraseSeq: 0,
    }
    sim.stages.set(spot.id, stage)
    a.status = spot.id === 'barrel-organ' ? 'cranking the barrel organ' : 'playing at the bandstand'
    notice(a)
    for (let phrase = 0; phrase < 2; phrase++) {
      face(a, { x: spot.tx, z: spot.tz })
      a.emote = spot.id === 'barrel-organ' ? 'cook' : 'strum'
      if (phrase === 0) spot.perform(audible(a))
      const phraseEnd = sim.t + rnd(8, 11)
      while (sim.t < phraseEnd) {
        puff({ x: spot.tx, z: spot.tz }, 'note', 1 + Math.min(2, stage.audience.size), 1.9)
        yield* wait(2.4)
      }
      stage.phraseSeq++
      a.faceYaw = stageYaw
      a.emote = 'bow'
      yield* wait(2.0)
    }
    fill(a, 'fun', 0.7)
    fill(a, 'company', 0.3)
    feel(a, 'happy', 8)
  } finally {
    sim.stages.delete(spot.id)
    stopEnjoying(a, spot)
  }
}

function stopEnjoying(a: Agent, spot: Activity): void {
  if (a.y > 0 && spot.seat) {
    a.x = spot.x
    a.z = spot.z
    a.y = 0
  }
  if (occupied.get(spot.id) === a.id) occupied.delete(spot.id)
}

/** Stop and watch the fireworks. */
export function* gaze(a: Agent): Gen {
  a.status = 'watching the fireworks'
  yield* wait(rnd(0, 1.5))
  a.faceYaw = yawTo(a, { x: 0, z: LAYOUT.river.z - 4 })
  while (sim.t < sim.showUntil) {
    a.emote = Math.random() < 0.35 ? (a.person.role === 'kid' ? 'cheer' : 'clap') : 'lookup'
    feel(a, 'surprised', 3)
    yield* wait(rnd(2, 4))
  }
  fill(a, 'fun', 0.5)
  a.emote = null
  feel(a, 'happy', 8)
}

/** Stop for whatever is passing overhead, look and point, and tell the others. `first`: nobody has said so yet. */
export function* gazeUp(a: Agent, until: number, first: boolean): Gen {
  const { seq, status, line, emotes } = overhead
  a.status = status
  yield* wait(first ? 0.2 : rnd(0.2, 1.4))
  if (first) say(a, line)
  feel(a, 'surprised', 3)
  const end = Math.min(until, sim.t + rnd(6, 14))
  let change = 0
  a.emote = 'point'
  try {
    while (sim.t < end && overhead.seq === seq) {
      if (overhead.x !== null) a.faceYaw = yawTo(a, { x: overhead.x, z: overhead.z })
      if (sim.t >= change) {
        if (change > 0) a.emote = a.person.role === 'kid' && Math.random() < 0.4 ? 'cheer' : (emotes[Math.floor(Math.random() * emotes.length)] ?? 'lookup')
        change = sim.t + rnd(1.5, 3.5)
      }
      yield
    }
    fill(a, 'fun', 0.2)
    feel(a, 'happy', 6)
    sim.counts.gazeUp = (sim.counts.gazeUp ?? 0) + 1
  } finally {
    a.emote = null
    if (first) a.convo = null
  }
}

// ---------------- talking ----------------

const pairKey = (a: Agent, b: Agent) => (a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`)
/** When a pair may next chat, and how often they have this evening. */
const talked = new Map<string, { until: number; n: number }>()
export const canTalk = (a: Agent, b: Agent) => sim.t >= (talked.get(pairKey(a, b))?.until ?? 0)
export const talkCount = (a: Agent, b: Agent) => talked.get(pairKey(a, b))?.n ?? 0
export const areFriends = (a: Agent, b: Agent) => a.person.friends.includes(b.id)

const lastTalk = new Map<string, Talk>()
/** A conversation for two people: one written for them if there is one, else a generic one for their roles. */
function pickTalk(kind: Talk['kind'], a: Agent, b: Agent): { lines: Talk['lines']; flip: boolean } | null {
  const own: { t: Talk; flip: boolean }[] = []
  const generic: typeof own = []
  const ok = (want: string, who: Agent) => want === '*' || want === who.id
  const okRole = (want: string, who: Agent) => want === 'any' || want === who.person.role
  for (const t of TALKS) {
    if (t.kind !== kind || (t.minTalks ?? 0) > talkCount(a, b)) continue
    if (t.who) {
      if (ok(t.who[0], a) && ok(t.who[1], b)) own.push({ t, flip: false })
      else if (kind !== 'buy' && ok(t.who[0], b) && ok(t.who[1], a)) own.push({ t, flip: true })
    } else if (t.roles) {
      if (okRole(t.roles[0], a) && okRole(t.roles[1], b)) generic.push({ t, flip: false })
      else if (kind !== 'buy' && okRole(t.roles[0], b) && okRole(t.roles[1], a)) generic.push({ t, flip: true })
    }
  }
  const key = pairKey(a, b)
  const pool = own.length && (Math.random() < 0.8 || !generic.length) ? own : generic
  const familiar = pool.filter((p) => (p.t.minTalks ?? 0) > 0)
  const preferred = familiar.length && Math.random() < 0.65 ? familiar : pool
  const fresh = preferred.filter((p) => lastTalk.get(key) !== p.t)
  const list = fresh.length ? fresh : preferred
  const hit = list[Math.floor(Math.random() * list.length)]
  if (!hit) return null
  lastTalk.set(key, hit.t)
  return { lines: hit.t.lines, flip: hit.flip }
}

const THIRD_LINES = [
  'Hear, hear! Couldn’t have put it better.',
  'That sounds about right for tonight.',
  'Haha, I was just thinking the same thing!',
  'Oh, now that is a good story.',
  'Merry Christmas to that!',
]

function triSpot(a: Agent, b: Agent): Point {
  const mx = (a.x + b.x) / 2
  const mz = (a.z + b.z) / 2
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = Math.hypot(dx, dz) || 1
  const nx = -dz / len
  const nz = dx / len
  for (const s of [1, -1]) {
    const p = { x: mx + nx * 1.2 * s, z: mz + nz * 1.2 * s }
    if (isFree(p.x, p.z)) return p
  }
  return { x: mx + nx * 1.2, z: mz + nz * 1.2 }
}

/** Two (or three, if a friend joins) people say their lines, with gestures. */
function* converse(s: Script, a: Agent, b: Agent, kind: Talk['kind']): Gen {
  const talk = pickTalk(kind, a, b)
  if (!talk) return
  const pair = [a, b] as const
  const joinedSpot = new Map<string, Point>()

  const stepJoiners = (sp: Agent) => {
    for (const p of s.cast) {
      if (p === a || p === b) continue
      let spot = joinedSpot.get(p.id)
      if (!spot) {
        spot = triSpot(a, b)
        joinedSpot.set(p.id, spot)
        p.status = `joining ${name(a)} and ${name(b)}`
      }
      if (dist(p, spot) > 0.35) {
        walkStep(p, spot.x, spot.z, pace(p) * 1.1)
      } else {
        p.status = `chatting with ${name(a)} & ${name(b)}`
        face(p, sp)
        p.lookAt = sp
        if (!p.emote) p.emote = 'listen'
      }
    }
  }

  for (const [i, [who, text]] of talk.lines.entries()) {
    const sp = pair[talk.flip ? 1 - who : who] as Agent
    const listeners = s.cast.filter((p) => p !== sp)
    face(sp, listeners[0] ?? (sp === a ? b : a))
    sp.lookAt = listeners[0] ?? null
    for (const li of listeners) {
      const spot = joinedSpot.get(li.id)
      if (!spot || dist(li, spot) <= 0.35) {
        face(li, sp)
        li.lookAt = sp
        li.emote = 'listen'
      }
    }
    const secs = say(sp, text, listeners)
    sp.emote = 'talk'
    const end = sim.t + secs
    while (sim.t < end) {
      stepJoiners(sp)
      yield
    }
    // the punchline
    if (i === talk.lines.length - 1 && kind !== 'buy') {
      const third = s.cast.find((p) => p !== a && p !== b)
      if (third) {
        const spot = joinedSpot.get(third.id)
        if (spot && dist(third, spot) < 0.8) {
          const line = THIRD_LINES[Math.floor(Math.random() * THIRD_LINES.length)]!
          face(third, a)
          face(a, third)
          face(b, third)
          third.emote = 'talk'
          a.emote = b.emote = 'listen'
          yield* wait(say(third, line, [a, b]))
        }
      }
      for (const p of s.cast) {
        p.emote = 'laugh'
        feel(p, 'laugh', 3)
      }
      yield* wait(1.6)
    }
  }
  for (const p of s.cast) p.emote = null
}

/** True when nobody can walk up to `b`: they stand inside a closed building (the Old Town Hall's clerk, say). */
export function walledIn(b: Agent): boolean {
  for (let i = 0; i < 16; i++) {
    const r = i < 8 ? 1.15 : 2
    const yaw = (i * Math.PI) / 4
    if (isFree(b.x + Math.sin(yaw) * r, b.z + Math.cos(yaw) * r)) return false
  }
  return true
}

/** `a` walks over to `b`; `b` notices and waits. Returns whether they met. */
function* approach(a: Agent, b: Agent): Generator<void, boolean> {
  b.status = `waiting for ${name(a)}`
  const d = dist(a, b)
  if (d > 1.4) {
    // Vendors behind a counter (serveDist) must be approached from the front of their booth, never from behind the wall.
    let goal: Point = { x: b.x, z: b.z }
    let front: Point | null = null
    if (b.def.serveDist && b.def.route.kind === 'idle') {
      const f = b.def.route.rotY
      const dFront = b.def.serveDist + 0.35
      const p = { x: b.x + Math.sin(f) * dFront, z: b.z + Math.cos(f) * dFront }
      // only when that spot can be stood on and walked to; otherwise fall back to the free-side search below
      if (isFree(p.x, p.z) && reachableFromHallway(p.x, p.z)) front = p
    }
    if (front) {
      goal = front
    } else {
      // `b` stands still, so the meeting point is fixed: a step short of them on this side
      const dirs = [0, 0.7, -0.7, 1.4, -1.4, 2.4]
      const base = yawTo(b, a)
      goal = { x: b.x + Math.sin(base) * 1.15, z: b.z + Math.cos(base) * 1.15 }
      for (const off of dirs) {
        const p = { x: b.x + Math.sin(base + off) * 1.15, z: b.z + Math.cos(base + off) * 1.15 }
        if (isFree(p.x, p.z)) {
          goal = p
          break
        }
      }
    }
    const walk = goTo(a, goal.x, goal.z, pace(a) * 1.1, 1, 45)
    let hailed = false
    for (;;) {
      const r = walk.next()
      if (r.done) break
      face(b, a)
      if (!hailed && dist(a, b) < 5) {
        hailed = true
        b.lookAt = a
        b.flash = { emote: 'wave', until: sim.t + 1.4 }
      }
      yield
    }
  }
  // across a deep counter they stand a little further apart
  return dist(a, b) < Math.max(2, (b.def.serveDist ?? 0) + 0.6)
}

export function* chat(s: Script, a: Agent, b: Agent, kind: 'chat' | 'meet' = 'chat'): Gen {
  a.status = `having a word with ${name(b)}`
  b.status = `having a word with ${name(a)}`
  if (kind === 'chat' && !(yield* approach(a, b))) return
  a.status = `chatting with ${name(b)}`
  b.status = `chatting with ${name(a)}`
  notice(a)
  yield* converse(s, a, b, kind)
  for (let i = 0; i < s.cast.length; i++) {
    for (let j = i + 1; j < s.cast.length; j++) {
      const p = s.cast[i]!, q = s.cast[j]!
      const key = pairKey(p, q)
      const n = (talked.get(key)?.n ?? 0) + 1
      talked.set(key, { until: sim.t + rnd(45, 85), n })
    }
  }
  for (const p of s.cast) {
    fill(p, 'company', 0.6)
    fill(p, 'fun', 0.15)
    feel(p, 'happy', 10)
    p.convo = null
  }
  if (areFriends(a, b)) {
    const n = talkCount(a, b)
    const emote = kind === 'meet' || n % 3 === 0 ? 'hug' : 'wave'
    for (const p of s.cast) p.emote = emote
    puff({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, 'heart', 2)
    yield* wait(1.8)
  }
}

/** Talk a friend into coming along: walk there side by side, enjoy it together, part as better friends. */
export function* invite(s: Script, a: Agent, b: Agent, spot: Activity): Gen {
  occupied.set(spot.id, a.id)
  try {
    if (!(yield* approach(a, b))) return
    yield* converse(s, a, b, 'chat')
    a.convo = b.convo = null
    a.status = `off to ${spot.label} with ${name(b)}`
    b.status = `tagging along with ${name(a)}`
    const walk = goTo(a, spot.x, spot.z, 1.0)
    const walkEnd = sim.t + 45
    let aim: Point = b
    let aimAt = 0
    for (;;) {
      const r = walk.next()
      // `b` heads for the spot at `a`'s shoulder, updated now and then (a new goal means a new path)
      if (sim.t > aimAt) {
        aimAt = sim.t + 0.6
        if (dist(b, a) > 2.8) aim = { x: a.x, z: a.z }
        else {
          const side = { x: a.x - Math.cos(a.yaw) * 0.85, z: a.z + Math.sin(a.yaw) * 0.85 }
          aim = isFree(side.x, side.z) ? side : { x: a.x, z: a.z }
        }
      }
      if (dist(b, aim) > 0.25 && dist(b, a) > 0.8) {
        if (walkStep(b, aim.x, aim.z, dist(b, aim) > 1.6 ? 1.35 : 1.05)) b.follower.version = -1
      }
      if (r.done) {
        if (!r.value) return
        break
      }
      if (sim.t > walkEnd) return
      yield
    }
    const faceAng = yawTo(spot, { x: spot.tx, z: spot.tz })
    let sideSpot: Point | null = null
    for (const off of [Math.PI / 2, -Math.PI / 2, Math.PI * 0.75, -Math.PI * 0.75, Math.PI, 0.8, -0.8]) {
      const p = { x: spot.x + Math.sin(faceAng + off) * 0.95, z: spot.z + Math.cos(faceAng + off) * 0.95 }
      if (isFree(p.x, p.z)) {
        sideSpot = p
        break
      }
    }
    if (sideSpot) yield* goTo(b, sideSpot.x, sideSpot.z, 1, 1.5)
    face(b, { x: spot.tx, z: spot.tz })
    b.status = `keeping ${name(a)} company`
    b.emote = DOING[spot.kind] ?? null
    yield* enjoy(a, spot)
    for (const [n, v] of Object.entries(FILLS[spot.kind])) fill(b, n as Need, v)
    for (const p of [a, b]) fill(p, 'company', 0.6)
    puff(a, 'heart', 2)
  } finally {
    stopEnjoying(a, spot)
  }
}

// ---------------- buying ----------------

/** True when nav can walk from the hallway to (x, z): a free cell can still be a sealed pocket. */
function reachableFromHallway(x: number, z: number): boolean {
  const path = findPath(0, 29, x, z)
  const last = path[path.length - 1]
  return !!last && Math.hypot(last.x - x, last.z - z) < 0.35
}

const counters = new Map<string, { x: number; z: number; dx: number; dz: number; vx: number; vz: number }>()
/** Where customers stand: the first open direction around the vendor, starting in front. */
function counterOf(v: Agent): { x: number; z: number; dx: number; dz: number } {
  let c = counters.get(v.id)
  // a vendor who has moved (relocated stall, moved outing) needs the counter worked out again
  if (c && (Math.abs(c.vx - v.x) > 0.05 || Math.abs(c.vz - v.z) > 0.05)) c = undefined
  if (!c) {
    const base = v.def.route.kind === 'idle' ? v.def.route.rotY : v.yaw
    const R = v.def.serveDist ?? 1.25
    let ang = base
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 3.1]) {
      const x = v.x + Math.sin(base + off) * R
      const z = v.z + Math.cos(base + off) * R
      // the cell must also be reachable on foot: booth keepers stand in a pocket, and a customer spot that is
      // free but sealed off by booth and nook colliders would make every purchase give up
      if (isFree(x, z) && isFree(x + Math.sin(base + off), z + Math.cos(base + off)) && reachableFromHallway(x, z)) {
        ang = base + off
        break
      }
    }
    c = { x: v.x + Math.sin(ang) * R, z: v.z + Math.cos(ang) * R, dx: Math.sin(ang), dz: Math.cos(ang), vx: v.x, vz: v.z }
    counters.set(v.id, c)
  }
  return c
}
export const QUEUE_MAX = 3

/** Queue, order, get handed something, step aside and enjoy it. */
export function* buy(s: Script, a: Agent, v: Agent): Gen {
  const sells = v.person.sells
  if (!sells) return
  v.queue.push(a.id)
  try {
    a.status = `off to buy ${sells.what}`
    const c = counterOf(v)
    let place = -1
    const giveUp = sim.t + 55
    for (;;) {
      if (v.closed) return
      const now = v.queue.indexOf(a.id)
      if (now !== place) {
        place = now
        const far = dist(a, v) > 36
        const ok = yield* goTo(a, c.x + c.dx * place * 1.1, c.z + c.dz * place * 1.1, far ? Math.max(1.05, pace(a)) : pace(a), 1.2, far ? 105 : 65)
        if (!ok && place === 0) return
        face(a, v)
        a.status = place ? `queueing for ${sells.what}` : `ordering ${sells.what}`
        continue
      }
      if (place === 0 && v.free) break
      if (sim.t > giveUp) return
      yield
    }
    join(s, v)
    v.status = `serving ${name(a)}`
    face(v, a)
    yield* converse(s, a, v, 'buy')
    v.emote = 'cook'
    yield* wait(2.2)
    v.held = sells.item
    v.emote = 'give'
    a.emote = 'take'
    notice(v)
    yield* wait(1.1)
    v.held = null
    a.held = sells.item
    puff(v, 'heart', 1)
    feel(v, 'happy')
    feel(a, 'happy', 12)
    yield* wait(0.5)
    v.emote = 'wave'
    a.emote = 'bow'
    yield* wait(1.2)
    leave(s, v)
    v.queue = v.queue.filter((id) => id !== a.id)
    // out of the way of the next one
    a.emote = null
    a.convo = null
    a.status = `enjoying ${sells.what}`
    const side = { x: c.x + c.dz * 2.2 + c.dx, z: c.z - c.dx * 2.2 + c.dz }
    const other = { x: c.x - c.dz * 2.2 + c.dx, z: c.z + c.dx * 2.2 + c.dz }
    const to = isFree(side.x, side.z) && reachableFromHallway(side.x, side.z) ? side : isFree(other.x, other.z) && reachableFromHallway(other.x, other.z) ? other : null
    if (to) yield* goTo(a, to.x, to.z, 0.8)
    const drinks = sells.item === 'cup'
    const eats = sells.item === 'skewer' || sells.item === 'bun'
    for (let i = 0; i < 2; i++) {
      a.emote = drinks ? 'sip' : eats ? 'eat' : null
      if (drinks) puff(a, 'steam', 2, 1.3)
      yield* wait(rnd(3, 4.5))
      a.emote = null
      yield* wait(1)
    }
    fill(a, sells.need, 0.75)
    fill(a, 'company', 0.15)
    if (sells.item === 'cup') giveCarry(a, 'cup', rnd(24, 40))
    else if (sells.item === 'bag' || sells.item === 'bun') giveCarry(a, 'snack', rnd(20, 34))
    else if (sells.item === 'skewer') giveCarry(a, Math.random() < 0.4 ? 'snack' : 'skewer', rnd(18, 30))
  } finally {
    v.queue = v.queue.filter((id) => id !== a.id)
  }
}

// ---------------- audiences ----------------

export const SEATS = 5

function semiCircleSlot(cx: number, cz: number, yaw: number, slot: number): Point | null {
  const baseAng = yaw + (slot - (SEATS - 1) / 2) * 0.5
  for (const r of [2.3, 2.6, 2.0]) {
    for (const off of [0, 0.25, -0.25, 0.55, -0.55]) {
      const ang = baseAng + off
      const p = { x: cx + Math.sin(ang) * r, z: cz + Math.cos(ang) * r }
      if (isFree(p.x, p.z)) return p
    }
  }
  return null
}

/** Stand in a semi-circle facing a performer or live stage, sway rhythmically, applaud and toss a coin. */
export function* watchShow(a: Agent, target: Agent | Stage): Gen {
  const isStage = !('def' in target)
  const yaw = isStage ? target.yaw : target.faceYaw
  const audience = target.audience
  let slot = -1
  let spot: Point | null = null
  for (let i = 0; i < SEATS; i++) {
    if (audience.has(i)) continue
    const p = semiCircleSlot(target.x, target.z, yaw, i)
    if (p) {
      slot = i
      spot = p
      break
    }
  }
  if (slot < 0 || !spot) return
  audience.set(slot, a.id)
  const label = isStage ? (target.kind === 'organ' ? 'the barrel organ' : 'the bandstand') : name(target)
  try {
    a.status = `going to hear ${label}`
    if (!(yield* goTo(a, spot.x, spot.z, pace(a)))) return
    a.status = `listening to ${label}`
    const end = sim.t + rnd(14, 24)
    let seenPhrase = target.phraseSeq
    let applauded = false
    const tossCoin = () => {
      a.emote = 'give'
      spawn({ kind: 'sparkle', x: target.x + Math.sin(yaw) * 0.45, y: 1.0, z: target.z + Math.cos(yaw) * 0.45, n: 4 })
      spawn({ kind: 'note', x: target.x, y: 1.85, z: target.z, n: 2 })
      sim.counts.coinToss = (sim.counts.coinToss ?? 0) + 1
    }
    while (sim.t < end) {
      if (isStage && !sim.stages.has(target.id)) break
      face(a, target)
      if (target.phraseSeq !== seenPhrase) {
        seenPhrase = target.phraseSeq
        applauded = true
        a.emote = 'clap'
        yield* wait(1.3)
        tossCoin()
        yield* wait(0.6)
        a.emote = 'cheer'
        yield* wait(0.9)
        continue
      }
      const r = Math.random()
      a.emote = r < 0.42 ? 'dance' : r < 0.72 ? 'listen' : 'sing'
      if (a.emote === 'sing') puff(a, 'note', 1, 1.8)
      const beatEnd = sim.t + rnd(2.2, 3.3)
      while (sim.t < beatEnd && target.phraseSeq === seenPhrase) {
        if (isStage && !sim.stages.has(target.id)) break
        a.faceYaw = yawTo(a, target) + Math.sin(sim.t * 2.4 + slot) * 0.14
        yield
      }
    }
    if (!applauded) {
      a.emote = 'clap'
      yield* wait(1.3)
      tossCoin()
      yield* wait(0.6)
    }
    if (!isStage) target.needs.company = 1
    fill(a, 'fun', 0.7)
    fill(a, 'company', 0.25)
    feel(a, 'happy', 10)
  } finally {
    audience.delete(slot)
  }
}

// ---------------- playing ----------------

/** Two or more kids and a lot of snow. */
export function* snowballFight(a: Agent, b: Agent): Gen {
  clearCarry(a)
  clearCarry(b)
  a.status = b.status = 'plotting something with snow'
  if (dist(a, b) > 5) yield* goTo(a, b.x, b.z, KID_PACE, 5, 16)
  // find a clear throwing distance
  for (const ang of [0, 0.8, 1.6, 2.4, 3.1, 3.9, 4.7, 5.5]) {
    const x = b.x + Math.sin(ang) * 4
    const z = b.z + Math.cos(ang) * 4
    if (!isFree(x, z) || !canSee(x, z, b.x, b.z)) continue
    yield* goTo(a, x, z, KID_PACE, 0.8, 12)
    break
  }
  if (dist(a, b) < 1.5 || !canSee(a.x, a.z, b.x, b.z)) return
  a.status = `in a snowball fight with ${name(b)}`
  b.status = `in a snowball fight with ${name(a)}`
  const rounds = 4 + Math.floor(Math.random() * 4)
  for (let i = 0; i < rounds; i++) {
    const th = i % 2 ? b : a
    const tg = i % 2 ? a : b
    face(th, tg)
    face(tg, th)
    th.emote = 'crouch'
    yield* wait(0.7)
    th.held = 'snowball'
    th.emote = 'throw'
    yield* wait(0.45)
    th.held = null
    const hit = Math.random() < 0.7
    const miss = hit ? 0 : rnd(0.7, 1.2) * (Math.random() < 0.5 ? -1 : 1)
    const secs = 0.6
    const x1 = tg.x + miss
    sim.balls.push({ x0: th.x, z0: th.z, x1, z1: tg.z + miss, at: sim.t, secs })
    yield* wait(secs)
    spawn({ kind: 'snow', x: x1, y: hit ? 1 : 0.15, z: tg.z + miss, n: 4 })
    notice(tg)
    if (hit) {
      feel(tg, 'surprised', 1.2)
      tg.emote = 'laugh'
      th.emote = 'cheer'
    } else {
      th.emote = null
      tg.emote = 'dance'
    }
    yield* wait(1.1)
    th.emote = tg.emote = null
  }
  for (const p of [a, b]) {
    p.emote = 'laugh'
    feel(p, 'laugh', 8)
    fill(p, 'fun', 0.9)
    fill(p, 'company', 0.4)
  }
  yield* wait(2)
}

/** Tag: one runs, one chases, then they swap. */
export function* tag(a: Agent, b: Agent): Gen {
  a.status = b.status = 'playing tag'
  let it = a
  let run = b
  const end = sim.t + rnd(16, 24)
  const home = { x: b.x, z: b.z }
  let to: Point = home
  let chase: Point = home
  let chaseAt = 0
  let safe = sim.t + 1
  while (sim.t < end) {
    if (dist(run, to) < 0.8) {
      for (let i = 0; i < 8; i++) {
        const p = { x: home.x + rnd(-6, 6), z: home.z + rnd(-6, 6) }
        if (isFree(p.x, p.z)) {
          to = p
          break
        }
      }
    }
    if (walkStep(run, to.x, to.z, 1.9)) to = { x: run.x, z: run.z }
    if (sim.t > chaseAt) {
      chaseAt = sim.t + 0.5
      chase = { x: run.x, z: run.z }
    }
    walkStep(it, chase.x, chase.z, 2.1)
    if (sim.t > safe && dist(it, run) < 0.9) {
      ;[it, run] = [run, it]
      safe = sim.t + 2
      to = { x: run.x, z: run.z }
      puff(it, 'sparkle', 2)
      feel(it, 'laugh', 4)
      it.emote = 'laugh'
      yield* wait(1)
      it.emote = null
    }
    yield
  }
  for (const p of [a, b]) {
    p.emote = 'cheer'
    fill(p, 'fun', 0.9)
    fill(p, 'company', 0.4)
    fill(p, 'rest', -0.1)
  }
  yield* wait(1.8)
}

// ---------------- meetings and stories ----------------

export function* meeting(s: Script, a: Agent, b: Agent, x: number, z: number): Gen {
  a.status = `meeting ${name(b)}`
  b.status = `meeting ${name(a)}`
  const pairs: readonly [number, number, number, number][] = [
    [x - 0.65, z, x + 0.65, z],
    [x, z - 0.65, x, z + 0.65],
    [x + 0.1, z, x + 1.3, z],
    [x - 0.1, z, x - 1.3, z],
  ]
  const [ax, az, bx, bz] = pairs.find(([x0, z0, x1, z1]) => isFree(x0, z0) && isFree(x1, z1)) ?? pairs[0]!
  if (!(yield* goAll([{ a, x: ax, z: az, speed: 1.3 }, { a: b, x: bx, z: bz, speed: 1.3 }]))) return
  if (dist(a, b) < 0.75) yield* goTo(b, a.x + 1.1, a.z, 1.0, 0.5)
  yield* chat(s, a, b, 'meet')
}

/** One step of a story. Calls `done` once it has really happened. */
export function* storyStep(story: Story, st: StoryStep, a: Agent, to: Agent | null, done: () => void): Gen {
  clearCarry(a)
  if (to) clearCarry(to)
  if (st.kind === 'give' && to) {
    a.status = `looking for ${name(to)}`
    to.status = `meeting ${name(a)}`
    if (!(yield* goAll([{ a, x: st.x - 0.55, z: st.z, speed: 1.55 }, { a: to, x: st.x + 0.55, z: st.z, speed: 1.55 }], 55))) return
    face(a, to)
    face(to, a)
    a.held = story.item
    a.emote = 'give'
    yield* wait(say(a, st.line, [to]))
    to.emote = 'take'
    yield* wait(0.9)
    a.held = null
    to.held = story.item
    a.emote = null
    to.emote = 'talk'
    puff(to, 'heart', 3)
    notice(to)
    const secs = say(to, st.reply, [a])
    done()
    yield* wait(secs)
    a.emote = to.emote = 'hug'
    for (const p of [a, to]) {
      feel(p, 'happy', 20)
      fill(p, 'company', 0.6)
    }
    yield* wait(2)
    return
  }
  a.status = st.kind === 'drop' ? 'hurrying along' : 'spotting something on the ground'
  if (!(yield* goTo(a, st.x, st.z, pace(a), 1))) return
  a.emote = 'crouch'
  yield* wait(1)
  if (st.kind === 'drop') sim.ground.set(story.id, { item: story.item, x: a.x + 0.35, z: a.z + 0.2 })
  else {
    sim.ground.delete(story.id)
    a.held = story.item
  }
  a.emote = null
  done()
  feel(a, st.kind === 'drop' ? 'calm' : 'surprised', 4)
  yield* wait(say(a, st.line))
}


// ---------------- ice skating ----------------

export function onRink(p: Point): boolean {
  const r = LAYOUT.iceRink
  return Math.abs(p.x - r.x) < r.width / 2 && Math.abs(p.z - r.z) < r.depth / 2
}

const RINK_LOOP: readonly Point[] = [
  { x: -26.5, z: 9.6 },
  { x: -19.5, z: 9.6 },
  { x: -19.5, z: 13.4 },
  { x: -26.5, z: 13.4 },
]

/** Two skaters glide side-by-side around the rink holding inner hands on corners. */
export function* skatePair(a: Agent, b: Agent): Gen {
  clearCarry(a)
  clearCarry(b)
  a.status = b.status = 'skating hand in hand'
  const start = RINK_LOOP[0]!
  if (!(yield* goAll([{ a, x: start.x, z: start.z - 0.42, speed: 1.1 }, { a: b, x: start.x, z: start.z + 0.42, speed: 1.1 }]))) return
  let prev = start
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 1; i <= RINK_LOOP.length; i++) {
      const pt = RINK_LOOP[i % RINK_LOOP.length]!
      const dx = pt.x - prev.x
      const dz = pt.z - prev.z
      const len = Math.hypot(dx, dz) || 1
      const nx = dz / len
      const nz = -dx / len
      a.emote = 'skateR'
      b.emote = 'skateL'
      const ok = yield* goAll([
        { a, x: pt.x + nx * 0.42, z: pt.z + nz * 0.42, speed: 1.15 },
        { a: b, x: pt.x - nx * 0.42, z: pt.z - nz * 0.42, speed: 1.15 },
      ])
      if (!ok) return
      puff({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, 'heart', 1)
      prev = pt
    }
  }
  for (const p of [a, b]) {
    p.emote = null
    fill(p, 'fun', 0.5)
    fill(p, 'company', 0.5)
    feel(p, 'happy', 8)
  }
}

/** One skater takes a tumble, the other glides over and helps them up. */
export function* skateFall(a: Agent, b: Agent): Gen {
  clearCarry(a)
  clearCarry(b)
  const fallen = Math.random() < 0.5 ? a : b
  const helper = fallen === a ? b : a
  if (!onRink(fallen) || !onRink(helper)) {
    const ok = yield* goAll([{ a: fallen, x: -23.5, z: 11.2, speed: 1.1 }, { a: helper, x: -21.5, z: 11.8, speed: 1.1 }])
    if (!ok) return
  }
  fallen.status = 'taking a tumble on the ice'
  fallen.emote = 'fall'
  feel(fallen, 'surprised', 2.5)
  spawn({ kind: 'snow', x: fallen.x, y: 0.15, z: fallen.z, n: 6 })
  notice(fallen)

  helper.status = `skating over to help ${name(fallen)}`
  helper.lookAt = fallen
  helper.emote = 'glide'
  const base = yawTo(fallen, helper)
  let goal = { x: fallen.x + Math.sin(base) * 1.0, z: fallen.z + Math.cos(base) * 1.0 }
  for (const off of [0, 0.7, -0.7, 1.4, -1.4]) {
    const p = { x: fallen.x + Math.sin(base + off) * 1.0, z: fallen.z + Math.cos(base + off) * 1.0 }
    if (isFree(p.x, p.z) && onRink(p)) {
      goal = p
      break
    }
  }
  yield* goTo(helper, goal.x, goal.z, 1.2, 0.8)
  face(helper, fallen)
  face(fallen, helper)
  helper.emote = 'give'
  yield* wait(say(helper, 'Steady! Grab my hand.', [fallen]))
  fallen.emote = 'take'
  yield* wait(0.9)
  fallen.emote = helper.emote = Math.random() < 0.5 ? 'hug' : 'cheer'
  puff({ x: (fallen.x + helper.x) / 2, z: (fallen.z + helper.z) / 2 }, 'heart', 2)
  yield* wait(1.6)
  for (const p of [a, b]) {
    p.emote = null
    p.convo = null
    fill(p, 'company', 0.5)
    fill(p, 'fun', 0.4)
    feel(p, 'happy', 8)
  }
}

// ---------------- rides ----------------

export const RIDE_CENTER: Record<RideKind, Point> = {
  carousel: LAYOUT.carousel,
  wheel: LAYOUT.ferrisWheel,
  flyer: LAYOUT.starFlyer,
}

const RIDE_LABEL: Record<RideKind, string> = {
  carousel: 'the carousel',
  wheel: 'the Ferris wheel',
  flyer: 'the star flyer',
}

export const rideSlots: Record<RideKind, Set<number>> = {
  carousel: new Set(),
  wheel: new Set(),
  flyer: new Set(),
}

export const rideQueues: Record<RideKind, string[]> = {
  carousel: [],
  wheel: [],
  flyer: [],
}

const rideQueueBases = new Map<RideKind, { x: number; z: number; dx: number; dz: number }>()
function rideQueueBase(kind: RideKind): { x: number; z: number; dx: number; dz: number } {
  let b = rideQueueBases.get(kind)
  if (!b) {
    const c = RIDE_CENTER[kind]
    const radii = kind === 'wheel' ? [5.0, 5.8, 6.4] : [3.8, 4.4, 5.0]
    for (const r of radii) {
      for (const ang of [0.8, 1.4, 0.2, 2.2, -0.4, 2.8, -1.0, -2.0]) {
        const x = c.x + Math.sin(ang) * r
        const z = c.z + Math.cos(ang) * r
        const x2 = c.x + Math.sin(ang) * (r + 1.0)
        const z2 = c.z + Math.cos(ang) * (r + 1.0)
        if (isFree(x, z) && isFree(x2, z2)) {
          b = { x, z, dx: Math.sin(ang), dz: Math.cos(ang) }
          break
        }
      }
      if (b) break
    }
    b ??= { x: c.x + 4, z: c.z + 4, dx: 0.7, dz: 0.7 }
    rideQueueBases.set(kind, b)
  }
  return b
}

function claimFreeSlot(kind: RideKind): number {
  const n = RIDE_SLOTS[kind]
  for (let i = 0; i < n; i++) {
    if (!rideSlots[kind].has(i)) return i
  }
  return -1
}

/** Queue for a ride, board a free seat, enjoy the ride, and dismount. */
export function* ride(a: Agent, kind: RideKind): Gen {
  clearCarry(a)
  const q = rideQueues[kind]
  q.push(a.id)
  try {
    a.status = `off to ride ${RIDE_LABEL[kind]}`
    const base = rideQueueBase(kind)
    let place = -1
    let slot = -1
    let walkedOver = false
    const giveUp = sim.t + 35
    for (;;) {
      const now = q.indexOf(a.id)
      if (now !== place) {
        place = now
        const tx = base.x + base.dx * place * 0.9
        const tz = base.z + base.dz * place * 0.9
        // the walk over may take a while; after that, moving up is a step or two
        const secs = walkedOver ? Math.min(25, 5 + (1.5 * dist(a, { x: tx, z: tz })) / pace(a)) : 25
        walkedOver = true
        const ok = yield* goTo(a, tx, tz, pace(a), 1.2, secs)
        // out of patience: only someone at the front still gets to look for a seat
        if (place === 0 ? !ok : sim.t > giveUp) return
        face(a, RIDE_CENTER[kind])
        a.status = `queueing for ${RIDE_LABEL[kind]}`
        continue
      }
      if (place === 0) {
        slot = claimFreeSlot(kind)
        if (slot >= 0) break
      }
      if (sim.t > giveUp) return
      yield
    }
    const idx = q.indexOf(a.id)
    if (idx >= 0) q.splice(idx, 1)

    rideSlots[kind].add(slot)
    const exit = { x: a.x, z: a.z }
    try {
      const pose = rideSeatPose(kind, slot)
      a.ride = { kind, slot }
      a.emote = 'sit'
      a.status = `riding ${RIDE_LABEL[kind]}`
      a.x = pose.x
      a.y = pose.y
      a.z = pose.z
      a.yaw = pose.yaw
      a.faceYaw = pose.yaw
      notice(a)
      const end = sim.t + rnd(12, 16)
      while (sim.t < end) {
        a.emote = Math.random() < 0.35 ? (Math.random() < 0.5 ? 'cheer' : 'wave') : 'sit'
        if (a.emote !== 'sit') {
          feel(a, 'happy', 3)
          puff(a, 'sparkle', 1, 2.2)
        }
        yield* wait(rnd(2.5, 4))
      }
    } finally {
      rideSlots[kind].delete(slot)
      a.ride = null
      a.emote = null
      a.x = exit.x
      a.y = 0
      a.z = exit.z
    }
    fill(a, 'fun', 0.85)
    feel(a, 'happy', 10)
  } finally {
    const idx = q.indexOf(a.id)
    if (idx >= 0) q.splice(idx, 1)
  }
}

// ---------------- strolling together ----------------

const STROLL_SPOTS: readonly Point[] = [
  { x: 0, z: 2.5 },
  { x: 0, z: 13.5 },
  { x: -10.5, z: 5.5 },
  { x: 10.5, z: 5.5 },
  { x: -16.5, z: 33.5 },
  { x: 20.5, z: 14.5 },
  { x: -20.5, z: 22.0 },
  { x: 22.0, z: -4.5 },
  { x: 0, z: 22.0 },
  { x: -2.0, z: -6.0 },
]

/** High-talk friends take a relaxed stroll together across the market. */
export function* strollTogether(a: Agent, b: Agent): Gen {
  a.status = b.status = `meeting ${name(b)} for a stroll`
  if (!(yield* approach(a, b))) return
  const choices = STROLL_SPOTS.filter((p) => dist(a, p) > 6 && isFree(p.x, p.z))
  const dest = choices[Math.floor(Math.random() * choices.length)]
  if (!dest) return
  a.status = `strolling with ${name(b)}`
  b.status = `strolling with ${name(a)}`
  const walk = goTo(a, dest.x, dest.z, 0.95)
  const walkEnd = sim.t + 45
  let aim: Point = b
  let aimAt = 0
  for (;;) {
    const r = walk.next()
    if (sim.t > aimAt) {
      aimAt = sim.t + 0.6
      if (dist(b, a) > 2.8) aim = { x: a.x, z: a.z }
      else {
        const side = { x: a.x - Math.cos(a.yaw) * 0.85, z: a.z + Math.sin(a.yaw) * 0.85 }
        aim = isFree(side.x, side.z) && canSee(a.x, a.z, side.x, side.z) ? side : { x: a.x, z: a.z }
      }
    }
    if (dist(b, aim) > 0.25 && dist(b, a) > 0.8) {
      if (walkStep(b, aim.x, aim.z, dist(b, aim) > 1.6 ? 1.35 : 1.0)) b.follower.version = -1
    }
    if (r.done || sim.t > walkEnd) break
    yield
  }
  puff({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, 'heart', 2)
  for (const p of [a, b]) {
    fill(p, 'company', 0.45)
    fill(p, 'fun', 0.3)
    feel(p, 'happy', 8)
  }
}

// ---------------- closing time: market hall spots ----------------

const HALL_SPOTS: Point[] = []
function initHallSpots(): Point[] {
  if (HALL_SPOTS.length) return HALL_SPOTS
  const candidates: Point[] = []
  for (let z = 33.5; z <= 36.0; z += 1.1) {
    for (let x = -4.4; x <= 5.5; x += 1.1) candidates.push({ x, z })
  }
  for (let z = 29.5; z <= 32.5; z += 1.1) {
    for (let x = -5.5; x <= 5.5; x += 1.1) candidates.push({ x, z })
  }
  for (const p of candidates) {
    if (!isFree(p.x, p.z)) continue
    const path = findPath(0, 29, p.x, p.z)
    const last = path[path.length - 1]
    if (last && Math.hypot(last.x - p.x, last.z - p.z) < 0.6) HALL_SPOTS.push(p)
  }
  return HALL_SPOTS
}

const hallClaimed = new Map<string, number>()
export function hallSpotFor(a: Agent): Point {
  const spots = initHallSpots()
  if (!spots.length) return { x: 0, z: 31.5 }
  let idx = hallClaimed.get(a.id)
  if (idx === undefined) {
    idx = hallClaimed.size % spots.length
    hallClaimed.set(a.id, idx)
  }
  return spots[idx]!
}

// ---------------- shared winter market scenes ----------------

function clearOfStaticNpcs(p: Point): boolean {
  for (const q of sim.agents.values()) {
    if (!q.gone && q.def.route.kind === 'idle' && !q.person.roams && dist(p, q) < 1.3) return false
  }
  return true
}

function photoSpots(castCount: number): { posers: Point[]; camera: Point } | null {
  const tree = LAYOUT.bigTree
  const hasPhotographer = castCount >= 3
  const nPosers = hasPhotographer ? 2 : castCount
  for (const ang of [0.22, -0.18, 0.58, -0.58, 0.95, 2.8, 3.14]) {
    const cx = tree.x + Math.sin(ang) * 2.75
    const cz = tree.z + Math.cos(ang) * 2.75
    const tx = Math.cos(ang)
    const tz = -Math.sin(ang)
    const offsets = nPosers === 2 ? [-0.48, 0.48] : [-0.95, 0, 0.95]
    const posers = offsets.map((o) => ({ x: cx + tx * o, z: cz + tz * o }))
    const camera = { x: tree.x + Math.sin(ang) * 5.0, z: tree.z + Math.cos(ang) * 5.0 }
    if (posers.every((p) => isFree(p.x, p.z) && clearOfStaticNpcs(p)) && isFree(camera.x, camera.z) && clearOfStaticNpcs(camera)) {
      return { posers, camera }
    }
  }
  return null
}

/** 2–3 friends gather by the big Christmas tree, pose, emit a brief warm flash, applaud and carry on. */
export function* groupPhoto(s: Script, cast: Agent[]): Gen {
  if (cast.length < 2 || occupied.has('group-photo')) return
  const layout = photoSpots(cast.length)
  if (!layout) return
  occupied.set('group-photo', cast[0]!.id)
  try {
    const hasPhotographer = cast.length >= 3
    const posers = hasPhotographer ? cast.slice(0, 2) : cast
    const photographer = hasPhotographer ? cast[2]! : null
    const moves: { a: Agent; x: number; z: number; speed?: number }[] = posers.map((p, i) => {
      const pt = layout.posers[i]!
      p.status = 'heading to the big tree for a photo'
      return { a: p, x: pt.x, z: pt.z, speed: pace(p) * 1.1 }
    })
    if (photographer) {
      photographer.status = 'lining up a photo by the big tree'
      moves.push({ a: photographer, x: layout.camera.x, z: layout.camera.z, speed: pace(photographer) * 1.1 })
    }
    if (!(yield* goAll(moves))) return
    const aim = photographer ?? layout.camera
    for (const p of posers) {
      p.status = 'posing by the big tree'
      face(p, aim)
      feel(p, 'happy', 6)
    }
    const mid = {
      x: posers.reduce((acc, p) => acc + p.x, 0) / posers.length,
      z: posers.reduce((acc, p) => acc + p.z, 0) / posers.length,
    }
    if (photographer) {
      photographer.status = 'taking a group photo'
      face(photographer, mid)
      photographer.emote = 'point'
      yield* wait(say(photographer, 'Hold still by the tree—smile!', posers))
      photographer.emote = 'crouch'
      for (const p of posers) p.emote = 'wave'
      yield* wait(1.0)
      photographer.emote = 'point'
    } else {
      posers[0]!.emote = 'wave'
      posers[1]!.emote = 'cheer'
      yield* wait(say(posers[0]!, 'Quick photo by the big tree—three, two, one!', [posers[1]!]))
    }
    // Brief warm camera flash
    spawn({ kind: 'sparkle', x: mid.x, y: 1.5, z: mid.z, n: 7 })
    spawn({ kind: 'sparkle', x: aim.x, y: 1.4, z: aim.z, n: 4 })
    notice(posers[0]!)
    yield* wait(0.6)
    for (const p of s.cast) {
      p.emote = p === photographer ? 'cheer' : 'clap'
      feel(p, 'laugh', 5)
    }
    if (photographer) yield* wait(say(photographer, 'Got it! That one is a keeper.', posers))
    else yield* wait(1.4)
    puff(mid, 'heart', 2)
    for (const p of s.cast) {
      fill(p, 'fun', 0.45)
      fill(p, 'company', 0.55)
      feel(p, 'happy', 10)
    }
    yield* wait(0.8)
  } finally {
    occupied.delete('group-photo')
    for (const p of s.cast) {
      p.emote = null
      p.convo = null
    }
  }
}

// ---- shelter from heavy snow ----

export type ShelterSpot = { id: string; x: number; z: number; outX: number; outZ: number; label: string }

function toWorld(x: number, z: number, rotY: number, lx: number, lz: number): Point {
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  return { x: x + lx * c + lz * s, z: z - lx * s + lz * c }
}

const SHELTER_SPOTS: ShelterSpot[] = []
function initShelters(): ShelterSpot[] {
  if (SHELTER_SPOTS.length) return SHELTER_SPOTS
  const clearOfOthers = (p: Point) => {
    if (!isFree(p.x, p.z)) return false
    for (const q of sim.agents.values()) {
      if (!q.gone && q.def.route.kind === 'idle' && !q.person.roams && dist(p, q) < 1.25) return false
    }
    return true
  }
  LAYOUT.marketStalls.forEach((st, i) => {
    const p = toWorld(st.x, st.z, st.rotY, 0, 1.45)
    const out = toWorld(st.x, st.z, st.rotY, 0, 2.8)
    if (clearOfOthers(p)) SHELTER_SPOTS.push({ id: `chalet-${i}`, x: p.x, z: p.z, outX: out.x, outZ: out.z, label: 'a chalet awning' })
  })
  LAYOUT.yatai.forEach((yt, i) => {
    const p = toWorld(yt.x, yt.z, yt.rotY, 0, 1.42)
    const out = toWorld(yt.x, yt.z, yt.rotY, 0, 2.8)
    if (clearOfOthers(p)) SHELTER_SPOTS.push({ id: `yatai-${i}`, x: p.x, z: p.z, outX: out.x, outZ: out.z, label: 'a yatai eave' })
  })
  LAYOUT.pavilions.forEach((pv, i) => {
    const p = { x: pv.x, z: pv.z }
    if (clearOfOthers(p)) SHELTER_SPOTS.push({ id: `pavilion-${i}`, x: p.x, z: p.z, outX: p.x + 1, outZ: p.z + 1, label: 'the pavilion canopy' })
  })
  return SHELTER_SPOTS
}

export const shelterCooldown = new Map<string, number>()

export function pickShelter(a: Agent): ShelterSpot | null {
  if (sim.t < (shelterCooldown.get(a.id) ?? 0)) return null
  const spots = initShelters()
  let best: ShelterSpot | null = null
  let bestD = 16
  for (const sp of spots) {
    if (occupied.has(`shelter:${sp.id}`)) continue
    const d = dist(a, sp)
    if (d > 1.2 && d < bestD) {
      bestD = d
      best = sp
    }
  }
  return best
}

/** Duck under a nearby chalet, yatai, or pavilion awning for a few seconds during heavy snow. */
export function* shelterSnow(a: Agent, spot: ShelterSpot): Gen {
  const key = `shelter:${spot.id}`
  occupied.set(key, a.id)
  try {
    a.status = `ducking under ${spot.label}`
    if (!(yield* goTo(a, spot.x, spot.z, pace(a) * 1.25))) return
    face(a, { x: spot.outX, z: spot.outZ })
    a.status = 'sheltering from the heavy snow'
    spawn({ kind: 'snow', x: a.x, y: 1.4, z: a.z, n: 4 })
    a.emote = 'warm'
    const minEnd = sim.t + 2.5
    const maxEnd = sim.t + rnd(4.5, 7.5)
    while (sim.t < maxEnd && (sim.t < minEnd || sim.heavySnow)) yield
    a.emote = 'lookup'
    yield* wait(1.0)
    fill(a, 'warmth', 0.25)
    fill(a, 'rest', 0.1)
    feel(a, 'happy', 5)
  } finally {
    if (occupied.get(key) === a.id) occupied.delete(key)
    shelterCooldown.set(a.id, sim.t + rnd(22, 36))
    a.emote = null
  }
}

/** 2–3 people gather around the brazier cart warming their hands together. */
export function* brazierWarm(s: Script, cast: Agent[]): Gen {
  if (cast.length < 2 || occupied.has('mulled-wine')) return
  const bc = LAYOUT.brazierCart
  const slots = [
    { x: bc.x - 0.95, z: bc.z + 1.42 },
    { x: bc.x, z: bc.z + 1.58 },
    { x: bc.x + 0.95, z: bc.z + 1.42 },
  ].filter((p) => isFree(p.x, p.z))
  if (slots.length < 2) return
  const active = cast.slice(0, slots.length)
  occupied.set('mulled-wine', active[0]!.id)
  try {
    const moves = active.map((p, i) => {
      p.status = 'heading to the brazier cart'
      return { a: p, x: slots[i]!.x, z: slots[i]!.z, speed: pace(p) * 1.05 }
    })
    if (!(yield* goAll(moves))) return
    for (const p of active) {
      face(p, bc)
      p.status = 'warming hands at the brazier cart'
      p.emote = 'warm'
    }
    notice(active[0]!)
    for (let beat = 0; beat < 3; beat++) {
      spawn({ kind: 'ember', x: bc.x - 0.3, y: 1.38, z: bc.z + 0.2, n: 4 })
      spawn({ kind: 'steam', x: bc.x + 0.62, y: 1.48, z: bc.z + 0.2, n: 3 })
      if (beat === 1) {
        const secs = say(active[0]!, 'Oh, these coals feel wonderful on cold fingers.', active.slice(1))
        yield* wait(secs)
      } else {
        yield* wait(rnd(2.4, 3.2))
      }
    }
    for (const p of active) {
      fill(p, 'warmth', 0.65)
      fill(p, 'company', 0.35)
      feel(p, 'happy', 8)
    }
  } finally {
    if (occupied.get('mulled-wine') === active[0]!.id) occupied.delete('mulled-wine')
    for (const p of s.cast) {
      p.emote = null
      p.convo = null
    }
  }
}

/** 2–3 visitors queue and bow in turn at the shrine. */
export function* shrineBow(s: Script, cast: Agent[]): Gen {
  if (cast.length < 2 || occupied.has('shrine')) return
  const shrine = LAYOUT.shrine
  const queueSpots: Point[] = [
    { x: shrine.x, z: shrine.z + 2.3 },
    { x: shrine.x, z: shrine.z + 3.4 },
    { x: shrine.x, z: shrine.z + 4.5 },
  ].filter((p) => isFree(p.x, p.z))
  if (queueSpots.length < 2) return
  const waitSpots: Point[] = [
    { x: shrine.x - 1.35, z: shrine.z + 2.7 },
    { x: shrine.x + 1.35, z: shrine.z + 2.7 },
    { x: shrine.x - 1.15, z: shrine.z + 3.8 },
  ].filter((p) => isFree(p.x, p.z))
  const visitors = cast.slice(0, queueSpots.length)
  occupied.set('shrine', visitors[0]!.id)
  try {
    const initMoves = visitors.map((p, i) => {
      p.status = 'walking to the shrine'
      return { a: p, x: queueSpots[i]!.x, z: queueSpots[i]!.z, speed: pace(p) * 1.05 }
    })
    if (!(yield* goAll(initMoves))) return
    for (const p of visitors) face(p, shrine)
    for (let i = 0; i < visitors.length; i++) {
      const b = visitors[i]!
      if (i > 0) {
        const stepMoves: { a: Agent; x: number; z: number; speed?: number }[] = [
          { a: b, x: queueSpots[0]!.x, z: queueSpots[0]!.z, speed: pace(b) },
        ]
        for (let j = i + 1; j < visitors.length; j++) {
          const qs = queueSpots[j - i]!
          stepMoves.push({ a: visitors[j]!, x: qs.x, z: qs.z, speed: pace(visitors[j]!) })
        }
        yield* goAll(stepMoves)
        for (let j = i + 1; j < visitors.length; j++) face(visitors[j]!, shrine)
      }
      face(b, shrine)
      b.status = 'bowing at the shrine'
      b.emote = 'bow'
      yield* wait(1.1)
      b.emote = 'clap'
      spawn({ kind: 'sparkle', x: shrine.x, y: 1.4, z: shrine.z + 2.2, n: 4 })
      notice(b)
      yield* wait(0.9)
      b.emote = 'pray'
      yield* wait(1.5)
      b.emote = 'bow'
      yield* wait(0.9)
      b.emote = null
      if (i < visitors.length - 1) {
        const aside = waitSpots[i % Math.max(1, waitSpots.length)]
        if (aside) yield* goTo(b, aside.x, aside.z, pace(b), 0.9)
        face(b, shrine)
        b.status = 'waiting by the shrine'
      }
    }
    for (const p of visitors) {
      fill(p, 'fun', 0.35)
      fill(p, 'company', 0.3)
      feel(p, 'happy', 8)
      if (!p.person.prop && Math.random() < 0.45) giveCarry(p, 'omikuji', rnd(22, 36))
    }
  } finally {
    if (occupied.get('shrine') === visitors[0]!.id) occupied.delete('shrine')
    for (const p of s.cast) p.emote = null
  }
}

/** Outdoor vendor tidies their counter as stalls shutter before heading to the market hall. */
export function* tidyStall(a: Agent): Gen {
  a.tidied = true
  a.free = false
  clearCarry(a)
  const route = a.def.route
  if (route.kind === 'idle') {
    if (dist(a, route) > 0.35) {
      a.status = 'returning to tidy the stall'
      yield* goTo(a, route.x, route.z, pace(a))
    }
    a.faceYaw = route.rotY
  }
  a.status = 'tidying the counter for closing'
  a.emote = 'sweep'
  notice(a)
  yield* wait(rnd(2.4, 3.2))
  a.emote = 'crouch'
  a.held = 'bag'
  yield* wait(rnd(1.5, 2.1))
  a.emote = null
  a.held = null
  yield* wait(0.7)
  if (!a.person.prop && Math.random() < 0.65) giveCarry(a, 'lantern', 45)
  sim.counts.tidyStall = (sim.counts.tidyStall ?? 0) + 1
}

/** Late in phase 2, two friends find each other first and then stroll together to the glass market hall. */
export function* closingStroll(s: Script, a: Agent, b: Agent): Gen {
  a.status = `finding ${name(b)} for closing time`
  b.status = `finding ${name(a)} for closing time`
  if (!(yield* approach(a, b))) return
  a.emote = b.emote = 'wave'
  const secs = say(a, 'Closing time, and merry Christmas! Shall we walk to the glass hall together?', [b])
  yield* wait(Math.min(1.8, secs))
  a.emote = b.emote = null
  a.convo = b.convo = null
  for (const p of [a, b]) {
    if (!p.held && !p.person.prop && p.person.role !== 'kid' && Math.random() < 0.55) {
      giveCarry(p, 'lantern', 50)
    }
  }
  const spotA = hallSpotFor(a)
  const spotB = hallSpotFor(b)
  a.status = `strolling to the glass hall with ${name(b)}`
  b.status = `strolling to the glass hall with ${name(a)}`
  const walk = goTo(a, spotA.x, spotA.z, Math.max(0.95, pace(a)))
  const walkEnd = sim.t + 55
  let aim: Point = b
  let aimAt = 0
  for (;;) {
    const r = walk.next()
    if (sim.t > aimAt) {
      aimAt = sim.t + 0.6
      if (dist(b, a) > 2.8) aim = { x: a.x, z: a.z }
      else {
        const side = { x: a.x - Math.cos(a.yaw) * 0.85, z: a.z + Math.sin(a.yaw) * 0.85 }
        aim = isFree(side.x, side.z) && canSee(a.x, a.z, side.x, side.z) ? side : { x: a.x, z: a.z }
      }
    }
    if (dist(b, aim) > 0.25 && dist(b, a) > 0.8) {
      if (walkStep(b, aim.x, aim.z, dist(b, aim) > 1.6 ? 1.35 : 1.05)) b.follower.version = -1
    }
    if (r.done || sim.t > walkEnd) break
    yield
  }
  yield* goTo(b, spotB.x, spotB.z, pace(b), 0.45, 25)
  puff({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, 'heart', 2)
  for (const p of s.cast) {
    fill(p, 'company', 0.5)
    fill(p, 'rest', 0.2)
    feel(p, 'happy', 8)
  }
}

/** Where to stand to reach riverside lamp i: just south of the post (z -10.5), clear of its collider. */
function lampStand(i: number): Point {
  const l = LAYOUT.riversideLamps[i]!
  for (const dz of [1.1, 1.6, 2.2]) if (isFree(l.x, l.z + dz)) return { x: l.x, z: l.z + dz }
  return { x: l.x, z: l.z + 2.2 }
}

/** At dusk one walker goes down the riverside lamp row west to east, lighting each lamp in turn (the glow ramps in Lamps). */
export function* lamplighter(a: Agent): Gen {
  a.free = false
  a.status = 'going to light the riverside lamps'
  giveCarry(a, 'lantern', 150)
  try {
    for (let i = 0; i < lampGoal.length; i++) {
      if (lampCue.day < 0.2) return
      if (lampGoal[i]) continue
      const p = lampStand(i)
      yield* goTo(a, p.x, p.z, i === 0 ? 1.35 : 1.15, 0.6, 50)
      a.status = 'lighting the riverside lamps'
      a.faceYaw = yawTo(a, LAYOUT.riversideLamps[i]!)
      a.emote = 'lookup'
      yield* wait(0.9)
      lampGoal[i] = 1
      yield* wait(0.5)
      a.emote = null
    }
    a.status = 'admiring the lit lamps'
    puff(a, 'heart', 1)
    sim.counts.lamplighter = (sim.counts.lamplighter ?? 0) + 1
    yield* wait(1.5)
  } finally {
    a.emote = null
    clearCarry(a)
    // a dropped script must not leave the row dark
    if (lampCue.day >= 0.5) lampGoal.fill(1)
  }
}

/** A visitor walks their dog down the chalet aisle (z 22) and back; the dog trots beside them (sim/dog.ts). */
export function* dogWalk(a: Agent): Gen {
  a.free = true
  a.status = 'walking the dog along the chalet aisle'
  const stops: Point[] = [{ x: -13, z: 22 }, { x: -29.5, z: 22 }, { x: -14, z: 22 }]
  for (const p of stops) {
    if (dog.owner !== a.id) return
    if (!isFree(p.x, p.z)) continue
    yield* goTo(a, p.x, p.z, 0.95, 0.9, 45)
    a.faceYaw = a.yaw
    yield* wait(rnd(1.5, 3))
  }
}

/** One line of a carol per verse (all in the public domain). */
const CAROL_VERSES = [
  '♪ Silent night, holy night, all is calm, all is bright ♪',
  '♪ O Christmas tree, O Christmas tree, how lovely are thy branches ♪',
  '♪ We wish you a merry Christmas, and a happy New Year ♪',
] as const
const CHOIR_IDS = ['choir-lead', 'choir-alto', 'choir-tenor', 'choir-bass', 'choir-soprano'] as const
export const choirIds: readonly string[] = CHOIR_IDS

/** The carol choir sings in a row north of the bandstand: a live stage opens (so the crowd gathers), three verses, a bow. */
export function* carolChoir(cast: Agent[]): Gen {
  const lead = cast.find((c) => c.id === 'choir-lead') ?? cast[0]
  const spot = ACTIVITIES.find((s) => s.id === 'bandstand')
  if (!lead || !spot || occupied.has('bandstand') || sim.stages.has('bandstand')) return
  const cx = cast.reduce((s, c) => s + c.x, 0) / cast.length
  const cz = cast.reduce((s, c) => s + c.z, 0) / cast.length
  const stage: Stage = { id: 'bandstand', kind: 'carol', x: cx, z: cz, yaw: Math.PI, performer: lead, audience: new Map(), phraseSeq: 0 }
  occupied.set('bandstand', lead.id)
  sim.stages.set('bandstand', stage)
  for (const c of cast) {
    c.free = false
    clearCarry(c)
    giveCarry(c, 'songbook', 60)
  }
  try {
    for (const c of cast) c.status = 'singing carols with the choir'
    notice(lead)
    for (let verse = 0; verse < 3; verse++) {
      spot.perform(audible(lead))
      say(lead, CAROL_VERSES[verse % CAROL_VERSES.length] ?? CAROL_VERSES[0])
      const end = sim.t + rnd(7, 10)
      while (sim.t < end) {
        cast.forEach((c, i) => {
          c.emote = 'sing'
          c.faceYaw = Math.PI + Math.sin(sim.t * 1.3 + i) * 0.12
        })
        puff({ x: cx, z: cz }, 'note', 1 + Math.min(2, stage.audience.size), 1.9)
        yield* wait(2.4)
      }
      stage.phraseSeq++
      for (const c of cast) c.emote = 'bow'
      yield* wait(1.8)
    }
    for (const c of cast) {
      fill(c, 'fun', 0.6)
      feel(c, 'happy', 8)
    }
    sim.counts.carolChoir = (sim.counts.carolChoir ?? 0) + 1
  } finally {
    for (const c of cast) {
      c.emote = null
      clearCarry(c)
    }
    sim.stages.delete('bandstand')
    occupied.delete('bandstand')
  }
}

/** Free places on the ring, evenly spread: each as near to its radius as the props allow. */
export function ringSpots(ring: NonNullable<GatherPlan['ring']>, n: number): Point[] {
  const out: Point[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4
    for (let r = ring.r; r < ring.r + 3; r += 0.5) {
      const p = { x: ring.x + Math.cos(a) * r, z: ring.z + Math.sin(a) * r }
      if (!isFree(p.x, p.z) || out.some((q) => dist(p, q) < 1)) continue
      out.push(p)
      break
    }
  }
  return out
}

/** Come together and do something in company: dance round a tree, watch a clock strike, raise a glass indoors. */
export function* gather(cast: Agent[], plan: GatherPlan, spots: readonly Point[]): Gen {
  const lead = cast[0]
  if (!lead) return
  const { ring } = plan
  // whoever the scene is about stays where they are
  const spotFor = new Map(cast.filter((c) => c.id !== plan.lead).flatMap((c, i) => (spots[i] ? [[c, spots[i]!] as const] : [])))
  // whoever is far away hurries, so that the scene is not half over before they are there
  const pace = new Map([...spotFor].map(([c, p]) => [c, Math.min(2.8, Math.max(1.6, dist(c, p) / 10))] as const))
  const middle = ring?.look ?? ring ?? { x: cast.reduce((s, c) => s + c.x, 0) / cast.length, z: cast.reduce((s, c) => s + c.z, 0) / cast.length }
  for (const c of cast) {
    c.free = false
    c.status = plan.status
    if (plan.item) {
      clearCarry(c)
      giveCarry(c, plan.item, plan.secs + 25)
    }
  }
  try {
    if (ring) {
      yield* goAll([...spotFor].map(([a, p]) => ({ a, x: p.x, z: p.z, speed: pace.get(a) ?? 1.5 })), 10)
    }
    say(lead, plan.line, cast.slice(1))
    notice(lead)
    const until = sim.t + plan.secs
    const change = cast.map(() => 0)
    // those who had further to come join in as they arrive
    const lateUntil = sim.t + 15
    let nextPuff = sim.t + 1
    while (sim.t < until) {
      cast.forEach((c, i) => {
        const spot = spotFor.get(c)
        if (spot && sim.t < lateUntil && dist(c, spot) > 1) {
          walkStep(c, spot.x, spot.z, pace.get(c) ?? 1.6)
          return
        }
        if (sim.t < change[i]!) return
        change[i] = sim.t + rnd(2, 4)
        c.emote = plan.emotes[Math.floor(Math.random() * plan.emotes.length)] ?? null
        const to = c.id === plan.lead && cast.length > 1 ? cast[1 + Math.floor(Math.random() * (cast.length - 1))]! : middle
        if (dist(c, to) > 0.2) face(c, to)
      })
      if (plan.burst && sim.t > nextPuff) {
        nextPuff = sim.t + 1.8
        puff(cast[Math.floor(Math.random() * cast.length)]!, plan.burst, 2, 1.8)
      }
      yield
    }
    for (const c of cast) {
      c.emote = 'clap'
      fill(c, 'fun', 0.5)
      fill(c, 'company', 0.4)
      feel(c, 'happy', 8)
    }
    yield* wait(1.6)
  } finally {
    for (const c of cast) {
      c.emote = null
      if (plan.item) clearCarry(c)
    }
  }
}

/** Metres between two people in a procession. */
const LINE_GAP = 1.5

/** Neighbours in a line behind their lead: down the promenade with lanterns, round the alley with the fire watch. */
export function* procession(cast: Agent[], plan: ProcessionPlan): Gen {
  const lead = cast[0]
  const first = plan.stops[0]
  if (!lead || !first) return
  const { from } = plan
  for (const c of cast) {
    c.free = false
    clearCarry(c)
    if (plan.item) giveCarry(c, plan.item, 150)
    c.status = plan.gathering
  }
  try {
    // they line up behind the start, away from the way they will go
    const d0 = Math.max(0.1, dist(from, first))
    const back = { x: (from.x - first.x) / d0, z: (from.z - first.z) / d0 }
    yield* goAll(cast.map((a, i) => ({ a, x: from.x + back.x * i * LINE_GAP * 0.7, z: from.z + back.z * i * LINE_GAP * 0.7, speed: 1.6 })), 14)
    say(lead, plan.line, cast.slice(1))
    notice(lead)
    yield* wait(1.2)
    for (const c of cast) {
      c.status = plan.status
      c.follower.version = -1
      c.stall = 0
      c.convo = null
    }
    // everyone walks in the steps of the one in front, so the line bends round things as one
    const trail: Point[] = [{ x: lead.x, z: lead.z }]
    const STEP = 0.25
    let nextCall = sim.t + 3
    let calls = 0
    for (const p of plan.stops) {
      const walk = goTo(lead, p.x, p.z, 0.95, 0.9, 40)
      while (!walk.next().done) {
        const last = trail[trail.length - 1]!
        if (dist(lead, last) >= STEP) trail.push({ x: lead.x, z: lead.z })
        for (let i = 1; i < cast.length; i++) {
          const c = cast[i]!
          const goal = trail[Math.max(0, trail.length - 1 - Math.round((i * LINE_GAP) / STEP))]!
          const d = dist(c, goal)
          if (d > 0.3) walkStep(c, goal.x, goal.z, d > 1.5 ? 1.6 : 1.05)
        }
        if (sim.t > nextCall) {
          nextCall = sim.t + 5
          const c = cast[Math.floor(Math.random() * cast.length)]!
          puff(c, 'note', 2, 1.9)
          c.flash = { emote: plan.emote, until: sim.t + 2.5 }
          const call = plan.calls?.[calls++ % plan.calls.length]
          if (call) say(c, call, cast.filter((o) => o !== c))
        }
        yield
      }
    }
    for (const c of cast) {
      c.convo = null
      c.emote = 'cheer'
      fill(c, 'fun', 0.6)
      fill(c, 'company', 0.4)
      feel(c, 'happy', 8)
    }
    sim.counts[plan.id] = (sim.counts[plan.id] ?? 0) + 1
    yield* wait(2)
  } finally {
    for (const c of cast) {
      c.emote = null
      c.convo = null
      clearCarry(c)
    }
  }
}

/** Santa walks the chalet aisle (z 22) west and back, ringing a bell and waving at the stalls. */
export function* santaWalk(a: Agent): Gen {
  a.free = false
  a.status = 'ringing a bell along the chalet aisle'
  giveCarry(a, 'gift', 120)
  const bells = ACTIVITIES.find((s) => s.id === 'bells')
  const stops: Point[] = [{ x: -13, z: 22 }, { x: -18, z: 22 }, { x: -24, z: 22 }, { x: -29.5, z: 22 }, { x: -22, z: 22 }, { x: -14, z: 22 }]
  try {
    for (const p of stops) {
      if (!isFree(p.x, p.z)) continue
      if (!(yield* goTo(a, p.x, p.z, 0.9, 0.9, 45))) return
      a.emote = 'ring'
      bells?.perform(audible(a))
      puff(a, 'sparkle', 2, 1.6)
      yield* wait(1.4)
      a.emote = 'wave'
      yield* wait(1.2)
      a.emote = null
    }
    sim.counts.santaWalk = (sim.counts.santaWalk ?? 0) + 1
  } finally {
    a.emote = null
    clearCarry(a)
  }
}
