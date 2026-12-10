import { ACTIVITIES, occupied } from '../interact/activities'
import { LAYOUT } from '../core/layout'
import { phaseClock } from '../core/phase'
import { eventSignals } from '../core/events'
import { clearStallsClosed, setStallClosed, stallKey } from '../props/shutterState'
import { npcPoses } from '../characters/npcPoses'
import { beginTick, buskerPerformanceAt, dist, join, rnd, run, sim, stepBodies, stepElbows, stepScripts, type Agent, type Stage } from './core'
import { stepCat } from './cat'
import { canRoam, isClosing, life, outdoors } from './life'
import { MEETINGS, STORIES } from './people'
import { areFriends, brazierWarm, canTalk, closingStroll, doActivity, groupPhoto, meeting, shrineBow, skateFall, skatePair, storyStep, watchShow } from './scenes'

export { buskerPerformanceAt }

/** Runs the market: ticks everyone, and starts the things that need two people at a set time (meetings, stories). */

const MAX_STEP = 0.05

// ---- meetings: once per phase ----
const metIn = new Set<string>()
// ---- stories: next step of each, reset when the evening starts over ----
const storyAt = new Map<string, number>()
let lastPhase = -1
let showSeen = 0
let nextGreet = 0
let nextSkate = 18
let nextGroup = 5
let nextPhoto = 14
let nextBrazier = 20
let nextShrine = 26
let nextCrowd = 4
let nextStage = 12
let stageFlip = 0
let closingStarted = false
let nextCloseAt = 0
let nextClosePair = 0
let stallsToClose: string[] = []
const closingPaired = new Set<string>()
const greeted = new Map<string, number>()

function onPhase(): void {
  metIn.clear()
  sim.phaseStart = sim.t
  if (sim.phase !== 2) {
    clearStallsClosed()
    closingStarted = false
    stallsToClose = []
    closingPaired.clear()
    for (const a of sim.agents.values()) {
      a.closed = false
      a.tidied = false
    }
  }
  if (sim.phase < lastPhase) {
    // finished stories start over; one that is still going carries on into the next evening
    for (const st of STORIES) if ((storyAt.get(st.id) ?? 0) >= st.steps.length) storyAt.delete(st.id)
  }
  lastPhase = sim.phase
}

const isAvailableRoamer = (a: Agent) =>
  a.free && canRoam(a) && !sim.reserved.has(a.id) && !a.closed && a.id !== 'skater' && a.id !== 'skater-elsie'

function pickNear(p: { x: number; z: number }, maxDist: number, maxCount: number, preferCold = false): Agent[] {
  const pool = [...sim.agents.values()]
    .filter((a) => isAvailableRoamer(a) && dist(a, p) < maxDist)
    .sort((a, b) => (preferCold ? a.needs.warmth - b.needs.warmth : 0) + (dist(a, p) - dist(b, p)) * 0.03)
  return pool.slice(0, maxCount)
}

