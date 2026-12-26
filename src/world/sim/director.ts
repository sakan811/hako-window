import { ACTIVITIES, occupied } from '../interact/activities'
import { LAYOUT } from '../core/layout'
import { useWorld } from '../core/store'
import { phaseClock } from '../core/phase'
import { eventSignals } from '../core/events'
import { clearStallsClosed, setStallClosed, stallKey } from '../props/shutterState'
import { npcPoses } from '../characters/npcPoses'
import { beginTick, buskerPerformanceAt, clearCarry, dist, end, drop, goTo, join, rnd, run, sim, stepBodies, stepElbows, stepScripts, wait, walkStraight, type Agent, type Gen, type Stage } from './core'
import { stepCat } from './cat'
import { isRinkRegular, isSkater, SKATER_ELSIE, SKATER_KASPER, SKATER_LIESL } from './ids'
import { dog, stepDog } from './dog'
import { canRoam, isClosing, life, outdoors, shelters } from './life'
import { MEETINGS, STORIES } from './people'
import { lampCue, lampGoal } from './lamplight'
import { cue, overhead, type Scene } from './cues'
import { carolChoir, choirIds, dogWalk, gazeUp, lamplighter, procession, rideQueues, santaWalk } from './scenes'
import { areFriends, brazierWarm, canTalk, closingStroll, doActivity, gather, groupPhoto, meeting, ringSpots, shrineBow, skateFall, skatePair, snowballFight, storyStep, walledIn, watchShow } from './scenes'

export { buskerPerformanceAt }

/** Runs the market: ticks everyone, and starts the things that need two people at a set time (meetings, stories). */

const MAX_STEP = 0.05

