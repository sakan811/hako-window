import { LAYOUT } from '../core/layout'
import { localToWorld } from '../props/parts'
import { chime, softTone } from '../../audio/ambience'
import { spawn, type Burst } from './bursts'
import { npcPoses } from '../characters/npcPoses'

/**
 * Things in the world that can be done: the player does them with E (see Interactables), NPCs do them as hobbies
 * (see characters/Npcs). One table keeps both in step.
 */
export type ActivityKind =
  | 'sit'
  | 'ring'
  | 'pet'
  | 'sip'
  | 'wish'
  | 'watch'
  | 'warm'
  | 'wave'
  | 'admire'
  | 'play'
  | 'post'

export type Activity = {
  id: string
  kind: ActivityKind
  /** Where a person stands to do it (an NPC's goal is snapped to open ground if this is inside a collider). */
  x: number
  z: number
  /** The thing being used; NPCs face it. */
  tx: number
  tz: number
  /** Interact range for the player. */
  r: number
  prompt: string
  /** How long an NPC stays, seconds. */
  secs: number
  /** Benches only: the seat pose (the stand spot is the exit). */
  seat?: { x: number; y: number; z: number; rotY: number }
  /** Sound + puff. `audible` is false for far-away NPCs. */
  perform: (audible: boolean) => void
}

const chord = (notes: number[]) => (audible: boolean) => audible && chime(notes)
const tone = (hz: number[]) => (audible: boolean) => {
  if (audible) hz.forEach((h) => softTone(h, 0.9))
}

function make(a: Omit<Activity, 'perform'> & { sound?: (audible: boolean) => void; fx?: Burst }): Activity {
  const { sound, fx, ...rest } = a
  return {
    ...rest,
    perform: (audible) => {
      sound?.(audible)
      if (fx) spawn(fx)
    },
  }
}

