import { isFree } from '../core/nav'
import { LAYOUT } from '../core/layout'
import { ACTIVITIES, occupied } from '../interact/activities'
import type { CatPose } from '../characters/CatModel'
import { dist, feel, fill, goTo, newMover, notice, puff, rnd, sim, wait, walkStep, yawTo, type Agent, type Gen, type Mover } from './core'

/** The market cat: scraps in the izakaya alley, then the pub fire, then the kotatsu. */
const pubFire = ACTIVITIES.find((s) => s.id === 'pub-fire')
const HAUNTS: readonly { x: number; z: number }[] = [
  { x: 20.6, z: 22.8 },
  pubFire ? { x: pubFire.x, z: pubFire.z + 1 } : { x: -27, z: -1 },
  { x: LAYOUT.kotatsu.x + 1.9, z: LAYOUT.kotatsu.z - 1.2 },
]

export const cat: Mover & { pose: CatPose; still: boolean } = { ...newMover('cat', 20.6, 22.8, Math.PI / 4), pose: 'sit', still: true }

let brain: Gen | null = null
/** Who is stroking it. */
let friend: string | null = null

function* prowl(): Gen {
  for (;;) {
    const phase = sim.phase
    const home = HAUNTS[phase % HAUNTS.length] as { x: number; z: number }
    if (dist(cat, home) > 1.5) {
      cat.still = false
      cat.pose = 'run'
      yield* goTo(cat, home.x, home.z, 2.2)
    }
    cat.still = true
    const snack = [...sim.agents.values()].find((a) => a.emote === 'eat' && dist(a, cat) < 7)
    if (snack) {
      cat.still = false
      cat.pose = 'run'
      const t = sim.t + 4
      while (sim.t < t && dist(cat, snack) > 1.1 && !walkStep(cat, snack.x, snack.z, 1.8)) yield
      cat.yaw = yawTo(cat, snack)
      cat.pose = 'beg'
      yield* wait(4)
      continue
    }
    cat.pose = (['sit', 'groom', 'curl', 'sit', 'stretch'] as const)[Math.floor(Math.random() * 5)] ?? 'sit'
    if (phase > 0 && cat.pose === 'sit') cat.pose = 'curl'
    const end = sim.t + (cat.pose === 'stretch' ? 2 : rnd(5, 10))
    while (sim.t < end && phase === sim.phase) {
      const pal = friend ? sim.agents.get(friend) : null
      if (pal) {
        cat.pose = 'sit'
        cat.yaw = yawTo(cat, pal)
      }
      yield
    }
    // a little wander round the neighbourhood
    if (phase === sim.phase && !friend && Math.random() < 0.35) {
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
