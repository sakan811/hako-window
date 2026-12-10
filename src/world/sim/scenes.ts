import { canSee, isFree } from '../core/nav'
import { LAYOUT } from '../core/layout'
import { occupied, type Activity, type ActivityKind } from '../interact/activities'
import { spawn } from '../interact/bursts'
import type { Point } from '../characters/npcData'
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
export const areFriends = (a: Agent, b: Agent) => a.person.friends.includes(b.id)

const lastTalk = new Map<string, Talk>()
/** A conversation for two people: one written for them if there is one, else a generic one for their roles. */
function pickTalk(kind: Talk['kind'], a: Agent, b: Agent): { lines: Talk['lines']; flip: boolean } | null {
  const own: { t: Talk; flip: boolean }[] = []
  const generic: typeof own = []
  const ok = (want: string, who: Agent) => want === '*' || want === who.id
  const okRole = (want: string, who: Agent) => want === 'any' || want === who.person.role
  for (const t of TALKS) {
    if (t.kind !== kind) continue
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
  const fresh = pool.filter((p) => lastTalk.get(key) !== p.t)
  const list = fresh.length ? fresh : pool
  const hit = list[Math.floor(Math.random() * list.length)]
  if (!hit) return null
  lastTalk.set(key, hit.t)
  return { lines: hit.t.lines, flip: hit.flip }
}

/** Two people who already stand together say their lines, with gestures. */
function* converse(a: Agent, b: Agent, kind: Talk['kind']): Gen {
  const talk = pickTalk(kind, a, b)
  if (!talk) return
  const pair = [a, b] as const
  for (const [i, [who, text]] of talk.lines.entries()) {
    const sp = pair[talk.flip ? 1 - who : who] as Agent
    const li = sp === a ? b : a
    face(sp, li)
    face(li, sp)
    sp.lookAt = li
    li.lookAt = sp
    const secs = say(sp, text, [li])
    sp.emote = 'talk'
    li.emote = 'listen'
    yield* wait(secs)
    // the punchline
    if (i === talk.lines.length - 1 && kind !== 'buy') {
      sp.emote = li.emote = 'laugh'
      feel(sp, 'laugh', 3)
      feel(li, 'laugh', 3)
      yield* wait(1.6)
    }
  }
  a.emote = b.emote = null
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

export function* chat(a: Agent, b: Agent, kind: 'chat' | 'meet' = 'chat'): Gen {
  a.status = b.status = `having a word with ${name(b)}`
  if (kind === 'chat' && !(yield* approach(a, b))) return
  a.status = `chatting with ${name(b)}`
  b.status = `chatting with ${name(a)}`
  notice(a)
  yield* converse(a, b, kind)
  const key = pairKey(a, b)
  const n = (talked.get(key)?.n ?? 0) + 1
  talked.set(key, { until: sim.t + rnd(70, 120), n })
  for (const p of [a, b]) {
    fill(p, 'company', 0.6)
    fill(p, 'fun', 0.15)
    feel(p, 'happy', 10)
    p.convo = null
  }
  if (areFriends(a, b)) {
    a.emote = b.emote = kind === 'meet' || n % 3 === 0 ? 'hug' : 'wave'
    puff({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, 'heart', 2)
    yield* wait(1.8)
  }
}

/** Talk a friend into coming along: walk there side by side, enjoy it together, part as better friends. */
export function* invite(a: Agent, b: Agent, spot: Activity): Gen {
  occupied.set(spot.id, a.id)
  try {
    if (!(yield* approach(a, b))) return
    yield* converse(a, b, 'chat')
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
    const giveUp = sim.t + 120
    for (;;) {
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
    yield* converse(a, v, 'buy')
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

export function* meeting(a: Agent, b: Agent, x: number, z: number): Gen {
  a.status = `meeting ${name(b)}`
  b.status = `meeting ${name(a)}`
  if (!(yield* goAll([{ a, x: x - 0.58, z, speed: 1.3 }, { a: b, x: x + 0.58, z, speed: 1.3 }]))) return
  yield* chat(a, b, 'meet')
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
