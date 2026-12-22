import { canSee, isFree } from '../core/nav'
import { dist, newMover, rnd, sim, walkStep, type Agent, type Mover } from './core'

export type DogPose = 'walk' | 'sit' | 'sniff'

/**
 * The visitor's dog: a small dog on a lead that trots beside one visitor for as long as they are inside the case,
 * and is gone (not drawn) when none is. Same shape as the cat: sim state here, drawing in characters/DogModel.
 * `lead` is the owner's hand, for drawing the leash; `waiting`: off the lead while they are on a ride.
 */
export const dog: Mover & { pose: DogPose; active: boolean; owner: string | null; waiting: boolean; lead: { x: number; z: number } } = {
  ...newMover('dog', 0, 0, 0),
  pose: 'sit',
  active: false,
  owner: null,
  waiting: false,
  lead: { x: 0, z: 0 },
}

let nextPick = 0
let idleFor = 0
let sniffUntil = 0
/** Gap between dog and owner when walking: the dog trots on the owner's right, a little ahead. */
const SIDE = 1.15

const fits = (a: Agent) => !a.gone && !a.ride && a.def.visitor !== undefined && a.def.outfit.build !== 'kid' && a.script?.name !== 'leave' && a.script?.name !== 'arrive'

export function stepDog(): void {
  dog.moving = false
  let o = dog.owner ? sim.agents.get(dog.owner) : undefined
  if (o && (o.gone || o.script?.name === 'leave')) {
    // the owner is off home: the dog goes with them
    dog.owner = null
    dog.active = false
    o = undefined
  }
  if (!o) {
    if (sim.t < nextPick) return
    nextPick = sim.t + 2
    let pick: Agent | null = null
    let n = 0
    for (const a of sim.agents.values()) if (fits(a) && Math.random() * ++n < 1) pick = a
    if (!pick) return
    dog.owner = pick.id
    dog.active = true
    dog.x = pick.x
    dog.z = pick.z
    dog.yaw = pick.yaw
    dog.follower.version = -1
    o = pick
  }
  // the owner is on a ride: it waits where it is, off the lead (their seat swings round overhead)
  dog.waiting = o.ride !== null
  if (dog.waiting) {
    dog.pose = 'sit'
    return
  }
  dog.lead.x = o.x
  dog.lead.z = o.z
  // the spot on the owner's right, a little ahead, or the owner's own spot when that is blocked
  const ax = o.x + Math.cos(o.yaw) * SIDE + Math.sin(o.yaw) * 0.5
  const az = o.z - Math.sin(o.yaw) * SIDE + Math.cos(o.yaw) * 0.5
  let tx = ax
  let tz = az
  // the dog must be able to walk straight there from its owner, or it aims for the nook behind a stall
  const fine = (x: number, z: number) => isFree(x, z) && canSee(o.x, o.z, x, z)
  if (!fine(ax, az)) {
    // blocked (a bench, a stall, a standing person): try a ring round the owner, never the owner's own spot (a standing person's collider makes it unreachable)
    let found = false
    for (let k = 0; k < 8 && !found; k++) {
      const ang = o.yaw + (k * Math.PI) / 4
      const cx = o.x + Math.cos(ang) * 0.95
      const cz = o.z - Math.sin(ang) * 0.95
      if (fine(cx, cz)) {
        tx = cx
        tz = cz
        found = true
      }
    }
    if (!found) {
      tx = dog.x
      tz = dog.z
    }
  }
  const d = dist(dog, { x: tx, z: tz })
  if (d > (dog.pose === 'walk' ? 0.25 : 0.7)) {
    dog.pose = 'walk'
    idleFor = 0
    walkStep(dog, tx, tz, o.moving ? Math.min(3, 1.1 + d * 0.9) : 1.4)
  } else {
    idleFor += sim.dt
    if (dog.pose === 'walk') dog.pose = 'sit'
    if (dog.pose === 'sit' && idleFor > 5 && sim.t > sniffUntil) {
      dog.pose = 'sniff'
      sniffUntil = sim.t + rnd(2.5, 4)
    } else if (dog.pose === 'sniff' && sim.t > sniffUntil) {
      dog.pose = 'sit'
      idleFor = 0
    }
  }
}
