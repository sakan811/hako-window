import { newFollower, steerTarget, wayOut, type Follower } from '../core/nav'
import { resolveMovement, useWorld } from '../core/store'
import { LAYOUT } from '../core/layout'
import { marketPhase } from '../core/phase'
import { weatherAt } from '../core/wind'
import { rideSeatPose } from '../props/rideState'
import { NPCS, type NpcDef, type NpcRoute, type Point } from '../characters/npcData'
import { lerpAngle } from '../characters/angle'
import { BARK_GLYPHS } from '../characters/Bubble'
import { spawn } from '../interact/bursts'
import { PEOPLE } from './people'
import { NEEDS, type Emote, type HeldItem, type Mood, type Need, type Person } from './types'
import type { RideKind } from '../props/rideState'
import { clamp01 } from '../core/math'

/**
 * The people simulation, headless: no React, no three.js. `director.ts` ticks it once per frame and `characters/Npcs.tsx`
 * draws each Agent. Behaviour is written as generator scripts (`yield` = wait one tick), so a scene with several people
 * reads top to bottom, and clean-up lives in `finally` (a script that is cut short still runs it).
 */

export type Gen = Generator<void, void>

/** Anything that walks: people and the cat. */
export type Mover = { id: string; x: number; z: number; yaw: number; moving: boolean; speed: number; follower: Follower; stall: number }

/** `release` frees claims made before the first tick: closing a generator that never ran skips its `finally`. */
export type Script = { name: string; cast: Agent[]; gen: Gen; release?: () => void }

export type PerformanceKind = 'carol' | 'organ' | 'busker'
export type BuskerPerformance = { active: boolean; kind: PerformanceKind; weight: number }
export type Stage = {
  id: string
  kind: PerformanceKind
  x: number
  z: number
  yaw: number
  performer: Agent
  audience: Map<number, string>
  phraseSeq: number
}

export type Agent = Mover & {
  def: NpcDef
  person: Person
  /** Height of the body (sitting on a bench). */
  y: number
  script: Script | null
  /** Visitors only: outside the map (not drawn, not recruited, not collided with). */
  gone: boolean
  /** May be drawn into someone else's scene right now. */
  free: boolean
  /** What to start when the current script ends (else back to `life`). */
  next: (() => void) | null
  needs: Record<Need, number>
  emote: Emote | null
  /** A short gesture over the current emote (a wave in passing). */
  flash: { emote: Emote; until: number } | null
  held: HeldItem | null
  /** Temporarily carried prop after finishing a scene (cup, snack, omikuji, lantern). */
  carry: { item: HeldItem; until: number } | null
  moodNow: Mood | null
  moodUntil: number
  /** Where the body turns while standing, radians. */
  faceYaw: number
  /** Head turn relative to the body, radians. `ref`-shaped so the model can read it per frame. */
  look: { current: number }
  lookAt: Point | null
  lookUntil: number
  nextLook: number
  bark: { glyph: string; until: number }
  nextBark: number
  /** The line being spoken in this person's conversation, by them or their partner; the HUD captions it. */
  convo: { speaker: string; text: string; seq: number } | null
  /** What they are up to, in a few words (HUD). */
  status: string
  nextOuting: number
  pointIdx: number
  /** Vendors: people waiting. */
  queue: string[]
  /** Performers: audience slots. */
  audience: Map<number, string>
  /** Performers: incremented at the end of each musical phrase. */
  phraseSeq: number
  /** Workers: the crate cart they push. */
  cart: { load: number; speed: number } | null
  /** For NPCs with a companion: what the companion is doing. */
  companionEmote: Emote | null
  /** Active ride seat when aboard carousel / wheel / flyer. */
  ride: { kind: RideKind; slot: number } | null
  /** Vendors: true when stall has closed for the night. */
  closed: boolean
  /** Vendors: true once counter tidying ran for this closing cycle. */
  tidied: boolean
  /** Last few activity or vendor ids visited, most recent last, so errands vary naturally. */
  recent: string[]
}

