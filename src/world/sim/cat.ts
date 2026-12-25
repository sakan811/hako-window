import { isFree } from '../core/nav'
import { LAYOUT } from '../core/layout'
import { ACTIVITIES, occupied } from '../interact/activities'
import { spawn } from '../interact/bursts'
import type { CatPose } from '../characters/CatModel'
import { dist, feel, fill, goTo, newMover, notice, puff, rnd, sim, wait, walkStep, yawTo, type Agent, type Gen, type Mover } from './core'

type HauntKind = 'alley' | 'pond' | 'yatai' | 'nap'
type Haunt = { x: number; z: number; kind: HauntKind; face?: { x: number; z: number } }

/** The market cat: prowls between the izakaya alley, koi pond, yatai stalls, warm exterior vents, pub fire and kotatsu. */
const pubFire = ACTIVITIES.find((s) => s.id === 'pub-fire')
const yataiSpot = LAYOUT.yatai[2] ?? LAYOUT.yatai[0]
const HAUNTS: readonly Haunt[] = [
  // Izakaya alley scraps
  { x: LAYOUT.flagshipIzakaya.x + 0.3, z: LAYOUT.flagshipIzakaya.z + 5.0, kind: 'alley' },
  // Koi pond bank: sits on the north rim facing south (+z) intently watching the fish
  { x: LAYOUT.pond.x - 0.6, z: LAYOUT.pond.z - LAYOUT.pond.r - 1.25, kind: 'pond', face: LAYOUT.pond },
  // Nakamise yatai: waits hopefully in front of the yakitori stall
  { x: (yataiSpot?.x ?? 18.5) + 0.6, z: (yataiSpot?.z ?? -7.9) + 2.1, kind: 'yatai', face: yataiSpot },
  // Pub fire warmth
  pubFire ? { x: pubFire.x, z: pubFire.z + 1, kind: 'nap', face: pubFire } : { x: LAYOUT.pub.x, z: LAYOUT.pub.z + 3.2, kind: 'nap' },
  // Warming hut exterior warm stove wall
  { x: LAYOUT.warmingHut.x + 3.4, z: LAYOUT.warmingHut.z + 0.8, kind: 'nap', face: { x: LAYOUT.warmingHut.x + 4.4, z: LAYOUT.warmingHut.z + 1.8 } },
  // Konbini exterior warm vent (west wall)
  { x: LAYOUT.konbini.x - 4.9, z: LAYOUT.konbini.z + 1.2, kind: 'nap', face: { x: LAYOUT.konbini.x - 4.9, z: LAYOUT.konbini.z + 2.5 } },
  // Kotatsu terrace warmth
  { x: LAYOUT.kotatsu.x + 1.9, z: LAYOUT.kotatsu.z - 1.2, kind: 'nap', face: LAYOUT.kotatsu },
]

export const cat: Mover & { pose: CatPose; still: boolean } = {
  ...newMover('cat', HAUNTS[0]!.x, HAUNTS[0]!.z, Math.PI / 4),
  pose: 'sit',
  still: true,
}

let brain: Gen | null = null
/** Who is stroking it via petCat(). */
let friend: string | null = null
/** Cooldown before another passing NPC triggers a brief spontaneous petted reaction. */
let petCooldown = 0

function pickIdlePose(kind: HauntKind, phase: number): CatPose {
  const r = Math.random()
  if (kind === 'pond') return r < 0.72 ? 'watch' : r < 0.88 ? 'groom' : 'stretch'
  if (kind === 'yatai') return r < 0.65 ? 'beg' : r < 0.85 ? 'sit' : 'groom'
  if (kind === 'nap') return r < 0.72 ? 'curl' : r < 0.88 ? 'groom' : 'stretch'
  const pose = (['sit', 'groom', 'curl', 'sit', 'stretch'] as const)[Math.floor(r * 5)] ?? 'sit'
  return phase > 0 && pose === 'sit' ? 'curl' : pose
}

function findFriendlyPasser(): Agent | null {
  for (const a of sim.agents.values()) {
    if (a.gone || !a.moving || a.ride) continue
    if (dist(a, cat) > 2.0) continue
    if (a.def.outfit.build === 'kid' || a.person.role === 'visitor' || (a.def.hobbies?.includes('pet') ?? false)) return a
  }
  return null
}