function stepPlans(): void {
  sim.reserved.clear()
  for (const st of STORIES) {
    const i = storyAt.get(st.id) ?? 0
    const step = st.steps[i]
    // a step is never too late, only too early; a whole story must fit in one evening
    if (!step || sim.phase < step.phase) continue
    sim.reserved.add(step.actor)
    if (step.kind === 'give') sim.reserved.add(step.to)
    const a = sim.agents.get(step.actor)
    const to = step.kind === 'give' ? (sim.agents.get(step.to) ?? null) : null
    if (!a?.free || (step.kind === 'give' && !to?.free)) continue
    run(`story-${step.kind}`, to ? [a, to] : [a], () =>
      storyStep(st, step, a, to, () => {
        if ((storyAt.get(st.id) ?? 0) === i) storyAt.set(st.id, i + 1)
      }),
    )
  }
  for (const m of MEETINGS) {
    if (m.phase !== sim.phase || metIn.has(m.id)) continue
    if (sim.reserved.has(m.who[0]) || sim.reserved.has(m.who[1])) continue
    sim.reserved.add(m.who[0]).add(m.who[1])
    const a = sim.agents.get(m.who[0])
    const b = sim.agents.get(m.who[1])
    if (!a?.free || !b?.free) continue
    metIn.add(m.id)
    run('meeting', [a, b], (s) => meeting(s, a, b, m.x, m.z))
  }
  if (isClosing()) return

  if (sim.t >= nextSkate) {
    sim.reserved.add('skater').add('skater-elsie')
    const kasper = sim.agents.get('skater')
    const elsie = sim.agents.get('skater-elsie')
    if (kasper?.free && elsie?.free) {
      nextSkate = sim.t + rnd(32, 48)
      if (Math.random() < 0.5) run('skatePair', [kasper, elsie], () => skatePair(kasper, elsie))
      else run('skateFall', [kasper, elsie], () => skateFall(kasper, elsie))
    }
  }
  if (sim.t >= nextGroup) {
    nextGroup = sim.t + 1.0
    for (const s of sim.scripts) {
      if (s.name !== 'chat' || s.cast.length !== 2) continue
      const [a, b] = s.cast
      if (!a || !b || !a.status.startsWith('chatting')) continue
      for (const c of sim.agents.values()) {
        if (!c.free || sim.reserved.has(c.id) || c.closed || c === a || c === b) continue
        if (dist(c, a) < 12 && (areFriends(c, a) || areFriends(c, b)) && canTalk(c, a)) {
          join(s, c)
          sim.counts.group3 = (sim.counts.group3 ?? 0) + 1
          break
        }
      }
    }
  }
  if (sim.t >= nextPhoto && !occupied.has('group-photo')) {
    const free = [...sim.agents.values()].filter((a) => isAvailableRoamer(a) && dist(a, LAYOUT.bigTree) < 34)
    let cast: Agent[] | null = null
    for (const a of free) {
      const pals = free.filter((b) => b !== a && areFriends(a, b))
      if (pals.length >= 2) {
        cast = [a, pals[0]!, pals[1]!]
        break
      }
      if (pals.length === 1) {
        const b = pals[0]!
        const third = free.find((c) => c !== a && c !== b && areFriends(b, c))
        cast = third ? [a, b, third] : [a, b]
        break
      }
    }
    if (cast) {
      nextPhoto = sim.t + rnd(38, 52)
      run('groupPhoto', cast, (s) => groupPhoto(s, cast!))
    } else {
      nextPhoto = sim.t + 3
    }
  }
  if (sim.t >= nextBrazier && !occupied.has('mulled-wine')) {
    const cast = pickNear(LAYOUT.brazierCart, 28, 3, true)
    if (cast.length >= 2) {
      nextBrazier = sim.t + rnd(42, 56)
      run('brazierWarm', cast, (s) => brazierWarm(s, cast))
    } else {
      nextBrazier = sim.t + 3
    }
  }
  if (sim.t >= nextShrine && !occupied.has('shrine')) {
    const cast = pickNear(LAYOUT.shrine, 52, 3, false)
    if (cast.length >= 2) {
      nextShrine = sim.t + rnd(38, 52)
      run('shrineBow', cast, (s) => shrineBow(s, cast))
    } else {
      nextShrine = sim.t + 3
    }
  }
  if (sim.t >= nextStage && sim.stages.size === 0) {
    const targetId = stageFlip++ % 2 === 0 ? 'barrel-organ' : 'bandstand'
    const spot = ACTIVITIES.find((s) => s.id === targetId)
    if (spot && !occupied.has(spot.id)) {
      const player = pickNear(spot, 28, 1)[0]
      if (player) {
        nextStage = sim.t + rnd(38, 52)
        run('activity', [player], () => doActivity(player, spot))
      } else {
        nextStage = sim.t + 4
      }
    }
  }
  if (sim.t >= nextCrowd) {
    nextCrowd = sim.t + 6.0
    const targets: (Agent | Stage)[] = []
    for (const a of sim.agents.values()) {
      if (a.person.plays && (a.emote === 'sing' || a.emote === 'strum') && a.audience.size < 2) targets.push(a)
    }
    for (const st of sim.stages.values()) {
      if (st.audience.size < 3) targets.push(st)
    }
    targets.sort((p, q) => p.audience.size - q.audience.size)
    for (const target of targets) {
      const fan = [...sim.agents.values()]
        .filter((c) => isAvailableRoamer(c) && c !== target && (!('performer' in target) || target.performer !== c) && dist(c, target) < 16)
        .sort((p, q) => dist(p, target) - dist(q, target))[0]
      if (fan) {
        run('audience', [fan], () => watchShow(fan, target))
        break
      }
    }
  }
}