export type Ball = { x0: number; z0: number; x1: number; z1: number; at: number; secs: number }

export const sim = {
  /** Simulated seconds. */
  t: 0,
  dt: 0,
  phase: 0,
  /** Sim time when the current phase started. */
  phaseStart: 0,
  /** True during the mid-evening heavy snow swell (`weatherAt(renderT).isHeavySnow`). */
  heavySnow: false,
  agents: new Map<string, Agent>(),
  scripts: new Set<Script>(),
  /** Active temporary stage performances (barrel organ, bandstand). */
  stages: new Map<string, Stage>(),
  /** Snowballs in flight. */
  balls: [] as Ball[],
  /** Objects lying about (stories): key -> item and place. */
  ground: new Map<string, { item: HeldItem; x: number; z: number }>(),
  /** Everyone looks up until this time (fireworks). */
  showUntil: 0,
  /** People needed for a meeting or a story as soon as they are free: they start no errands of their own. */
  reserved: new Set<string>(),
  /** Someone just started something worth a glance; `seq` bumps per event. */
  lastAct: { seq: 0, x: 0, z: 0, by: '' },
  /** How often each kind of script has run, for tests and tuning. */
  counts: {} as Record<string, number>,
}

/** Sounds and bursts only happen this close to the camera focus. */
const NEAR = 24
const AUDIBLE = 14
const HEAD_DIST = 3.5
const REACT_DIST = 5
const SEP_DIST = 1.1
/** Seconds without getting anywhere before a walker squeezes past people, and before they give up on the goal. */
const PIN_SQUEEZE = 1.2
const PIN_GIVE_UP = 4
const pinnedFrom = new WeakMap<object, { x: number; z: number; t: number; seen: number }>()

export const rnd = (a: number, b: number) => a + Math.random() * (b - a)
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const yawTo = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.z - from.z)

function focusDist(p: Point): number {
  return dist(useWorld.getState().focus, p)
}
export const audible = (p: Point) => focusDist(p) < AUDIBLE
/** Burst above someone's head, only where the visitor might see it. */
export function puff(p: Point, kind: Parameters<typeof spawn>[0]['kind'], n = 1, y = 1.7): void {
  if (focusDist(p) < NEAR) spawn({ kind, x: p.x, y, z: p.z, n })
}

export function newMover(id: string, x: number, z: number, yaw = 0): Mover {
  return { id, x, z, yaw, moving: false, speed: 0, follower: newFollower(), stall: 0 }
}

function newAgent(def: NpcDef): Agent {
  const r = def.route
  const p0 = r.kind === 'idle' ? r : (r.points[0] ?? { x: 0, z: 0 })
  const yaw = r.kind === 'idle' ? r.rotY : 0
  const person: Person = PEOPLE[def.id] ?? { role: 'visitor', friends: [] }
  return {
    ...newMover(def.id, p0.x, p0.z, yaw),
    def,
    person,
    y: 0,
    script: null,
    gone: false,
    free: false,
    next: null,
    needs: Object.fromEntries(NEEDS.map((n) => [n, rnd(0.35, 0.85)])) as Record<Need, number>,
    emote: null,
    flash: null,
    held: person.prop ?? null,
    carry: null,
    moodNow: null,
    moodUntil: 0,
    faceYaw: yaw,
    look: { current: 0 },
    lookAt: null,
    lookUntil: 0,
    nextLook: 0,
    bark: { glyph: '…', until: 0 },
    nextBark: rnd(6, 30),
    convo: null,
    status: '',
    nextOuting: rnd(3, 18),
    pointIdx: 0,
    queue: [],
    audience: new Map(),
    phraseSeq: 0,
    cart: person.role === 'worker' ? { load: 4, speed: 0 } : null,
    companionEmote: null,
    ride: null,
    closed: false,
    tidied: false,
    recent: [],
  }
}
/** Dev-time data checks: these mistakes otherwise fail silently (visitor fallback, overwritten duplicate, ignored hobbies). */
function checkNpcData() {
  const seen = new Set<string>()
  for (const def of NPCS) {
    if (seen.has(def.id)) console.error(`[npc] duplicate id "${def.id}": the later definition overwrites the earlier one`)
    seen.add(def.id)
    const person = PEOPLE[def.id]
    if (!person) console.error(`[npc] "${def.id}" has no PEOPLE entry (falls back to a plain visitor)`)
    else if (def.hobbies?.length && !person.roams && def.route.kind !== 'wander') console.error(`[npc] "${def.id}" has hobbies but neither roams nor wanders, so they never go out`)
  }
}
if (import.meta.env.DEV) checkNpcData()
for (const def of NPCS) sim.agents.set(def.id, newAgent(def))