// ---- meetings: once per phase ----
const metIn = new Set<string>()
// ---- stories: next step of each, reset when the evening starts over ----
const storyAt = new Map<string, number>()
let lastPhase = -1
let skipsSeen = 0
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
  // also when a skip goes back to the start of the late market: the stalls open again
  if (sim.phase !== 2 || lastPhase === 2) {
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
  a.free && !a.gone && canRoam(a) && a.person.homebody === undefined && !sim.reserved.has(a.id) && !a.closed && !isRinkRegular(a.id)

function pickNear(p: { x: number; z: number }, maxDist: number, maxCount: number, preferCold = false): Agent[] {
  const pool = [...sim.agents.values()]
    .filter((a) => isAvailableRoamer(a) && dist(a, p) < maxDist)
    .sort((a, b) => (preferCold ? a.needs.warmth - b.needs.warmth : 0) + (dist(a, p) - dist(b, p)) * 0.03)
  return pool.slice(0, maxCount)
}

let lampsReady = false
let nextLampCheck = 0
/** Riverside lamps: lit all at once on load, put out by day, and lit one by one by a lamplighter as dusk comes. */
function stepLamplighter(): void {
  if (!lampsReady) {
    lampsReady = true
    lampGoal.fill(lampCue.day >= 0.5 ? 1 : 0)
  }
  for (const s of sim.scripts) if (s.name === 'lamplighter') return
  const day = lampCue.day
  if (day < 0.2) return void lampGoal.fill(0)
  if (day >= 0.85) return void lampGoal.fill(1)
  if (day < 0.3 || sim.t < nextLampCheck) return
  let dark = false
  for (let i = 0; i < lampGoal.length; i++) if (!lampGoal[i]) dark = true
  if (!dark) return
  nextLampCheck = sim.t + 1
  const west = { x: LAYOUT.riversideLamps[0]?.x ?? -39, z: -10.5 }
  let best: Agent | null = null
  for (const a of sim.agents.values()) {
    if (!isAvailableRoamer(a) || a.def.outfit.build === 'kid' || !outdoors(a)) continue
    if (!best || dist(a, west) < dist(best, west)) best = a
  }
  if (best) {
    const who = best
    run('lamplighter', [who], () => lamplighter(who))
  }
}

let nextDogWalk = 25
/** Now and then the dog's owner takes the long way along the chalet aisle. */
function stepDogWalk(): void {
  if (sim.t < nextDogWalk || !dog.owner || isClosing()) return
  const a = sim.agents.get(dog.owner)
  if (!a || a.gone || !a.free || a.script?.name !== 'life') return
  nextDogWalk = sim.t + rnd(90, 150)
  run('dogWalk', [a], () => dogWalk(a))
}

let nextSantaWalk = 40
/** Now and then Santa leaves the sleigh and rings his way along the chalet aisle. */
function stepSantaWalk(): void {
  if (sim.t < nextSantaWalk || isClosing()) return
  const a = sim.agents.get('santa')
  if (!a || a.gone || !a.free || a.script?.name !== 'life') return
  nextSantaWalk = sim.t + rnd(70, 110)
  run('santaWalk', [a], () => santaWalk(a))
}

let cueSeen = 0
let cueUntil = 0
const RING_MAX = 9
/** Seconds the longest of these scenes takes. */
const SCENE_MAX = 110
/** What people may be called away from for a cue: everyday things, not stories, meetings, work rounds or the way in and out. */
const CALLABLE = new Set(['life', 'activity', 'chat', 'buy', 'audience', 'gaze', 'invite', 'strollTogether', 'tag', 'pet-cat', 'shelterSnow', 'groupPhoto', 'brazierWarm', 'shrineBow'])
const callable = (a: Agent) =>
  !a.gone && !a.ride && !a.closed && !sim.reserved.has(a.id) && cue.here(a.x, a.z) && (!a.script || CALLABLE.has(a.script.name))

/** Out of whatever they are doing (with everyone else in it), and into the scene. */
function callUp(cast: Agent[]): void {
  for (const a of cast) {
    if (a.script) end(a.script)
    // a visitor due to go home stays for it: leaving would end it for everyone
    const v = visits.get(a.id)
    if (v) v.leaveAt = Math.max(v.leaveAt, sim.t + SCENE_MAX)
  }
}

/** The lead of a gathering or procession that is this very scene, already under way where the visitor is. */
function sceneGoingOn(scene: Scene): Agent | undefined {
  if (scene.kind !== 'gather' && scene.kind !== 'procession') return undefined
  for (const s of sim.scripts) {
    const lead = s.cast[0]
    if (s.name === scene.kind && lead && (lead.status === scene.status || (scene.kind === 'procession' && lead.status === scene.gathering)) && cue.here(lead.x, lead.z)) return lead
  }
  return undefined
}

/** A scene the visitor picked, or the market came up with (core/sights.ts): cast it as soon as there are people for it. */
function stepCue(): void {
  if (cue.seq !== cueSeen) {
    cueSeen = cue.seq
    cueUntil = sim.t + 10
  }
  if (cue.lead || sim.t >= cueUntil) return
  const { scene } = cue
  const inRoom = scene.kind === 'gather' && !scene.ring
  const all = [...sim.agents.values()].filter((a) => callable(a) && (inRoom || outdoors(a)))
  // picked again while it is still going on: that is the one to watch
  const going = sceneGoingOn(scene)
  if (going) cue.lead = going.id
  else if (scene.kind === 'santa') {
    const a = sim.agents.get('santa')
    // already on his round: that is the one to watch
    if (a?.script?.name === 'santaWalk') cue.lead = a.id
    else if (a && all.includes(a)) {
      callUp([a])
      run('santaWalk', [a], () => santaWalk(a))
      nextSantaWalk = sim.t + rnd(110, 150)
      cue.lead = a.id
    }
  } else if (scene.kind === 'snowballs') {
    const kids = all.filter((a) => a.person.role === 'kid' && a.person.roams)
    // the closest pair, and then another two if there are any
    for (let n = 0; n < 2; n++) {
      let best: [Agent, Agent] | null = null
      for (const a of kids) for (const b of kids) if (a.id < b.id && (!best || dist(a, b) < dist(...best))) best = [a, b]
      if (!best) {
        // they are at it already: those are the ones to watch
        if (!cue.lead) for (const s of sim.scripts) if (s.name === 'snowballs' && s.cast[1] && cue.here(s.cast[1].x, s.cast[1].z)) cue.lead = s.cast[1].id
        return
      }
      const [a, b] = best
      kids.splice(kids.indexOf(a), 1)
      kids.splice(kids.indexOf(b), 1)
      callUp([a, b])
      run('snowballs', [a, b], function* () {
        // again when they lost sight of each other half way
        const until = sim.t + 35
        for (let i = 0; i < 4 && sim.t < until; i++) {
          yield* snowballFight(a, b)
          yield* wait(0.5)
        }
      })
      cue.lead ||= b.id
    }
  } else if (scene.kind === 'gather') {
    const { ring } = scene
    const lead = scene.lead ? all.find((a) => a.id === scene.lead) : undefined
    if (scene.lead && !lead) return
    const others = all.filter((a) => a !== lead && (!ring || (canRoam(a) && !isSkater(a.id) && !walledIn(a) && !a.person.sells && !a.person.plays && dist(a, ring) < Math.min(ring.reach ?? 30, a.person.homebody ?? Infinity))))
    if (ring) others.sort((p, q) => dist(p, ring) - dist(q, ring))
    const spots = ring ? ringSpots(ring, RING_MAX) : []
    const cast = [...(lead ? [lead] : []), ...others.slice(0, ring ? spots.length : RING_MAX)]
    // after a few seconds one is enough: a room may have a single person in it who is not busy
    if (cast.length < (sim.t < cueUntil - 6 ? 2 : 1)) return
    callUp(cast)
    run('gather', cast, () => gather(cast, scene, spots))
    cue.lead = cast[0]!.id
  } else if (scene.kind === 'procession') {
    const cast = all
      .filter((a) => canRoam(a) && a.person.homebody === undefined && !isRinkRegular(a.id) && !a.person.prop && !walledIn(a))
      .sort((p, q) => (scene.kids ? Number(q.person.role === 'kid') - Number(p.person.role === 'kid') : 0) || dist(p, scene.from) - dist(q, scene.from))
      .slice(0, scene.max)
    // after a few seconds a short line will do
    if (cast.length < (sim.t < cueUntil - 6 ? Math.min(4, scene.max) : 3)) return
    callUp(cast)
    run('procession', cast, () => procession(cast, scene))
    cue.lead = cast[0]!.id
  }
}

let overheadSeen = 0
let overheadUntil = 0
let nextLook = 0
const looked = new Set<string>()
/** At most this many stop for one thing overhead: the rest of the market goes on. */
const LOOKERS = 12
/** Something passes overhead (`lookUp` in cues.ts): the people near it notice, one after another. */
function stepLookUp(): void {
  if (overhead.seq !== overheadSeen) {
    overheadSeen = overhead.seq
    overheadUntil = sim.t + overhead.secs
    nextLook = sim.t + 1.5
    looked.clear()
  }
  if (sim.t < nextLook || sim.t > overheadUntil - 4 || looked.size >= LOOKERS || isClosing()) return
  nextLook = sim.t + rnd(0.6, 1.6)
  let who: Agent | null = null
  let n = 0
  for (const a of sim.agents.values()) {
    if (a.gone || !a.free || a.ride || a.def.companion || a.script?.name !== 'life' || looked.has(a.id) || sim.reserved.has(a.id) || isRinkRegular(a.id) || a.id === SKATER_LIESL) continue
    if (overhead.here(a.x, a.z) && outdoors(a) && Math.random() * ++n < 1) who = a
  }
  if (!who) return
  const a = who
  const first = looked.size === 0
  looked.add(a.id)
  run('gaze', [a], () => gazeUp(a, overheadUntil, first))
}

let nextChoir = 10
/** Evening phase 1: once the choir has taken its places north of the bandstand, it sings and the crowd gathers. */
function stepChoir(): void {
  if (sim.t < nextChoir || sim.phase !== 1 || isClosing() || sim.stages.size > 0 || occupied.has('bandstand')) return
  const cast: Agent[] = []
  for (const id of choirIds) {
    const a = sim.agents.get(id)
    const r = a?.def.schedule?.find((e) => e.phase === 1)?.route
    if (!a || a.gone || !r || r.kind !== 'idle' || a.script?.name !== 'life' || dist(a, r) > 1.2) continue
    cast.push(a)
  }
  if (cast.length < 3) return
  nextChoir = sim.t + 70
  run('carolChoir', cast, () => carolChoir(cast))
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
    sim.reserved.add(SKATER_KASPER).add(SKATER_ELSIE)
    const kasper = sim.agents.get(SKATER_KASPER)
    const elsie = sim.agents.get(SKATER_ELSIE)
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
        if (!c.free || c.gone || sim.reserved.has(c.id) || c.closed || c.def.serveDist || c === a || c === b) continue
        if (dist(c, a) < 12 && (areFriends(c, a) || areFriends(c, b)) && canTalk(c, a) && canRoam(c)) {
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
      const performer = pickNear(spot, 28, 1)[0]
      if (performer) {
        nextStage = sim.t + rnd(38, 52)
        run('activity', [performer], () => doActivity(performer, spot))
      } else {
        nextStage = sim.t + 4
      }
    }
  }
  if (sim.t >= nextCrowd) {
    nextCrowd = sim.t + 6.0
    const targets: (Agent | Stage)[] = []
    for (const a of sim.agents.values()) {
      if (!a.gone && a.person.plays && (a.emote === 'sing' || a.emote === 'strum') && a.audience.size < 2) targets.push(a)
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
    stallsToClose = [...LAYOUT.marketStalls, ...LAYOUT.yatai, LAYOUT.cocoaHut, ...LAYOUT.grove.stalls].map((s) => stallKey(s.x, s.z))
    nextCloseAt = sim.t
    for (const a of sim.agents.values()) {
      if (a.person.sells && outdoors(a) && !a.gone) a.closed = true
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
        !a.gone &&
        shelters(a) &&
        !sim.reserved.has(a.id) &&
        !closingPaired.has(a.id) &&
        !a.def.serveDist &&
        (canRoam(a) || (a.closed && a.tidied)) &&
        outdoors(a) &&
        dist(a, LAYOUT.marketHall) > 9,
    )
    for (let i = 0; i < ready.length; i++) {
      const a = ready[i]!
      if (closingPaired.has(a.id)) continue
      // one waits while the other walks over, so not from the far end of the market
      const b = ready
        .filter((q, j) => j > i && !closingPaired.has(q.id) && areFriends(a, q) && dist(a, q) < 28)
        .sort((p, q) => dist(a, p) - dist(a, q))[0]
      if (!b) continue
      closingPaired.add(a.id).add(b.id)
      run('closingStroll', [a, b], (s) => closingStroll(s, a, b))
    }
  }
}

const strolling = (a: Agent) => a.free && !a.gone && a.moving
/** Friends who pass each other wave without stopping. */
function stepGreetings(): void {
  if (sim.t < nextGreet) return
  nextGreet = sim.t + 0.3
  const all = [...sim.agents.values()]
  for (const a of all) {
    if (!strolling(a)) continue
    for (const b of all) {
      if (a === b || !b.free || b.gone || dist(a, b) > 3.5 || !areFriends(a, b)) continue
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


// ---- visitors: come in through a gate, live the evening, walk out again ----
type Gate = { id: string; x: number; z: number; rotY: number; out: { x: number; z: number } }
type Visit = { returnAt: number; leaveAt: number; leaving: boolean }
const visits = new Map<string, Visit>()
let nextArrival = 4
/** Slack before a visitor is pulled out of whatever scene they are in to go home. */
const LEAVE_GRACE = 60

const gatesOf = (): readonly Gate[] => (LAYOUT as unknown as { gates?: readonly Gate[] }).gates ?? []

/** Mark someone as a visitor (data: `def.visitor`); they start outside, and come in at a staggered time. */
export function makeVisitor(a: Agent): void {
  if (visits.has(a.id)) return
  visits.set(a.id, { returnAt: sim.t + (Math.random() < 0.5 ? rnd(1, 90) : rnd(90, 420)), leaveAt: Infinity, leaving: false })
  hideVisitor(a)
}

function hideVisitor(a: Agent): void {
  a.gone = true
  a.free = false
  a.moving = false
  a.emote = null
  a.status = ''
  const s = a.script
  if (s) {
    // out of whatever they were doing; the script's own clean-up runs when it is closed
    a.script = null
    s.cast = s.cast.filter((c) => c !== a)
    if (s.cast.length === 0) drop(s)
  }
  scrub(a)
}

function scrub(a: Agent): void {
  sim.reserved.delete(a.id)
  for (const q of sim.agents.values()) {
    if (q.queue.includes(a.id)) q.queue = q.queue.filter((id) => id !== a.id)
    for (const [slot, id] of q.audience) if (id === a.id) q.audience.delete(slot)
  }
  for (const st of sim.stages.values()) for (const [slot, id] of st.audience) if (id === a.id) st.audience.delete(slot)
  // in place: everyone in ride() holds on to the array, and a copy would keep them queueing forever
  for (const q of Object.values(rideQueues)) {
    const i = q.indexOf(a.id)
    if (i >= 0) q.splice(i, 1)
  }
  for (const [spot, id] of occupied) if (id === a.id) occupied.delete(spot)
}

function nearestGate(a: Agent): Gate | null {
  let best: Gate | null = null
  for (const g of gatesOf()) if (!best || dist(a, g) < dist(a, best)) best = g
  return best
}

function* arriveScript(a: Agent, g: Gate): Gen {
  a.status = 'arriving'
  a.free = false
  yield* walkStraight(a, g.x, g.z, 1.1)
  // a few metres inward along the way in, then on with the evening
  const dx = g.x - g.out.x
  const dz = g.z - g.out.z
  const len = Math.hypot(dx, dz) || 1
  yield* goTo(a, g.x + (dx / len) * 3, g.z + (dz / len) * 3, 1.1, 1.5, 12)
}

function* leaveScript(a: Agent, g: Gate | null): Gen {
  try {
    a.free = false
    a.emote = null
    a.status = 'heading home'
    clearCarry(a)
    if (g) {
      // near the gate is good enough: someone standing by it pushes a walker off its exact centre for as long as they stay
      const walk = goTo(a, g.x, g.z, 1.1, 1.2, 40)
      let best = Infinity
      let since = sim.t
      while (dist(a, g) >= 1.2 && !walk.next().done) {
        if (dist(a, g) < best - 0.05) {
          best = dist(a, g)
          since = sim.t
        }
        if (best < 4 && sim.t - since > 2) break
        yield
      }
      if (dist(a, g) < 4) yield* walkStraight(a, g.out.x, g.out.z, 1.1)
    }
  } finally {
    scrub(a)
    if (useWorld.getState().watching === a.id) useWorld.getState().setWatching(null)
    if (useWorld.getState().hovered === a.id) useWorld.getState().setHovered(null)
    const v = visits.get(a.id)
    if (v) {
      v.leaving = false
      v.leaveAt = Infinity
      v.returnAt = sim.t + rnd(120, 360)
    }
    sim.counts.visitorLeft = (sim.counts.visitorLeft ?? 0) + 1
    // stepScripts clears the script and `gone` keeps life from restarting
    a.gone = true
    a.free = false
    a.moving = false
    a.emote = null
    a.status = ''
  }
}

function stepVisitors(): void {
  for (const a of sim.agents.values()) if (a.def.visitor && !visits.has(a.id)) makeVisitor(a)
  const gates = gatesOf()
  for (const [id, v] of visits) {
    const a = sim.agents.get(id)
    if (!a) continue
    if (a.gone) {
      if (gates.length === 0 || sim.t < v.returnAt || sim.t < nextArrival) continue
      nextArrival = sim.t + rnd(3, 7)
      const g = gates[Math.floor(Math.random() * gates.length)]!
      const [lo, hi] = a.def.visitor?.stay ?? [240, 480]
      v.leaveAt = sim.t + rnd(lo, hi)
      v.leaving = false
      a.gone = false
      a.x = g.out.x
      a.z = g.out.z
      a.y = 0
      a.yaw = Math.atan2(g.x - g.out.x, g.z - g.out.z)
      a.faceYaw = a.yaw
      a.follower.version = -1
      a.stall = 0
      for (const n of Object.keys(a.needs) as (keyof typeof a.needs)[]) a.needs[n] = rnd(0.45, 0.9)
      run('arrive', [a], () => arriveScript(a, g))
      sim.counts.visitorCame = (sim.counts.visitorCame ?? 0) + 1
    } else if (!v.leaving && sim.t >= v.leaveAt) {
      const calm = a.script?.name === 'life' || a.script?.name === 'arrive'
      if (!calm && sim.t < v.leaveAt + LEAVE_GRACE) continue
      if (a.script?.name === 'arrive') continue
      v.leaving = true
      const g = nearestGate(a)
      if (a.script) end(a.script)
      run('leave', [a], () => leaveScript(a, g))
    }
  }
}

function step(dt: number, renderT: number): void {
  beginTick(dt, renderT)
  if (sim.phase !== lastPhase || phaseClock.skips !== skipsSeen) {
    skipsSeen = phaseClock.skips
    onPhase()
  }
  if (eventSignals.fireworks !== showSeen) {
    showSeen = eventSignals.fireworks
    sim.showUntil = sim.t + (eventSignals.fireworksGrand ? 60 : 18)
  }
  stepVisitors()
  stepPlans()
  stepLamplighter()
  stepClosing()
  stepScripts(life)
  stepGreetings()
  stepCat()
  stepDog()
  stepDogWalk()
  stepSantaWalk()
  stepChoir()
  stepCue()
  stepLookUp()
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
    if (a.gone) continue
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
      id: a.id, gone: a.gone, x: a.x, z: a.z, script: a.script?.name ?? null, status: a.status, emote: a.emote, held: a.held, needs: { ...a.needs },
    })),
  }
}
