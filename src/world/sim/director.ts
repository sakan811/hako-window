import { LAYOUT } from '../core/layout'
import { phaseClock } from '../core/phase'
import { eventSignals } from '../core/events'
import { clearStallsClosed, setStallClosed, stallKey } from '../props/shutterState'
import { npcPoses } from '../characters/npcPoses'
import { beginTick, dist, join, rnd, run, sim, stepBodies, stepElbows, stepScripts, type Agent } from './core'
import { stepCat } from './cat'
import { isClosing, life, outdoors } from './life'
import { MEETINGS, STORIES } from './people'
import { areFriends, canTalk, meeting, skateFall, skatePair, storyStep } from './scenes'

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
let closingStarted = false
let nextCloseAt = 0
let stallsToClose: string[] = []
const greeted = new Map<string, number>()

function onPhase(): void {
  metIn.clear()
  sim.phaseStart = sim.t
  if (sim.phase !== 2) {
    clearStallsClosed()
    closingStarted = false
    stallsToClose = []
    for (const a of sim.agents.values()) a.closed = false
  }
  if (sim.phase < lastPhase) {
    // finished stories start over; one that is still going carries on into the next evening
    for (const st of STORIES) if ((storyAt.get(st.id) ?? 0) >= st.steps.length) storyAt.delete(st.id)
  }
  lastPhase = sim.phase
}

function stepPlans(): void {
  sim.reserved.clear()
  for (const m of MEETINGS) {
    if (m.phase !== sim.phase || metIn.has(m.id)) continue
    sim.reserved.add(m.who[0]).add(m.who[1])
    const a = sim.agents.get(m.who[0])
    const b = sim.agents.get(m.who[1])
    if (!a?.free || !b?.free) continue
    metIn.add(m.id)
    run('meeting', [a, b], (s) => meeting(s, a, b, m.x, m.z))
  }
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
  if (!isClosing() && sim.t >= nextSkate) {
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
        if (dist(c, a) < 8 && (areFriends(c, a) || areFriends(c, b)) && canTalk(c, a)) {
          join(s, c)
          sim.counts.group3 = (sim.counts.group3 ?? 0) + 1
          break
        }
      }
    }
  }
}

function stepClosing(): void {
  if (!isClosing()) return
  if (!closingStarted) {
    closingStarted = true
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
  stepClosing()
  stepPlans()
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