// ---------------- scripts ----------------

/** Start a scene. Everyone in `cast` drops what they were doing. Never call from inside a cast member's own script (set `next`). */
export function run(name: string, cast: Agent[], make: (s: Script) => Gen): Script {
  const s: Script = { name, cast: [], gen: null as unknown as Gen }
  for (const a of cast) join(s, a)
  s.gen = make(s)
  sim.scripts.add(s)
  sim.counts[name] = (sim.counts[name] ?? 0) + 1
  return s
}

/** Draw someone into a running scene. */
export function join(s: Script, a: Agent): void {
  const old = a.script
  if (old && old !== s) {
    old.cast = old.cast.filter((c) => c !== a)
    if (old.cast.length === 0) drop(old)
  }
  settle(a)
  // whatever they had planned is out of date now
  a.next = null
  a.script = s
  s.cast.push(a)
}

/** Cut a script short and run its clean-up. */
export function drop(s: Script): void {
  sim.scripts.delete(s)
  s.gen.return()
  s.release?.()
}

/** End a scene for everyone in it: its steps move the whole cast, so nobody can be taken out of it and sent elsewhere. */
export function end(s: Script): void {
  for (const a of [...s.cast]) leave(s, a)
  drop(s)
}

/** Let someone leave a running scene early. */
export function leave(s: Script, a: Agent): void {
  s.cast = s.cast.filter((c) => c !== a)
  if (a.script === s) {
    a.script = null
    settle(a)
  }
}

export function giveCarry(a: Agent, item: HeldItem, secs: number): void {
  if (a.person.prop) return
  a.carry = { item, until: sim.t + secs }
  a.held = item
}

export function clearCarry(a: Agent): void {
  a.carry = null
  a.held = a.person.prop ?? null
}

/** Remember a visited activity or vendor (capped at 4) so NPCs explore instead of repeating the same spot. */
export function rememberPlace(a: Agent, key: string): void {
  const prev = a.recent.indexOf(key)
  if (prev >= 0) a.recent.splice(prev, 1)
  a.recent.push(key)
  if (a.recent.length > 4) a.recent.shift()
}

/** Multiplier (0.35..1) lowering the pull of recently visited places. */
export function noveltyOf(a: Agent, key: string): number {
  const idx = a.recent.indexOf(key)
  if (idx < 0) return 1
  const age = a.recent.length - 1 - idx // 0 = most recent
  return age === 0 ? 0.35 : age === 1 ? 0.55 : 0.78
}

function settle(a: Agent): void {
  a.free = false
  a.emote = null
  a.companionEmote = null
  a.convo = null
  a.ride = null
  if (a.carry && sim.t < a.carry.until) a.held = a.carry.item
  else {
    a.carry = null
    a.held = a.person.prop ?? null
  }
  a.faceYaw = a.yaw
}

/** Advance every script one tick; people whose script ended get `next`, or `life`. */
export function stepScripts(life: (a: Agent) => Gen): void {
  for (const s of [...sim.scripts]) {
    if (!sim.scripts.has(s)) continue // ended by someone earlier in this loop
    let done: boolean
    try {
      done = s.gen.next().done === true
    } catch (e) {
      console.error(`[sim] script ${s.name} failed`, e)
      done = true
    }
    if (!done) continue
    sim.scripts.delete(s)
    for (const a of s.cast) {
      a.script = null
      settle(a)
    }
  }
  for (const a of sim.agents.values()) {
    if (a.script || a.gone) continue
    const next = a.next
    a.next = null
    next?.()
    if (!a.script) run('life', [a], () => life(a))
  }
}

