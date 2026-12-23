import { ACTIVITIES, occupied, type ActivityKind } from '../interact/activities'
import { LAYOUT } from '../core/layout'
import { cat, petCat } from './cat'
import { isRinkRegular, isSkater, SKATER_LIESL } from './ids'
import { activeRoute, clearCarry, dist, fill, giveCarry, goTo, noveltyOf, puff, rememberPlace, rnd, run, say, sim, wait, type Agent, type Gen, type Script } from './core'
import { areFriends, buy, canTalk, chat, doActivity, FILLS, gaze, hallSpotFor, invite, onRink, pace, pickShelter, QUEUE_MAX, ride, RIDE_CENTER, rideQueues, SEATS, shelterSnow, snowballFight, strollTogether, tag, talkCount, tidyStall, watchShow, walledIn } from './scenes'
import type { Need } from './types'

/**
 * What a person does when nobody else has them busy: keep their route, stand at their spot, perform, push the cart,
 * and every so often pick whatever would do them the most good (`choose`) out of everything going on around them.
 */

/** Nobody crosses more of the market than this for one errand. */
const RANGE = 32
/** Below this the best idea is not worth leaving the route for. */
const WORTH = 0.14
const DEFAULT_HOBBIES: readonly ActivityKind[] = ['sip', 'warm', 'watch', 'admire', 'sit', 'wish']

const urge = (a: Agent, n: Need) => (1 - a.needs[n]) ** 2
const gain = (a: Agent, f: Partial<Record<Need, number>>) => Object.entries(f).reduce((s, [n, v]) => s + v * urge(a, n as Need), 0)

export const canRoam = (a: Agent) => a.person.role !== 'worker' && (a.def.route.kind === 'wander' || a.person.roams === true)
const isKid = (a: Agent) => a.person.role === 'kid'
const crossCooldown = new Map<string, number>()

/** `ok` is asked again at the moment of starting: someone else may have taken the person or the spot in the same tick. */
type Idea = { score: number; start: () => void; ok: () => boolean }

export const isClosing = () => sim.phase === 2 && sim.t - sim.phaseStart >= 50

/**
 * Whether closing time sends this person to the glass market hall: only from London, the hallway and Tokyo. From the
 * outer districts the walk takes longer than closing lasts, and it emptied them (the Christmas Grove most of all).
 */
export const shelters = (a: Agent) => a.person.homebody === undefined && a.z > LAYOUT.hallway.minZ - 2 && a.z < 45

