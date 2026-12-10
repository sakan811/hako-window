import { canSee, isFree } from '../core/nav'
import { LAYOUT } from '../core/layout'
import { occupied, type Activity, type ActivityKind } from '../interact/activities'
import { spawn } from '../interact/bursts'
import type { Point } from '../characters/npcData'
import { RIDE_SLOTS, rideSeatPose, type RideKind } from '../props/rideState'
import { audible, dist, feel, fill, goAll, goTo, join, leave, notice, puff, rnd, say, sim, wait, walkStep, yawTo, type Agent, type Gen, type Script } from './core'
import { TALKS } from './people'
import type { Emote, Need, Story, StoryStep, Talk } from './types'

/** What doing an activity looks like, and which needs it fills. */
const DOING: Partial<Record<ActivityKind, Emote>> = {
  wave: 'wave', play: 'dance', sip: 'sip', wish: 'pray', warm: 'warm', pet: 'pet', ring: 'ring', admire: 'lookup', post: 'point',
}
export const FILLS: Record<ActivityKind, Partial<Record<Need, number>>> = {
  sit: { rest: 0.7 }, sip: { food: 0.5, warmth: 0.3 }, warm: { warmth: 0.7 }, wish: { fun: 0.3 }, watch: { fun: 0.4 }, admire: { fun: 0.35 },
  play: { fun: 0.6 }, wave: { fun: 0.3 }, pet: { fun: 0.4, company: 0.2 }, ring: { fun: 0.4 }, post: { company: 0.2, fun: 0.2 },
}

const KID_PACE = 1.35
export const pace = (a: Agent) => (a.def.route.kind === 'wander' ? Math.max(0.7, a.def.route.speed) : a.person.role === 'kid' ? KID_PACE : 0.95)
const name = (a: Agent) => a.def.name

/** Turn to face someone or something. */
function face(a: Agent, p: Point): void {
  a.faceYaw = yawTo(a, p)
}

// ---------------- doing things alone ----------------