export function* wait(secs: number): Gen {
  const end = sim.t + secs
  while (sim.t < end) yield
}

/**
 * A district's walls exist only while it is open, so people elsewhere cut straight through its buildings. Call once its
 * colliders are in, before it is seen: whoever is then inside something solid, or shut in where they have no business, is put outside.
 */
export function freeStranded(cat?: Mover & { still: boolean }, dog?: Mover): string[] {
  const freed: string[] = []
  const free = (m: Mover, home: readonly Point[]) => {
    const out = wayOut(m.x, m.z, home)
    if (!out) return
    m.x = out.x
    m.z = out.z
    m.follower.version = -1
    freed.push(m.id)
  }
  for (const a of sim.agents.values()) {
    // on their way in or out through a gate, they are off the walkable ground on purpose
    if (a.gone || a.ride || ((a.script?.name === 'arrive' || a.script?.name === 'leave') && LAYOUT.gates.some((g) => dist(a, g.out) < 4))) continue
    const route = activeRoute(a.def)
    free(a, route.kind === 'wander' ? route.points : [route])
  }
  // a cat at rest picked its spot; the dog belongs with its owner, who is outside by now
  if (cat && !cat.still) free(cat, [])
  if (dog) free(dog, [])
  sim.counts.freed = (sim.counts.freed ?? 0) + freed.length
  return freed
}

/** Walk to (x, z). Returns whether they got within `within` metres of it. */
export function* goTo(m: Mover, x: number, z: number, speed: number, within = 0.7, maxSecs = 65): Generator<void, boolean> {
  m.follower.version = -1
  m.stall = 0
  const end = sim.t + maxSecs
  while (sim.t < end && !walkStep(m, x, z, speed)) yield
  return Math.hypot(m.x - x, m.z - z) < within
}

/**
 * Walk in a straight line, ignoring colliders and the world clamp. Only for the few metres between a gate's `out` point
 * (outside WORLD) and its threshold, where there is nothing to bump into and the nav grid does not reach.
 */
export function* walkStraight(m: Mover, x: number, z: number, speed: number, maxSecs = 20): Gen {
  const end = sim.t + maxSecs
  while (sim.t < end) {
    const dx = x - m.x
    const dz = z - m.z
    const d = Math.hypot(dx, dz)
    if (d < 0.1) break
    const step = Math.min(d, speed * sim.dt)
    m.x += (dx / d) * step
    m.z += (dz / d) * step
    m.moving = true
    m.speed = speed
    m.yaw = lerpAngle(m.yaw, Math.atan2(dx, dz), 1 - Math.exp(-8 * sim.dt))
    yield
  }
}

/** Several people walk at once; waits for the slowest. True when all arrived. */
export function* goAll(moves: readonly { a: Mover; x: number; z: number; speed?: number }[], maxSecs = 50): Generator<void, boolean> {
  const gens = moves.map((m) => goTo(m.a, m.x, m.z, m.speed ?? 1, 1, maxSecs))
  const ok: (boolean | null)[] = gens.map(() => null)
  for (;;) {
    let busy = false
    gens.forEach((g, i) => {
      if (ok[i] !== null) return
      const r = g.next()
      if (r.done) ok[i] = r.value
      else busy = true
    })
    if (!busy) return ok.every(Boolean)
    yield
  }
}

// ---------------- speech and mood ----------------

let seq = 0
/** `a` says a line; everyone in `heard` (and `a`) carries it for the HUD caption. Returns how long it takes to say. */
export function say(a: Agent, text: string, heard: readonly Agent[] = []): number {
  const line = { speaker: a.def.name, text, seq: ++seq }
  a.convo = line
  for (const h of heard) h.convo = line
  a.bark.glyph = text.includes('♪') ? '♪' : text.endsWith('!') ? '!' : '…'
  const secs = 1.8 + text.length * 0.055
  a.bark.until = sim.t + secs
  a.nextBark = sim.t + secs + 8
  return secs
}