function build(): Activity[] {
  const out: Activity[] = []
  const add = (a: Parameters<typeof make>[0]) => out.push(make(a))

  // hall bells: one spot between them
  const bx = LAYOUT.bells.reduce((s, b) => s + b.x, 0) / LAYOUT.bells.length
  const bz = LAYOUT.bells.reduce((s, b) => s + b.z, 0) / LAYOUT.bells.length
  const bellChords = [
    [523.25, 659.25, 783.99],
    [587.33, 740.0, 880.0],
    [440.0, 554.37, 659.25],
  ]
  let bellN = 0
  const bell0 = LAYOUT.bells[0] ?? { x: bx - 1, z: bz }
  add({ id: 'bells', kind: 'ring', x: bx, z: bz, tx: bell0.x, tz: bell0.z, r: 3.2, prompt: 'ring the bells', secs: 4, sound: (au) => au && chime(bellChords[bellN++ % bellChords.length] ?? []), fx: { kind: 'sparkle', x: bx, y: 1.6, z: bz } })

  LAYOUT.hallwayBenches.forEach((b, i) => {
    const [sx, sz] = localToWorld(b.x, b.z, b.rotY, 0, 0.08)
    const [ex, ez] = localToWorld(b.x, b.z, b.rotY, 0, 1.0)
    add({ id: `bench-${i}`, kind: 'sit', x: ex, z: ez, tx: b.x, tz: b.z, r: 1.8, prompt: 'sit down', secs: 14, sound: tone([261.63]), seat: { x: sx, y: 0.44, z: sz, rotY: b.rotY } })
  })

  const pen = LAYOUT.reindeerPen
  ;[[-0.5, 0.2], [0.9, 0.4]].forEach(([ox = 0, oz = 0], i) => {
    const x = pen.x + ox
    const z = pen.z + oz
    // stand on open pen ground on the gate (+z) side, facing the reindeer
    add({ id: `reindeer-${i}`, kind: 'pet', x, z: z + 1.1, tx: x, tz: z, r: 2.6, prompt: 'pet the reindeer', secs: 6, sound: (au) => au && softTone(330 + i * 70, 0.6), fx: { kind: 'heart', x, y: 1.5, z } })
  })

  const hut = LAYOUT.cocoaHut
  const [cx, cz] = localToWorld(hut.x, hut.z, hut.rotY, 0, 1.9)
  const [cpx, cpz] = localToWorld(hut.x, hut.z, hut.rotY, -0.35, 1.0)
  add({ id: 'cocoa', kind: 'sip', x: cx, z: cz, tx: hut.x, tz: hut.z, r: 1.8, prompt: 'get a hot cocoa', secs: 7, sound: tone([196, 247]), fx: { kind: 'steam', x: cpx, y: 1.3, z: cpz } })

  const shrine = LAYOUT.shrine
  const [shx, shz] = localToWorld(shrine.x, shrine.z, shrine.rotY, 0, 2.3)
  add({ id: 'shrine', kind: 'wish', x: shx, z: shz, tx: shrine.x, tz: shrine.z, r: 2.0, prompt: 'make a wish at the shrine', secs: 6, sound: chord([659.25, 880.0, 1046.5]), fx: { kind: 'sparkle', x: shx, y: 1.4, z: shz } })

  const ema = LAYOUT.emaWall
  const [emx, emz] = localToWorld(ema.x, ema.z, ema.rotY, 0, 1.0)
  add({ id: 'ema', kind: 'wish', x: emx, z: emz, tx: ema.x, tz: ema.z, r: 1.8, prompt: 'hang a wish plaque', secs: 6, sound: tone([440, 554.37]), fx: { kind: 'sparkle', x: emx, y: 1.5, z: emz } })

  const pond = LAYOUT.pond
  add({ id: 'pond', kind: 'watch', x: pond.x + pond.r + 0.4, z: pond.z, tx: pond.x, tz: pond.z, r: pond.r + 1.1, prompt: 'watch the koi under the ice', secs: 9, sound: chord([587.33, 783.99]), fx: { kind: 'ripple', x: pond.x, y: 0.12, z: pond.z } })

  const cart = LAYOUT.imagawayakiCart
  const [imx, imz] = localToWorld(cart.x, cart.z, cart.rotY, 0, 1.4)
  const [grx, grz] = localToWorld(cart.x, cart.z, cart.rotY, -0.3, 0.6)
  add({ id: 'imagawayaki', kind: 'sip', x: imx, z: imz, tx: cart.x, tz: cart.z, r: 1.8, prompt: 'get a warm imagawayaki', secs: 6, sound: tone([220, 293.66]), fx: { kind: 'steam', x: grx, y: 1.35, z: grz } })

  const house = LAYOUT.christmasHouse
  const [fx, fz] = localToWorld(house.x, house.z, 0, 2.5, -2.3)
  const [fireX, fireZ] = localToWorld(house.x, house.z, 0, 2.5, -3.35)
  add({ id: 'fireplace', kind: 'warm', x: fx, z: fz, tx: fireX, tz: fireZ, r: 1.9, prompt: 'warm your hands by the fire', secs: 9, sound: tone([196, 261.63]), fx: { kind: 'ember', x: fireX, y: 0.9, z: fireZ } })

  const pub = LAYOUT.pub
  const [pbx, pbz] = localToWorld(pub.x, pub.z, pub.rotY, -1.35, 0.45)
  const [barX, barZ] = localToWorld(pub.x, pub.z, pub.rotY, -1.3, -0.4)
  add({ id: 'pub-pint', kind: 'sip', x: pbx, z: pbz, tx: barX, tz: barZ, r: 1.8, prompt: 'raise a glass at the bar', secs: 8, sound: chord([392.0, 493.88, 587.33]), fx: { kind: 'heart', x: pbx, y: 1.6, z: pbz } })
  const [pfx, pfz] = localToWorld(pub.x, pub.z, pub.rotY, 2.4, -0.6)
  const [pfireX, pfireZ] = localToWorld(pub.x, pub.z, pub.rotY, 3.25, -0.6)
  add({ id: 'pub-fire', kind: 'warm', x: pfx, z: pfz, tx: pfireX, tz: pfireZ, r: 1.8, prompt: 'warm your hands by the pub fire', secs: 9, sound: tone([174.61, 220]), fx: { kind: 'ember', x: pfireX, y: 0.9, z: pfireZ } })

  const kb = LAYOUT.konbini
  const [kcx, kcz] = localToWorld(kb.x, kb.z, kb.rotY, -1.25, 1.8)
  const [kpx, kpz] = localToWorld(kb.x, kb.z, kb.rotY, -2.15, 1.5)
  add({ id: 'konbini-oden', kind: 'sip', x: kcx, z: kcz, tx: kpx, tz: kpz, r: 1.8, prompt: 'buy a hot oden', secs: 6, sound: chord([783.99, 987.77]), fx: { kind: 'steam', x: kpx, y: 1.5, z: kpz } })

  const tree = LAYOUT.bigTree
  add({ id: 'big-tree', kind: 'admire', x: tree.x, z: tree.z + 2.7, tx: tree.x, tz: tree.z, r: 2.8, prompt: 'admire the grand tree', secs: 7, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: tree.x, y: 1.8, z: tree.z } })

  const phone = LAYOUT.phoneBoxes[0]
  if (phone) {
    // beside the pair on the +x side: in front of box 0 is box 1
    const [px, pz] = localToWorld(phone.x, phone.z, phone.rotY, 1.1, 0.7)
    add({ id: 'phone', kind: 'post', x: px, z: pz, tx: phone.x, tz: phone.z, r: 1.7, prompt: 'pick up the red phone', secs: 5, sound: chord([698.46, 880.0]) })
  }

  const sm = LAYOUT.snowman
  add({ id: 'snowman', kind: 'wave', x: sm.x, z: sm.z + 1.8, tx: sm.x, tz: sm.z, r: 1.8, prompt: 'wave to the snowman', secs: 4, fx: { kind: 'heart', x: sm.x, y: 1.5, z: sm.z } })
  const sf = LAYOUT.snowmanFamily
  add({ id: 'snowman-family', kind: 'wave', x: sf.x, z: sf.z + 1.7, tx: sf.x, tz: sf.z, r: 2.0, prompt: 'wave to the snow family', secs: 4, fx: { kind: 'heart', x: sf.x, y: 1.5, z: sf.z } })

  // ---- added so the market has more to do ----
  const bs = LAYOUT.bandstand
  add({ id: 'bandstand', kind: 'play', x: bs.x + bs.r + 1.2, z: bs.z, tx: bs.x, tz: bs.z, r: 2.4, prompt: 'strum a tune at the bandstand', secs: 8, sound: chord([392.0, 523.25, 659.25]), fx: { kind: 'note', x: bs.x, y: 1.8, z: bs.z } })

  const sl = LAYOUT.sleigh
  add({ id: 'sleigh', kind: 'admire', x: sl.x + 0.4, z: sl.z - 3.6, tx: sl.x, tz: sl.z, r: 3.0, prompt: 'peek at the sleigh', secs: 6, sound: tone([261.63, 329.63]), fx: { kind: 'sparkle', x: sl.x, y: 1.4, z: sl.z } })

  const st = LAYOUT.statue
  add({ id: 'statue', kind: 'admire', x: st.x, z: st.z + 2.4, tx: st.x, tz: st.z, r: 2.4, prompt: 'read the statue plaque', secs: 6, sound: tone([293.66]) })

  const fw = LAYOUT.ferrisWheel
  add({ id: 'ferris', kind: 'watch', x: fw.x, z: fw.z + 4.5, tx: fw.x, tz: fw.z, r: 3.5, prompt: 'watch the wheel turn', secs: 8, sound: chord([523.25, 783.99]) })

  LAYOUT.vendingMachines.forEach((v, i) => {
    const [vx, vz] = localToWorld(v.x, v.z, v.rotY, 0, 1.2)
    add({ id: `vending-${i}`, kind: 'sip', x: vx, z: vz, tx: v.x, tz: v.z, r: 1.7, prompt: 'buy a hot canned coffee', secs: 5, sound: chord([880.0, 1174.66]), fx: { kind: 'steam', x: vx, y: 1.1, z: vz } })
  })

  const tg = LAYOUT.toriiGates[0]
  if (tg) add({ id: 'torii', kind: 'wish', x: tg.x - 1.8, z: tg.z, tx: tg.x, tz: tg.z, r: 2.0, prompt: 'bow at the torii', secs: 4, sound: tone([220, 330]) })

  const pb = LAYOUT.pillarBoxes[0]
  if (pb) add({ id: 'pillar-box', kind: 'post', x: pb.x, z: pb.z + 1.4, tx: pb.x, tz: pb.z, r: 1.7, prompt: 'post a letter', secs: 4, sound: tone([392]), fx: { kind: 'heart', x: pb.x, y: 1.5, z: pb.z } })

  const ca = LAYOUT.carousel
  add({ id: 'carousel', kind: 'watch', x: ca.x, z: ca.z + 4.8, tx: ca.x, tz: ca.z, r: 3.5, prompt: 'watch the carousel go round', secs: 8, sound: chord([659.25, 783.99, 987.77]) })

  const wh = LAYOUT.warmingHut
  add({ id: 'warming-hut', kind: 'warm', x: wh.x, z: wh.z + 2.6, tx: wh.x, tz: wh.z, r: 2.2, prompt: 'warm up by the hut brazier', secs: 9, sound: tone([196, 246.94]), fx: { kind: 'ember', x: wh.x, y: 1.2, z: wh.z + 1.2 } })

  LAYOUT.standingTables.forEach((t, i) => {
    add({ id: `table-${i}`, kind: 'sip', x: t.x - 1.0, z: t.z, tx: t.x, tz: t.z, r: 1.6, prompt: 'sip a drink at the table', secs: 8, sound: tone([220, 277.18]), fx: { kind: 'steam', x: t.x, y: 1.2, z: t.z } })
  })

  const ay = LAYOUT.ashiyu
  add({ id: 'ashiyu', kind: 'warm', x: ay.x, z: ay.z + 1.6, tx: ay.x, tz: ay.z, r: 2.0, prompt: 'soak your feet in the ashiyu', secs: 10, sound: tone([196, 246.94]), fx: { kind: 'steam', x: ay.x, y: 0.7, z: ay.z } })

  const rk = LAYOUT.iceRink
  add({ id: 'rink', kind: 'watch', x: rk.x + 4, z: rk.z + rk.depth / 2 + 1.2, tx: rk.x + 4, tz: rk.z, r: 3.0, prompt: 'watch the skaters', secs: 8, sound: chord([440, 659.25]) })

  // ---- winter-market extras ----
  const org = LAYOUT.barrelOrgan
  const [ogx, ogz] = localToWorld(org.x, org.z, org.rotY, 0, 1.4)
  add({ id: 'barrel-organ', kind: 'play', x: ogx, z: ogz, tx: org.x, tz: org.z, r: 1.8, prompt: 'crank the barrel organ', secs: 8, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'note', x: org.x, y: 1.9, z: org.z } })

  const lot = LAYOUT.treeLot
  const [tlx, tlz] = localToWorld(lot.x, lot.z, lot.rotY, 0, 2.1)
  const [tfx, tfz] = localToWorld(lot.x, lot.z, lot.rotY, 0, 0.5)
  add({ id: 'tree-lot', kind: 'admire', x: tlx, z: tlz, tx: lot.x, tz: lot.z, r: 2.0, prompt: 'pick out a little fir', secs: 7, sound: tone([261.63, 392.0]), fx: { kind: 'snow', x: tfx, y: 1.4, z: tfz } })

  const omi = LAYOUT.omikuji
  const [omx, omz] = localToWorld(omi.x, omi.z, omi.rotY, 0, 1.5)
  add({ id: 'omikuji', kind: 'wish', x: omx, z: omz, tx: omi.x, tz: omi.z, r: 1.8, prompt: 'draw an omikuji fortune', secs: 6, sound: chord([587.33, 880.0, 1174.66]), fx: { kind: 'sparkle', x: omi.x, y: 1.5, z: omi.z + 0.4 } })

  const kt = LAYOUT.kotatsu
  ;[
    // just outside the floor cushions (they reach 1.46 m out), not on them
    [kt.x - 1.6, kt.z],
    [kt.x, kt.z - 1.6],
  ].forEach(([sx = 0, sz = 0], i) => {
    add({ id: `kotatsu-${i}`, kind: 'warm', x: sx, z: sz, tx: kt.x, tz: kt.z, r: 1.7, prompt: 'slip under the kotatsu', secs: 10, sound: tone([196, 261.63]), fx: { kind: 'steam', x: kt.x, y: 0.7, z: kt.z } })
  })

  const mc = LAYOUT.mochitsuki
  const [mcx, mcz] = localToWorld(mc.x, mc.z, mc.rotY, 0, -1.4)
  add({ id: 'mochitsuki', kind: 'play', x: mcx, z: mcz, tx: mc.x, tz: mc.z, r: 1.8, prompt: 'pound the mochi', secs: 7, sound: tone([146.83, 196]), fx: { kind: 'steam', x: mc.x, y: 0.9, z: mc.z } })

  return out
}