/** The best thing to do right now, or null when nothing is worth it. */
function choose(a: Agent): Idea | null {
  if (isClosing()) return null
  let best: Idea | null = null
  const offer = (value: number, d: number, start: () => void, ok: () => boolean = () => true) => {
    const score = (value * rnd(0.5, 1.5)) / (1 + d / 22)
    if (score > WORTH && (!best || score > best.score)) best = { score, start, ok }
  }

  const aOut = outdoors(a)
  const reach = a.person.homebody ?? Infinity
  const hobbies = a.def.hobbies ?? DEFAULT_HOBBIES
  const cross = a.person.crossStrip
  const canCross = !!cross?.length && sim.t >= (crossCooldown.get(a.id) ?? 0)
  for (const spot of ACTIVITIES) {
    if (occupied.has(spot.id)) continue
    const isCross = canCross && cross!.includes(spot.id)
    const isStageSpot = spot.id === 'barrel-organ' || spot.id === 'bandstand'
    if (!hobbies.includes(spot.kind) && !isCross && !(isStageSpot && sim.stages.size === 0 && Math.random() < 0.35)) continue
    const d = dist(a, spot)
    if (d > Math.min(reach, isCross ? 85 : isStageSpot ? 26 : RANGE) || d < 1) continue
    if (isCross && Math.random() > 0.65) continue
    // encourage stepping inside warm buildings from the snow, and heading back outside once thawed
    const sOut = outdoors(spot)
    const phaseBias =
      sim.phase === 0
        ? spot.kind === 'play' || spot.kind === 'admire' ? 1.2 : 1
        : sim.phase === 1
          ? spot.kind === 'watch' || spot.kind === 'wish' || spot.kind === 'ring' ? 1.25 : 1
          : spot.kind === 'warm' || spot.kind === 'sip' || spot.kind === 'sit' ? 1.3 : 0.85
    const snowBias = sim.heavySnow && sOut && spot.kind === 'admire' ? 0.5 : sim.heavySnow && !sOut ? 1.35 : 1
    const novelty = noveltyOf(a, spot.id)
    const bias =
      (aOut && !sOut ? 1.55 : !aOut && sOut ? 1.3 : 1) *
      phaseBias *
      snowBias *
      novelty *
      (isCross ? 1.75 : isStageSpot ? 1.25 : spot.id === 'omikuji' ? 1.85 : spot.id.startsWith('lawn-') ? 2.8 : 1)
    const dEff = isCross ? Math.min(d, 11) : d
    offer(gain(a, FILLS[spot.kind]) * bias, dEff, () => {
      rememberPlace(a, spot.id)
      if (isCross) {
        crossCooldown.set(a.id, sim.t + 50)
        sim.counts.crossStrip = (sim.counts.crossStrip ?? 0) + 1
      }
      // better with a friend, if one is about (except solo stage performers who draw an audience instead)
      const pal = isStageSpot || d > 24 ? null : nearestFree(a, 16, (b) => areFriends(a, b) && canRoam(b) && !sim.reserved.has(b.id))
      if (pal) rememberPlace(pal, spot.id)
      claim(pal ? run('invite', [a, pal], (s) => invite(s, a, pal, spot)) : run('activity', [a], () => doActivity(a, spot)), spot.id, a)
    }, () => !occupied.has(spot.id))
  }

  // during heavy snow, free outdoor walkers duck under a nearby chalet, yatai or pavilion awning
  if (sim.heavySnow && aOut && !isSkater(a.id)) {
    const shelter = pickShelter(a)
    if (shelter) {
      offer(0.95 + 0.85 * urge(a, 'warmth'), dist(a, shelter), () => claim(run('shelterSnow', [a], () => shelterSnow(a, shelter)), `shelter:${shelter.id}`, a), () => !occupied.has(`shelter:${shelter.id}`))
    }
  }

  for (const st of sim.stages.values()) {
    if (st.performer === a || st.audience.size >= SEATS) continue
    const d = dist(a, st)
    if (d > Math.min(reach, RANGE)) continue
    const crowdBoost = st.audience.size < 2 ? 1.25 : 1
    offer(((0.65 + 0.1 * st.audience.size) * urge(a, 'fun') + 0.1 * urge(a, 'company')) * crowdBoost, d, () => run('audience', [a], () => watchShow(a, st)), () => sim.stages.has(st.id) && st.audience.size < SEATS)
  }

  for (const b of sim.agents.values()) {
    if (b === a || b.gone) continue
    const d = dist(a, b)
    const isCross = canCross && cross!.includes(b.id)
    if (d > Math.min(reach, isCross ? 85 : RANGE)) continue
    const { sells, plays } = b.person
    if (sells && !b.closed && !(sells.grownUps && isKid(a)) && b.queue.length < QUEUE_MAX && (b.def.route.kind !== 'idle' || dist(b, b.def.route) < 1.5)) {
      if (!isCross || Math.random() < 0.65) {
        const vPhase = sim.phase === 2 && sells.need === 'warmth' ? 1.25 : 1
        const vBias = (aOut && !outdoors(b) ? 1.45 : 1) * (isCross ? 1.7 : 1) * vPhase * noveltyOf(a, b.id)
        const dEff = isCross ? Math.min(d, 11) : d
        offer(0.76 * urge(a, sells.need) * vBias, dEff, () => {
          rememberPlace(a, b.id)
          if (isCross) {
            crossCooldown.set(a.id, sim.t + 50)
            sim.counts.crossStrip = (sim.counts.crossStrip ?? 0) + 1
          }
          run('buy', [a], (s) => buy(s, a, b))
        })
      }
    }
    if (plays && b.audience.size < SEATS && d <= RANGE) {
      // a crowd draws a crowd
      const crowdBoost = b.audience.size < 2 ? 1.2 : 1
      offer(((0.55 + 0.1 * b.audience.size) * urge(a, 'fun') + 0.1 * urge(a, 'company')) * crowdBoost, d, () => run('audience', [a], () => watchShow(a, b)))
    }
    if (b.free && !sim.reserved.has(b.id) && isKid(a) && isKid(b) && d < 26) {
      const preferTag = canRoam(b) && !sim.heavySnow && Math.random() < 0.65
      offer(2.4 * urge(a, 'fun'), d, () => (preferTag ? run('tag', [a, b], () => tag(a, b)) : run('snowballs', [a, b], () => snowballFight(a, b))), () => b.free)
    }
    if (b.free && !sim.reserved.has(b.id) && d < 20 && canTalk(a, b) && (canRoam(b) || !walledIn(b))) {
      const pals = areFriends(a, b)
      const n = talkCount(a, b)
      const carryBoost = a.carry ? 1.18 : 1
      if (pals || d < 10) offer(((pals ? 1.85 : 0.9) + Math.min(0.6, n * 0.15)) * carryBoost * urge(a, 'company'), d, () => run('chat', [a, b], (s) => chat(s, a, b)), () => b.free)
      if (pals && canRoam(b) && n >= 1 && d < 24) {
        offer((2.35 + Math.min(0.85, n * 0.25)) * urge(a, 'company'), d, () => run('strollTogether', [a, b], () => strollTogether(a, b)), () => b.free)
      }
    }
  }

  for (const kind of ['carousel', 'wheel', 'flyer'] as const) {
    const place = `ride:${kind}`
    // just rode it, or just gave up on its queue: do something else first
    if (rideQueues[kind].length >= 4 || a.recent.at(-1) === place) continue
    const d = dist(a, RIDE_CENTER[kind])
    if (d > Math.min(reach, RANGE)) continue
    offer(1.1 * urge(a, 'fun') * noveltyOf(a, place), d, () => {
      rememberPlace(a, place)
      run('ride', [a], () => ride(a, kind))
    }, () => rideQueues[kind].length < 4)
  }

  if (cat.still && !occupied.has('cat') && (isKid(a) || hobbies.includes('pet'))) {
    offer((gain(a, { fun: 1.2, company: 0.6 }) + 0.15) * noveltyOf(a, 'cat'), dist(a, cat), () => {
      rememberPlace(a, 'cat')
      claim(run('pet-cat', [a], () => petCat(a)), 'cat', a)
    }, () => !occupied.has('cat'))
  }
  return best
}