export function* doActivity(a: Agent, spot: Activity): Gen {
  occupied.set(spot.id, a.id)
  try {
    a.status = `off to ${spot.label}`
    if (!(yield* goTo(a, spot.x, spot.z, pace(a)))) return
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
  feel(a, 'happy')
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

/** `a` walks over to `b`; `b` notices and waits. Returns whether they met. */
function* approach(a: Agent, b: Agent): Generator<void, boolean> {
  b.status = `waiting for ${name(a)}`
  const d = dist(a, b)
  if (d > 1.4) {
    // `b` stands still, so the meeting point is fixed: a step short of them on this side
    const dirs = [0, 0.7, -0.7, 1.4, -1.4, 2.4]
    const base = yawTo(b, a)
    let goal = { x: b.x + Math.sin(base) * 1.15, z: b.z + Math.cos(base) * 1.15 }
    for (const off of dirs) {
      const p = { x: b.x + Math.sin(base + off) * 1.15, z: b.z + Math.cos(base + off) * 1.15 }
      if (isFree(p.x, p.z)) {
        goal = p
        break
      }
    }
    const walk = goTo(a, goal.x, goal.z, pace(a) * 1.1, 1)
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
  return dist(a, b) < 2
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
      talked.set(key, { until: sim.t + rnd(70, 120), n })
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
    const walk = goTo(a, spot.x, spot.z, 0.9)
    let aim: Point = b
    let aimAt = 0
    for (;;) {
      const r = walk.next()
      // `b` heads for the spot at `a`'s shoulder, updated now and then (a new goal means a new path)
      if (sim.t > aimAt) {
        aimAt = sim.t + 0.6
        const side = { x: a.x - Math.cos(a.yaw) * 0.85, z: a.z + Math.sin(a.yaw) * 0.85 }
        aim = isFree(side.x, side.z) ? side : { x: a.x - Math.sin(a.yaw) * 0.95, z: a.z - Math.cos(a.yaw) * 0.95 }
      }
      if (dist(b, aim) > 0.25 && (dist(b, a) > 0.75 || dist(aim, a) > dist(b, a))) walkStep(b, aim.x, aim.z, dist(b, aim) > 1.6 ? 1.3 : 0.95)
      if (r.done) {
        if (!r.value) return
        break
      }
      yield
    }
    yield* goTo(b, spot.x + (a.x - spot.tx) * 0.1 + 0.95, spot.z, 1, 2)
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

const counters = new Map<string, { x: number; z: number; dx: number; dz: number }>()
/** Where customers stand: the first open direction around the vendor, starting in front. */
function counterOf(v: Agent): { x: number; z: number; dx: number; dz: number } {
  let c = counters.get(v.id)
  if (!c) {
    const base = v.def.route.kind === 'idle' ? v.def.route.rotY : v.yaw
    let ang = base
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 3.1]) {
      const x = v.x + Math.sin(base + off) * 1.25
      const z = v.z + Math.cos(base + off) * 1.25
      if (isFree(x, z) && isFree(x + Math.sin(base + off), z + Math.cos(base + off))) {
        ang = base + off
        break
      }
    }
    c = { x: v.x + Math.sin(ang) * 1.25, z: v.z + Math.cos(ang) * 1.25, dx: Math.sin(ang), dz: Math.cos(ang) }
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
        const ok = yield* goTo(a, c.x + c.dx * place * 1.1, c.z + c.dz * place * 1.1, pace(a), 1.2)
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
    const to = isFree(side.x, side.z) ? side : isFree(other.x, other.z) ? other : null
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
  } finally {
    v.queue = v.queue.filter((id) => id !== a.id)
  }
}

// ---------------- audiences ----------------

export const SEATS = 5
/** Stand in the arc in front of a performer, listen, clap, and join in. */
export function* watchShow(a: Agent, p: Agent): Gen {
  let slot = -1
  for (let i = 0; i < SEATS; i++) {
    const ang = p.faceYaw + (i - (SEATS - 1) / 2) * 0.5
    if (!p.audience.has(i) && isFree(p.x + Math.sin(ang) * 2.4, p.z + Math.cos(ang) * 2.4)) {
      slot = i
      break
    }
  }
  if (slot < 0) return
  p.audience.set(slot, a.id)
  try {
    const ang = p.faceYaw + (slot - (SEATS - 1) / 2) * 0.5
    a.status = `going to hear ${name(p)} play`
    if (!(yield* goTo(a, p.x + Math.sin(ang) * 2.4, p.z + Math.cos(ang) * 2.4, pace(a)))) return
    a.status = `listening to ${name(p)}`
    const end = sim.t + rnd(14, 26)
    while (sim.t < end) {
      face(a, p)
      const r = Math.random()
      a.emote = r < 0.35 ? 'listen' : r < 0.6 ? 'clap' : r < 0.8 ? 'dance' : 'sing'
      if (a.emote === 'sing') puff(a, 'note', 1, 1.8)
      yield* wait(rnd(3, 5))
    }
    a.emote = 'clap'
    p.needs.company = 1
    yield* wait(2)
    fill(a, 'fun', 0.7)
    fill(a, 'company', 0.2)
    feel(a, 'happy', 10)
  } finally {
    p.audience.delete(slot)
  }
}

// ---------------- playing ----------------

/** Two or more kids and a lot of snow. */
export function* snowballFight(a: Agent, b: Agent): Gen {
  a.status = b.status = 'plotting something with snow'
  if (dist(a, b) > 5) yield* goTo(a, b.x, b.z, KID_PACE, 5)
  // find a clear throwing distance
  for (const ang of [0, 0.8, 1.6, 2.4, 3.1, 3.9, 4.7, 5.5]) {
    const x = b.x + Math.sin(ang) * 4
    const z = b.z + Math.cos(ang) * 4
    if (!isFree(x, z) || !canSee(x, z, b.x, b.z)) continue
    yield* goTo(a, x, z, KID_PACE)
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
  if (!(yield* goAll([{ a, x: x - 0.65, z, speed: 1.3 }, { a: b, x: x + 0.65, z, speed: 1.3 }]))) return
  if (dist(a, b) < 0.75) yield* goTo(b, a.x + 1.1, a.z, 1.0, 0.5)
  yield* chat(s, a, b, 'meet')
}

/** One step of a story. Calls `done` once it has really happened. */
export function* storyStep(story: Story, st: StoryStep, a: Agent, to: Agent | null, done: () => void): Gen {
  if (st.kind === 'give' && to) {
    a.status = `looking for ${name(to)}`
    to.status = `meeting ${name(a)}`
    if (!(yield* goAll([{ a, x: st.x - 0.55, z: st.z, speed: 1.4 }, { a: to, x: st.x + 0.55, z: st.z, speed: 1.4 }]))) return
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
  const q = rideQueues[kind]
  q.push(a.id)
  try {
    a.status = `off to ride ${RIDE_LABEL[kind]}`
    const base = rideQueueBase(kind)
    let place = -1
    let slot = -1
    const giveUp = sim.t + 35
    for (;;) {
      const now = q.indexOf(a.id)
      if (now !== place) {
        place = now
        const tx = base.x + base.dx * place * 0.9
        const tz = base.z + base.dz * place * 0.9
        const ok = yield* goTo(a, tx, tz, pace(a), 1.2)
        if (!ok && place === 0) return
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
  const walk = goTo(a, dest.x, dest.z, 0.9)
  let aim: Point = b
  let aimAt = 0
  for (;;) {
    const r = walk.next()
    if (sim.t > aimAt) {
      aimAt = sim.t + 0.6
      const side = { x: a.x - Math.cos(a.yaw) * 0.85, z: a.z + Math.sin(a.yaw) * 0.85 }
      aim = isFree(side.x, side.z) ? side : { x: a.x - Math.sin(a.yaw) * 0.95, z: a.z - Math.cos(a.yaw) * 0.95 }
    }
    if (dist(b, aim) > 0.25 && (dist(b, a) > 0.75 || dist(aim, a) > dist(b, a))) {
      walkStep(b, aim.x, aim.z, dist(b, aim) > 1.6 ? 1.3 : 0.95)
    }
    if (r.done) break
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
  for (let z = 33.5; z <= 38.0; z += 1.1) {
    for (let x = -2.2; x <= 6.0; x += 1.1) candidates.push({ x, z })
  }
  for (let z = 29.5; z <= 32.5; z += 1.1) {
    for (let x = -5.5; x <= 5.5; x += 1.1) candidates.push({ x, z })
  }
  for (const p of candidates) {
    if (isFree(p.x, p.z)) HALL_SPOTS.push(p)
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