export const ACTIVITIES: readonly Activity[] = build()

/** Who is using which activity right now (NPC id), so two NPCs never share a bench or a brazier. */
export const occupied = new Map<string, string>()

/** True when the player may use this activity: it is free, or the player already holds it. */
export const isFreeForPlayer = (id: string) => {
  const o = occupied.get(id)
  return !o || o === 'player'
}

/**
 * When both an NPC and an interactable are in range, the nearer one gets the prompt and the E key.
 * Takes the pieces of world state it needs so it works as a zustand selector and inside the E handler.
 */
export function interactableWins(s: {
  player: { x: number; z: number }
  nearbyNpc: { id: string } | null
  nearbyInteract: { id: string } | null
  interactables: Record<string, { x: number; z: number }>
}): boolean {
  if (!s.nearbyInteract) return false
  if (!s.nearbyNpc) return true
  const it = s.interactables[s.nearbyInteract.id]
  const pose = npcPoses.get(s.nearbyNpc.id)
  if (!it || !pose) return !pose
  return Math.hypot(it.x - s.player.x, it.z - s.player.z) < Math.hypot(pose.x - s.player.x, pose.z - s.player.z)
}

/** Pick a free activity of one of `kinds` within `range` of (x, z), weighted toward the nearer ones. */
export function pickActivity(kinds: readonly ActivityKind[], x: number, z: number, range: number, avoid: { x: number; z: number }): Activity | null {
  const pool: { a: Activity; w: number }[] = []
  for (const a of ACTIVITIES) {
    if (!kinds.includes(a.kind) || occupied.has(a.id)) continue
    const d = Math.hypot(a.x - x, a.z - z)
    if (d > range || d < 1.5) continue
    // do not walk onto a spot the player is standing at
    if (Math.hypot(a.x - avoid.x, a.z - avoid.z) < 1.6) continue
    pool.push({ a, w: 1 / (4 + d) })
  }
  const total = pool.reduce((s, e) => s + e.w, 0)
  if (total <= 0) return null
  let r = Math.random() * total
  for (const e of pool) {
    r -= e.w
    if (r <= 0) return e.a
  }
  return pool[pool.length - 1]?.a ?? null
}