/**
 * Claim a spot as the errand starts, so the next chooser in the same tick sees it taken (the script's own claim only
 * lands on its first tick). Its `finally` frees it; `release` covers a script dropped before that.
 */
function claim(s: Script, key: string, a: Agent): void {
  occupied.set(key, a.id)
  s.release = () => {
    if (occupied.get(key) === a.id) occupied.delete(key)
  }
}

function nearestFree(a: Agent, range: number, ok: (b: Agent) => boolean): Agent | null {
  let best: Agent | null = null
  let bestD = range
  for (const b of sim.agents.values()) {
    if (b === a || !b.free || b.gone) continue
    const d = dist(a, b)
    if (d < bestD && ok(b)) {
      bestD = d
      best = b
    }
  }
  return best
}

/** Wait, staying available to others; ends early when the person has found something better to do. */
function* linger(a: Agent, secs: number): Generator<void, boolean> {
  a.free = true
  const end = sim.t + secs
  const phase = sim.phase
  while (sim.t < end) {
    if (phase !== sim.phase) return true
    if (isClosing() && shelters(a) && (a.closed || (canRoam(a) && outdoors(a))) && dist(a, LAYOUT.marketHall) > 6.5) return false
    if (react(a)) return false
    yield
  }
  return true
}

/** Fireworks and errands: sets `a.next` (and returns true) when the current life script should end. */
function react(a: Agent): boolean {
  if (isClosing()) return false
  if (sim.t < sim.showUntil - 3 && !a.def.companion && outdoors(a)) {
    a.next = () => run('gaze', [a], () => gaze(a))
    return true
  }
  if (!canRoam(a) || sim.t < a.nextOuting || sim.reserved.has(a.id)) return false
  a.nextOuting = sim.t + rnd(5, 10)
  const idea = choose(a)
  if (!idea) return false
  a.nextOuting = sim.t + rnd(7, 15)
  a.next = () => {
    if (idea.ok()) idea.start()
  }
  return true
}

/** A keeper standing inside the glass hall at their own booth: boxed in behind its counter and already under cover (a vendor strolling through the hall is not). */
function hallKeeper(a: Agent): boolean {
  const { marketHall } = LAYOUT
  return !!a.person.sells && a.def.route.kind === 'idle' && dist(a, a.def.route) < 2.5 && Math.abs(a.x - marketHall.x) < marketHall.width / 2 + 0.2 && Math.abs(a.z - marketHall.z) < marketHall.depth / 2 + 0.2
}