function* prowl(): Gen {
  let hauntIdx = 0
  let nextHauntAt = sim.t + rnd(26, 38)
  for (;;) {
    const phase = sim.phase
    // not away from under someone's hand
    if (friend) {
      const pal = sim.agents.get(friend)
      cat.pose = 'petted'
      if (pal) cat.yaw = yawTo(cat, pal)
      yield
      continue
    }
    if (sim.t >= nextHauntAt) {
      hauntIdx = (hauntIdx + 1) % HAUNTS.length
      nextHauntAt = sim.t + rnd(28, 42)
    }
    const home = HAUNTS[hauntIdx] as Haunt
    if (dist(cat, home) > 1.5) {
      cat.still = false
      cat.pose = 'run'
      yield* goTo(cat, home.x, home.z, 2.2)
    }
    cat.still = true
    if (home.face) cat.yaw = yawTo(cat, home.face)

    // Chase anyone eating nearby to beg for scraps
    const snack = [...sim.agents.values()].find((a) => a.emote === 'eat' && dist(a, cat) < 7)
    if (snack) {
      cat.still = false
      cat.pose = 'run'
      const t = sim.t + 4
      while (sim.t < t && dist(cat, snack) > 1.1 && !walkStep(cat, snack.x, snack.z, 1.8)) yield
      cat.still = true
      cat.yaw = yawTo(cat, snack)
      cat.pose = 'beg'
      yield* wait(4)
      continue
    }

    const basePose = pickIdlePose(home.kind, phase)
    cat.pose = basePose
    const end = sim.t + (basePose === 'stretch' ? 2.2 : rnd(6, 11))
    let pettedUntil = 0
    while (sim.t < end && phase === sim.phase) {
      const pal = friend ? sim.agents.get(friend) : null
      if (pal) {
        cat.pose = 'petted'
        cat.yaw = yawTo(cat, pal)
      } else if (sim.t < pettedUntil) {
        cat.pose = 'petted'
      } else {
        if (cat.pose === 'petted') cat.pose = basePose
        if (sim.t >= petCooldown) {
          const passer = findFriendlyPasser()
          if (passer) {
            cat.yaw = yawTo(cat, passer)
            cat.pose = 'petted'
            pettedUntil = sim.t + 3.5
            petCooldown = sim.t + 12
            spawn({ kind: 'heart', x: cat.x, y: 0.8, z: cat.z, n: 2 })
          }
        }
      }
      yield
    }

    // Advance on phase shift so each phase feels fresh
    if (phase !== sim.phase) {
      hauntIdx = (hauntIdx + 1) % HAUNTS.length
      nextHauntAt = sim.t + rnd(28, 42)
      continue
    }

    // A little wander round the neighbourhood
    if (!friend && Math.random() < 0.35) {
      const to = { x: home.x + rnd(-1.4, 1.4), z: home.z + rnd(-1.4, 1.4) }
      if (!isFree(to.x, to.z)) continue
      cat.still = false
      cat.pose = 'walk'
      yield* goTo(cat, to.x, to.z, 0.7)
      cat.still = true
    }
  }
}

export function stepCat(): void {
  cat.moving = false
  brain ??= prowl()
  if (brain.next().done) brain = null
}

export function* petCat(a: Agent): Gen {
  occupied.set('cat', a.id)
  try {
    a.status = 'going to say hello to the cat'
    const ang = yawTo(cat, a)
    if (!(yield* goTo(a, cat.x + Math.sin(ang) * 0.75, cat.z + Math.cos(ang) * 0.75, 1, 1.2))) return
    if (!cat.still || dist(a, cat) > 1.6) return
    friend = a.id
    a.status = 'making a fuss of the cat'
    a.faceYaw = yawTo(a, cat)
    a.emote = 'crouch'
    yield* wait(0.8)
    a.emote = 'pet'
    feel(a, 'happy', 10)
    notice(a)
    puff(cat, 'heart', 2, 0.8)
    yield* wait(rnd(5, 8))
    puff(cat, 'heart', 1, 0.8)
    fill(a, 'fun', 0.6)
    fill(a, 'company', 0.4)
  } finally {
    if (friend === a.id) friend = null
    if (occupied.get('cat') === a.id) occupied.delete('cat')
  }
}