export function feel(a: Agent, mood: Mood, secs = 5): void {
  a.moodNow = mood
  a.moodUntil = sim.t + secs
}

export function moodOf(a: Agent): Mood {
  if (a.moodNow && sim.t < a.moodUntil) return a.moodNow
  if (a.needs.rest < 0.12) return 'sleepy'
  if (a.needs.company < 0.1) return 'sad'
  return Math.min(a.needs.fun, a.needs.warmth) > 0.55 ? 'happy' : 'calm'
}

export function fill(a: Agent, need: Need, amount: number): void {
  a.needs[need] = clamp01(a.needs[need] + amount)
}

/** Tell bystanders that something happened here. */
export function notice(a: Agent): void {
  sim.lastAct.seq++
  sim.lastAct.x = a.x
  sim.lastAct.z = a.z
  sim.lastAct.by = a.id
}

export function activeRoute(def: NpcDef): NpcRoute {
  return def.schedule?.find((e) => e.phase === sim.phase)?.route ?? def.route
}

// ---------------- movement ----------------

/** dev only: unreachable goals already reported */
const warned = new Set<string>()

/** Is (tx, tz) right ahead, and blocked by nothing but the collider that stands there for `m`? */
function ownSpot(m: Mover, tx: number, tz: number): boolean {
  const d = Math.hypot(tx - m.x, tz - m.z)
  if (d < 0.08 || d > 1.5) return false
  const off = (self?: string) => {
    const p = resolveMovement(tx, tz, 0.4, self)
    return Math.hypot(p.x - tx, p.z - tz)
  }
  return off(m.id) < 0.01 && off() > 0.01
}

/** Move one step toward (tx, tz) around colliders and people. True when there, unreachable, or stalled for 1.5 s. */
export function walkStep(m: Mover, tx: number, tz: number, speed: number): boolean {
  const { dt } = sim
  // Where this walker last got anywhere. Pushed back by someone standing by the goal, they jitter in place and every other
  // tick looks like progress, so `stall` alone never fires.
  let from = pinnedFrom.get(m)
  if (!from || sim.t - from.seen > 0.5 || Math.hypot(m.x - from.x, m.z - from.z) > 0.3) pinnedFrom.set(m, (from = { x: m.x, z: m.z, t: sim.t, seen: sim.t }))
  from.seen = sim.t
  const pinned = sim.t - from.t
  if (pinned > PIN_GIVE_UP) {
    pinnedFrom.delete(m)
    return true
  }
  let wp = steerTarget(m.follower, m.x, m.z, tx, tz, 0.08)
  // back at their own spot, the grid stops them at the edge of their own collider: only that one lets them in
  if (!wp && ownSpot(m, tx, tz)) wp = { x: tx, z: tz }
  if (!wp) {
    // within 1 m the goal itself touches a prop and this is the nearest cell to it, not a stranded walker
    if (import.meta.env.DEV && m.follower.path.length === 0 && Math.hypot(tx - m.x, tz - m.z) > 1) {
      const key = `${m.id}#${tx.toFixed(1)},${tz.toFixed(1)}`
      if (!warned.has(key)) {
        warned.add(key)
        console.warn(`[npc] ${m.id}: (${tx.toFixed(1)}, ${tz.toFixed(1)}) is unreachable from (${m.x.toFixed(1)}, ${m.z.toFixed(1)})`)
      }
    }
    return true
  }
  const ex = wp.x - m.x
  const ez = wp.z - m.z
  const d = Math.hypot(ex, ez)
  if (d < 1e-4) return true
  const step = Math.min(d, speed * dt)
  let vx = (ex / d) * step
  let vz = (ez / d) * step
  const mine = sim.agents.get(m.id)?.script
  for (const q of sim.agents.values()) {
    // people in the same scene may stand closer, but never inside each other
    if (q.id === m.id || q.ride || q.gone) continue
    const sep = pinned > PIN_SQUEEZE || (mine && q.script === mine) ? 0.55 : SEP_DIST
    const dx = m.x - q.x
    const dz = m.z - q.z
    const d2 = dx * dx + dz * dz
    if (d2 < sep * sep && d2 > 1e-6) {
      const qd = Math.sqrt(d2)
      const k = (1 - qd / sep) * speed * dt * 0.8
      vx += (dx / qd) * k
      vz += (dz / qd) * k
    }
  }
  const next = resolveMovement(m.x + vx, m.z + vz, 0.4, m.id)
  const progress = d - Math.hypot(wp.x - next.x, wp.z - next.z)
  // pinned, sliding sideways or oscillating: re-plan once at 0.5 s, give up at 1.5 s
  const prev = m.stall
  m.stall = progress < step * 0.2 ? prev + dt : 0
  if (prev <= 0.5 && m.stall > 0.5) m.follower.version = -1
  if (m.stall > 1.5) {
    m.stall = 0
    return true
  }
  m.moving = Math.hypot(next.x - m.x, next.z - m.z) > 1e-4
  m.speed = speed
  m.x = next.x
  m.z = next.z
  m.yaw = lerpAngle(m.yaw, Math.atan2(ex, ez), 1 - Math.exp(-8 * dt))
  return false
}