/** Not under the roof of a walk-in building. */
export function outdoors(p: { x: number; z: number }): boolean {
  const { pub, konbini, christmasHouse, warmingHut, flagshipIzakaya, teaPavilion } = LAYOUT
  if (Math.abs(p.x - pub.x) < 3.4 && Math.abs(p.z - pub.z) < 4.4) return false
  if (Math.abs(p.x - konbini.x) < 4.4 && Math.abs(p.z - konbini.z) < 3.4) return false
  if (Math.abs(p.x - christmasHouse.x) < christmasHouse.width / 2 + 0.2 && Math.abs(p.z - christmasHouse.z) < christmasHouse.depth / 2 + 0.2) return false
  if (Math.abs(p.x - warmingHut.x) < 2.6 && Math.abs(p.z - warmingHut.z) < 2.2) return false
  if (Math.abs(p.x - flagshipIzakaya.x) < 4.0 && Math.abs(p.z - flagshipIzakaya.z) < 2.4) return false
  if (LAYOUT.izakayas.some((s) => Math.abs(p.x - s.x) < 2.2 && Math.abs(p.z - s.z) < 2.0)) return false
  if (Math.abs(p.x - LAYOUT.cocoaHut.x) < 2.2 && Math.abs(p.z - LAYOUT.cocoaHut.z) < 2.1) return false
  if (Math.abs(p.x - teaPavilion.x) < 2.6 && Math.abs(p.z - teaPavilion.z) < 2.6) return false
  return true
}

export function* life(a: Agent): Gen {
  if (a.person.plays) return yield* perform(a)
  if (a.cart) return yield* deliver(a)
  for (;;) {
    if (a.closed && !a.tidied) {
      yield* tidyStall(a)
      continue
    }
    // staff shut inside their booth (def.serveDist) stay put once the stall is tidied: the counter ring has no way out
    if (isClosing() && shelters(a) && !sim.reserved.has(a.id) && !a.def.serveDist && !hallKeeper(a) && (a.closed || (canRoam(a) && outdoors(a)))) {
      const spot = hallSpotFor(a)
      if (dist(a, LAYOUT.marketHall) > 9 && !a.closed) {
        a.free = true
        a.status = 'looking for a friend before closing'
        const pauseEnd = sim.t + rnd(1.0, 2.2)
        while (sim.t < pauseEnd && isClosing()) yield
      }
      if (dist(a, spot) > 1.0) {
        a.free = dist(a, LAYOUT.marketHall) > 9
        a.emote = null
        a.status = 'heading to the hall for closing time'
        yield* goTo(a, spot.x, spot.z, pace(a))
      }
      a.free = false
      a.faceYaw = Math.atan2(-a.x, LAYOUT.marketHall.z - a.z)
      a.status = 'sheltering in the market hall'
      a.free = true
      while (isClosing()) {
        if (react(a)) return
        yield
      }
      continue
    }
    const route = activeRoute(a.def)
    a.emote = null
    if (route.kind === 'wander') {
      const pt = route.points[a.pointIdx % route.points.length]
      if (!pt) return
      if (sim.t > 2 && !a.carry && !a.person.prop && !isKid(a) && !isSkater(a.id) && Math.random() < (sim.phase >= 1 ? 0.35 : 0.16)) {
        giveCarry(a, 'lantern', rnd(22, 38))
      }
      a.status = 'strolling'
      a.free = true
      // walking, but ready to be called over or to change their mind
      const walk = goTo(a, pt.x, pt.z, pace(a))
      const phase = sim.phase
      for (;;) {
        // the rink's two regulars glide on the rink, the Rathauspark skater (who never leaves the ice) glides on her trail
        const skating = a.id === SKATER_LIESL || (isRinkRegular(a.id) && onRink(a))
        if (skating && a.carry) clearCarry(a)
        a.emote = skating ? 'glide' : null
        if (walk.next().done) break
        if (phase !== sim.phase) return
        if (isClosing() && shelters(a) && !sim.reserved.has(a.id) && canRoam(a) && outdoors(a)) return
        if (react(a)) return
        yield
      }
      a.emote = null
      a.pointIdx = (a.pointIdx + 1) % route.points.length
      if (!(yield* linger(a, rnd(1, 3)))) return
    } else {
      const mobile = canRoam(a) || a.def.schedule || !!a.person.sells
      if (mobile && dist(a, route) > 0.3) {
        a.status = 'heading back'
        a.free = canRoam(a)
        yield* goTo(a, route.x, route.z, pace(a))
      } else if (!mobile) yield* backToSpot(a, route)
      a.faceYaw = route.rotY
      a.status = a.person.sells ? 'minding the stall' : 'taking it all in'
      if (a.person.sells && Math.random() < 0.5) {
        a.emote = 'cook'
        if (!(yield* linger(a, rnd(3, 6)))) return
        a.emote = null
        if (!(yield* linger(a, rnd(2, 5)))) return
      } else if (a.def.companion && Math.random() < 0.6) {
        if (!(yield* murmur(a, a.def.companion))) return
      } else if (!(yield* linger(a, rnd(2, 6)))) return
      if (a.closed) return
    }
  }
}