function stepClosing(): void {
  if (!isClosing()) return
  if (!closingStarted) {
    closingStarted = true
    nextClosePair = sim.t
    stallsToClose = [...LAYOUT.marketStalls, ...LAYOUT.yatai, LAYOUT.cocoaHut].map((s) => stallKey(s.x, s.z))
    nextCloseAt = sim.t
    for (const a of sim.agents.values()) {
      if (a.person.sells && outdoors(a)) a.closed = true
    }
  }
  while (stallsToClose.length > 0 && sim.t >= nextCloseAt) {
    setStallClosed(stallsToClose.shift()!, true)
    nextCloseAt = sim.t + 0.6
  }
  if (sim.t >= nextClosePair) {
    nextClosePair = sim.t + 0.6
    const ready = [...sim.agents.values()].filter(
      (a) =>
        a.free &&
        !sim.reserved.has(a.id) &&
        !closingPaired.has(a.id) &&
        (canRoam(a) || (a.closed && a.tidied)) &&
        outdoors(a) &&
        dist(a, LAYOUT.marketHall) > 9,
    )
    for (let i = 0; i < ready.length; i++) {
      const a = ready[i]!
      if (closingPaired.has(a.id)) continue
      const b = ready
        .filter((q, j) => j > i && !closingPaired.has(q.id) && areFriends(a, q) && dist(a, q) < 42)
        .sort((p, q) => dist(a, p) - dist(a, q))[0]
      if (!b) continue
      closingPaired.add(a.id).add(b.id)
      run('closingStroll', [a, b], (s) => closingStroll(s, a, b))
    }
  }
}

const strolling = (a: Agent) => a.free && a.moving
/** Friends who pass each other wave without stopping. */
function stepGreetings(): void {
  if (sim.t < nextGreet) return
  nextGreet = sim.t + 0.3
  const all = [...sim.agents.values()]
  for (const a of all) {
    if (!strolling(a)) continue
    for (const b of all) {
      if (a === b || !b.free || dist(a, b) > 3.5 || !areFriends(a, b)) continue
      const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`
      if (sim.t < (greeted.get(key) ?? 0)) continue
      greeted.set(key, sim.t + 45)
      sim.counts.greet = (sim.counts.greet ?? 0) + 1
      for (const [p, q] of [[a, b], [b, a]] as const) {
        p.flash = { emote: 'wave', until: sim.t + 1.5 }
        p.lookAt = q
        p.lookUntil = sim.t + 2
        p.bark.glyph = '♥'
        p.bark.until = sim.t + 1.6
      }
    }
  }
}

function step(dt: number, renderT: number): void {
  beginTick(dt, renderT)
  if (sim.phase !== lastPhase) onPhase()
  if (eventSignals.fireworks !== showSeen) {
    showSeen = eventSignals.fireworks
    sim.showUntil = sim.t + 18
  }
  stepPlans()
  stepClosing()
  stepScripts(life)
  stepGreetings()
  stepCat()
  stepElbows()
  stepBodies()
  if (sim.balls.length) sim.balls = sim.balls.filter((b) => sim.t < b.at + b.secs)
}

/** Once per rendered frame. A slow frame is split into small steps; a very slow one just runs the market slower. */
export function tickSim(delta: number, renderT: number): void {
  let left = Math.min(delta, 0.15)
  while (left > 1e-4) {
    const dt = Math.min(left, MAX_STEP)
    step(dt, renderT)
    left -= dt
  }
  for (const a of sim.agents.values()) {
    const pose = npcPoses.get(a.id)
    if (pose) {
      pose.x = a.x
      pose.z = a.z
      pose.yaw = a.yaw
      pose.moving = a.moving
    } else npcPoses.set(a.id, { x: a.x, z: a.z, yaw: a.yaw, moving: a.moving })
  }
}

/** Dev and tests: run `secs` of market time at once, without drawing. */
export function fastForward(secs: number, renderT: number): void {
  for (let t = 0; t < secs; t += MAX_STEP) {
    phaseClock.offset += MAX_STEP
    step(MAX_STEP, renderT)
  }
}

/** Dev and tests: a plain snapshot of everyone. */
export function simReport() {
  return {
    t: sim.t,
    phase: sim.phase,
    counts: { ...sim.counts },
    stories: Object.fromEntries(storyAt),
    people: [...sim.agents.values()].map((a) => ({
      id: a.id, x: a.x, z: a.z, script: a.script?.name ?? null, status: a.status, emote: a.emote, held: a.held, needs: { ...a.needs },
    })),
  }
}