const DRAIN: Record<Need, number> = { warmth: 1 / 190, food: 1 / 230, fun: 1 / 170, company: 1 / 140, rest: 1 / 260 }
let reactSeq = 0

/** Everything that happens to people regardless of script: needs, turning, glances, small bubbles. */
export function stepBodies(): void {
  const { dt, t } = sim
  const reacting = reactSeq !== sim.lastAct.seq
  reactSeq = sim.lastAct.seq
  const turn = 1 - Math.exp(-6 * dt)
  for (const a of sim.agents.values()) {
    if (a.gone) continue
    for (const n of NEEDS) a.needs[n] = Math.max(0, a.needs[n] - DRAIN[n] * (a.person.drain?.[n] ?? 1) * dt)
    if (a.flash && t >= a.flash.until) a.flash = null
    if (a.carry && t >= a.carry.until && a.script?.name === 'life') clearCarry(a)
    if (a.held === 'cup' && a.script?.name === 'life' && Math.random() < dt * 0.4) puff(a, 'steam', 1, 1.35)
    if (a.ride) {
      const pose = rideSeatPose(a.ride.kind, a.ride.slot)
      a.x = pose.x
      a.y = pose.y
      a.z = pose.z
      a.yaw = pose.yaw
      a.faceYaw = pose.yaw
    }
    if (a.cart) a.cart.speed = a.moving ? a.speed : 0
    if (a.moving) a.faceYaw = a.yaw
    else if (!a.ride) {
      const sway = a.def.idle === 'sway' && !a.emote ? Math.sin(t * 1.3 + a.def.id.length) * 0.18 : 0
      a.yaw = lerpAngle(a.yaw, a.faceYaw + sway, turn)
    }

    // a bystander glances at whatever just happened, now and then with a little heart or note
    if (reacting && sim.lastAct.by !== a.id && !a.emote) {
      const d = dist(a, sim.lastAct)
      if (d < REACT_DIST && d > 0.6) {
        a.lookAt = { x: sim.lastAct.x, z: sim.lastAct.z }
        a.lookUntil = t + rnd(2, 3)
        a.nextLook = a.lookUntil
        if (Math.random() < 0.18) puff(a, Math.random() < 0.5 ? 'heart' : 'note', 1, 2)
      }
    }
    if (t > a.nextLook) {
      a.nextLook = t + rnd(1.5, 3.5)
      let best: Agent | null = null
      let bestD = HEAD_DIST
      for (const q of sim.agents.values()) {
        if (q === a || q.gone) continue
        const d = dist(a, q)
        if (d < bestD) {
          bestD = d
          best = q
        }
      }
      a.lookAt = best
      // nobody near speaks in a bubble on their own; with a neighbour it is chatter
      if (t > a.nextBark && a.script?.name === 'life') {
        a.nextBark = t + (best ? rnd(7, 13) : rnd(20, 40))
        a.bark.glyph = BARK_GLYPHS[Math.floor(Math.random() * (best ? 3 : BARK_GLYPHS.length))] ?? '…'
        a.bark.until = t + 3
      }
    }
    let head = 0
    if (a.lookAt && (!a.moving || t < a.lookUntil)) {
      const to = yawTo(a, a.lookAt)
      head = Math.max(-1, Math.min(1, Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw))))
    }
    a.look.current += (head - a.look.current) * (1 - Math.exp(-5 * dt))
  }
}