/** A couple standing together: a word, a nod, now and then an arm round the shoulders. */
function* murmur(a: Agent, c: { x: number; z: number }): Generator<void, boolean> {
  a.faceYaw = Math.atan2(c.x - a.x, c.z - a.z)
  a.status = 'lost in conversation'
  for (let i = 0; i < 4; i++) {
    a.emote = i % 2 ? 'listen' : 'talk'
    a.companionEmote = i % 2 ? 'talk' : 'listen'
    if (!(yield* linger(a, rnd(2, 3.5)))) return false
  }
  a.emote = a.companionEmote = Math.random() < 0.4 ? 'hug' : 'laugh'
  if (a.emote === 'hug') puff({ x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 }, 'heart', 2)
  const ok = yield* linger(a, 2.5)
  a.emote = a.companionEmote = null
  return ok
}

/** Someone with a fixed place who was drawn away goes back to it. */
function* backToSpot(a: Agent, spot: { x: number; z: number }): Gen {
  if (dist(a, spot) <= 0.3) return
  a.free = false
  a.emote = null
  a.status = 'heading back'
  yield* goTo(a, spot.x, spot.z, pace(a))
}

/** Buskers and carollers: a number, a bow, a rest. */
function* perform(a: Agent): Gen {
  const spot = a.def.route
  for (;;) {
    if (spot.kind === 'idle') {
      yield* backToSpot(a, spot)
      a.faceYaw = spot.rotY
    }
    a.free = false
    a.status = 'performing'
    a.emote = a.person.plays ?? 'sing'
    const end = sim.t + rnd(16, 24)
    while (sim.t < end) {
      if (react(a)) return
      puff(a, 'note', 1 + Math.min(2, a.audience.size), 1.9)
      yield* wait(2.5)
    }
    a.phraseSeq++
    if (a.audience.size) {
      a.emote = 'bow'
      a.flash = null
      yield* wait(2.2)
      for (const id of a.audience.values()) {
        const fan = sim.agents.get(id)
        if (fan?.emote) fan.flash = { emote: 'cheer', until: sim.t + 2 }
      }
      yield* wait(1.4)
    }
    a.emote = null
    a.status = 'catching their breath'
    if (!(yield* linger(a, rnd(5, 8)))) return
  }
}

/** The porter's round: full crates out to the stalls, then (late market) the empties back to the hall. */
function* deliver(a: Agent): Gen {
  const cart = a.cart
  if (!cart) return
  const hall = { x: 0, z: 31.5 }
  a.free = false
  for (;;) {
    const collecting = sim.phase === 2
    const want = collecting ? cart.load < 4 : cart.load > 0
    a.emote = 'push'
    if (!want) {
      a.status = collecting ? 'bringing the empties home' : 'fetching more crates'
      yield* goTo(a, hall.x, hall.z, 1)
      a.emote = 'crouch'
      yield* wait(3)
      cart.load = collecting ? 0 : 4
      yield
      continue
    }
    const stops = [...sim.agents.values()].filter((v) => !v.gone && v.person.sells && outdoors(v) && v.id !== lastStop)
    // mostly the next stall along, sometimes one across the market
    stops.sort((p, q) => dist(a, p) - dist(a, q))
    const v = stops[Math.floor(Math.random() ** 2 * stops.length)]
    if (!v) {
      yield* wait(2)
      continue
    }
    lastStop = v.id
    a.status = `${collecting ? 'collecting empties from' : 'bringing crates to'} ${v.def.name}`
    const front = v.def.route.kind === 'idle' ? v.def.route.rotY : 0
    yield* goTo(a, v.x + Math.sin(front) * 2.6, v.z + Math.cos(front) * 2.6, 1, 1.5)
    if (dist(a, v) > 4.5) {
      // could not get there: never loop without giving the tick back
      yield* wait(1)
      continue
    }
    a.faceYaw = Math.atan2(v.x - a.x, v.z - a.z)
    yield* wait(0.6)
    v.lookAt = a
    v.lookUntil = sim.t + 4
    v.flash = { emote: collecting ? 'give' : 'take', until: sim.t + 2.2 }
    a.emote = collecting ? 'take' : 'give'
    a.held = 'crate'
    yield* wait(say(a, collecting ? `Any empties, ${v.def.name}?` : `Fresh in for you, ${v.def.name}.`))
    a.held = null
    a.convo = null
    cart.load += collecting ? 1 : -1
    fill(a, 'company', 0.3)
    v.flash = { emote: 'wave', until: sim.t + 1.4 }
    a.emote = 'wave'
    yield* wait(1.4)
  }
}
let lastStop = ''