const ELBOW = 0.75
/** People who ended up standing in the same place shuffle apart. */
export function stepElbows(): void {
  const all = [...sim.agents.values()].filter((a) => !a.gone)
  for (const a of all) {
    // seated people, riders, and idle NPCs still at their spot stay put
    if (a.y > 0 || a.ride) continue
    if (a.def.route.kind === 'idle' && !a.person.roams && dist(a, a.def.route) <= 0.5) continue
    for (const b of all) {
      if (a === b || b.ride) continue
      const dx = a.x - b.x
      const dz = a.z - b.z
      // squared: this runs for every pair of people on every tick
      const d2 = dx * dx + dz * dz
      if (d2 >= ELBOW * ELBOW) continue
      const d = Math.sqrt(d2)
      // dead centre: split along x by id
      const ux = d > 1e-3 ? dx / d : a.id < b.id ? 1 : -1
      const uz = d > 1e-3 ? dz / d : 0
      const push = d < 0.45 ? 1.1 : 0.6
      const p = resolveMovement(a.x + ux * push * sim.dt, a.z + uz * push * sim.dt, 0.4, a.id)
      a.x = p.x
      a.z = p.z
    }
  }
}

export function beginTick(dt: number, renderT: number): void {
  sim.dt = dt
  sim.t += dt
  sim.phase = marketPhase(renderT)
  sim.heavySnow = weatherAt(renderT).isHeavySnow
  for (const a of sim.agents.values()) a.moving = false
}

const BUSKER_HEAR_RANGE = 14
const BUSKER_INNER_RANGE = 4
const perfScratch: BuskerPerformance = { active: false, kind: 'busker', weight: 0 }

/**
 * Read-only query of the strongest live street performance (carol singer, barrel organ, bandstand, or busker)
 * near `(x, z)`, or `null` when none is active within earshot. Reuses a scratch object across calls.
 */
export function buskerPerformanceAt(x: number, z: number): BuskerPerformance | null {
  let bestW = 0
  let bestKind: PerformanceKind = 'busker'

  const consider = (px: number, pz: number, kind: PerformanceKind) => {
    const dx = x - px
    const dz = z - pz
    const d2 = dx * dx + dz * dz
    if (d2 >= BUSKER_HEAR_RANGE * BUSKER_HEAR_RANGE) return
    const d = Math.sqrt(d2)
    const raw = (BUSKER_HEAR_RANGE - d) / (BUSKER_HEAR_RANGE - BUSKER_INNER_RANGE)
    const u = raw >= 1 ? 1 : raw <= 0 ? 0 : raw
    const w = u * u * (3 - 2 * u)
    if (w > bestW) {
      bestW = w
      bestKind = kind
    }
  }

  for (const a of sim.agents.values()) {
    if (a.gone || !a.person.plays) continue
    if (a.emote === 'sing' || a.emote === 'strum' || a.emote === 'bow') {
      consider(a.x, a.z, a.id === 'carol' || a.id === 'gv-cantor' || a.id === 'gv-tenor' ? 'carol' : 'busker')
    }
  }
  for (const st of sim.stages.values()) {
    consider(st.x, st.z, st.kind)
  }

  if (bestW <= 0) return null
  perfScratch.active = true
  perfScratch.kind = bestKind
  perfScratch.weight = bestW
  return perfScratch
}
