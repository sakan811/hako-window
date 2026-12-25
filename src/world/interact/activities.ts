import { groveSpot, LAYOUT } from '../core/layout'
import { localToWorld } from '../props/parts'
import { chime, softTone } from '../../audio/ambience'
import { strikeBonsho } from '../props/bonshoState'
import { spawn, type Burst } from './bursts'

/**
 * Things in the world that people do: NPCs with `hobbies` (characters/Npcs) walk to a free one, do it for a while
 * (sound + burst), then carry on with their route.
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
  /** What doing it looks like, in a few words (e.g. "ring the bells"). */
  label: string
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

/** `then` is a second burst a moment after `fx` (e.g. embers, then a heart once the marshmallow is toasted). */
function make(a: Omit<Activity, 'perform'> & { sound?: (audible: boolean) => void; fx?: Burst; then?: Burst }): Activity {
  const { sound, fx, then, ...rest } = a
  return {
    ...rest,
    perform: (audible) => {
      sound?.(audible)
      if (fx) spawn(fx)
      if (then) setTimeout(() => spawn(then), 1200)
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
  add({ id: 'bells', kind: 'ring', x: bx, z: bz, tx: bell0.x, tz: bell0.z, label: 'ring the bells', secs: 4, sound: (au) => au && chime(bellChords[bellN++ % bellChords.length] ?? []), fx: { kind: 'sparkle', x: bx, y: 1.6, z: bz } })

  LAYOUT.hallwayBenches.forEach((b, i) => {
    const [sx, sz] = localToWorld(b.x, b.z, b.rotY, 0, 0.08)
    const [ex, ez] = localToWorld(b.x, b.z, b.rotY, 0, 1.0)
    add({ id: `bench-${i}`, kind: 'sit', x: ex, z: ez, tx: b.x, tz: b.z, label: 'sit down', secs: 14, sound: tone([261.63]), seat: { x: sx, y: 0.44, z: sz, rotY: b.rotY } })
  })

  const pen = LAYOUT.reindeerPen
  ;[[-0.5, 0.2], [0.9, 0.4]].forEach(([ox = 0, oz = 0], i) => {
    const x = pen.x + ox
    const z = pen.z + oz
    // stand on open pen ground on the gate (+z) side, facing the reindeer
    add({ id: `reindeer-${i}`, kind: 'pet', x, z: z + 1.1, tx: x, tz: z, label: 'pet the reindeer', secs: 6, sound: (au) => au && softTone(330 + i * 70, 0.6), fx: { kind: 'heart', x, y: 1.5, z } })
  })

  const hut = LAYOUT.cocoaHut
  const [cx, cz] = localToWorld(hut.x, hut.z, hut.rotY, -0.5, -0.45)
  const [cpx, cpz] = localToWorld(hut.x, hut.z, hut.rotY, -0.5, -1.3)
  add({ id: 'cocoa', kind: 'sip', x: cx, z: cz, tx: cpx, tz: cpz, label: 'get a hot cocoa inside the hut', secs: 7, sound: tone([196, 247]), fx: { kind: 'steam', x: cpx, y: 1.3, z: cpz } })
  const [hbx, hbz] = localToWorld(hut.x, hut.z, hut.rotY, -1.45, 0.45)
  const [hex, hez] = localToWorld(hut.x, hut.z, hut.rotY, -0.45, 0.45)
  add({ id: 'cocoa-bench', kind: 'sit', x: hex, z: hez, tx: cpx, tz: cpz, label: 'sit on the cocoa hut bench', secs: 12, sound: tone([261.63]), seat: { x: hbx, y: 0.5, z: hbz, rotY: hut.rotY + Math.PI / 2 } })
  const [hsx, hsz] = localToWorld(hut.x, hut.z, hut.rotY, 1.3, -1.3)
  add({ id: 'cocoa-stove', kind: 'warm', x: localToWorld(hut.x, hut.z, hut.rotY, 0.9, -0.45)[0], z: localToWorld(hut.x, hut.z, hut.rotY, 0.9, -0.45)[1], tx: hsx, tz: hsz, label: 'warm up by the cocoa hut stove', secs: 9, sound: tone([196, 261.63]), fx: { kind: 'ember', x: hsx, y: 1.0, z: hsz } })

  const shrine = LAYOUT.shrine
  const [shx, shz] = localToWorld(shrine.x, shrine.z, shrine.rotY, 0, 2.3)
  add({ id: 'shrine', kind: 'wish', x: shx, z: shz, tx: shrine.x, tz: shrine.z, label: 'make a wish at the shrine', secs: 6, sound: chord([659.25, 880.0, 1046.5]), fx: { kind: 'sparkle', x: shx, y: 1.4, z: shz } })

  const ema = LAYOUT.emaWall
  const [emx, emz] = localToWorld(ema.x, ema.z, ema.rotY, 0, 1.0)
  add({ id: 'ema', kind: 'wish', x: emx, z: emz, tx: ema.x, tz: ema.z, label: 'hang a wish plaque', secs: 6, sound: tone([440, 554.37]), fx: { kind: 'sparkle', x: emx, y: 1.5, z: emz } })

  const pond = LAYOUT.pond
  add({ id: 'pond', kind: 'watch', x: pond.x + pond.r + 0.4, z: pond.z, tx: pond.x, tz: pond.z, label: 'watch the koi under the ice', secs: 9, sound: chord([587.33, 783.99]), fx: { kind: 'ripple', x: pond.x, y: 0.12, z: pond.z } })

  const cart = LAYOUT.imagawayakiCart
  const [imx, imz] = localToWorld(cart.x, cart.z, cart.rotY, 0, 1.4)
  const [grx, grz] = localToWorld(cart.x, cart.z, cart.rotY, -0.3, 0.6)
  add({ id: 'imagawayaki', kind: 'sip', x: imx, z: imz, tx: cart.x, tz: cart.z, label: 'get a warm imagawayaki', secs: 6, sound: tone([220, 293.66]), fx: { kind: 'steam', x: grx, y: 1.35, z: grz } })

  const house = LAYOUT.christmasHouse
  const [fx, fz] = localToWorld(house.x, house.z, 0, 2.5, -2.3)
  const [fireX, fireZ] = localToWorld(house.x, house.z, 0, 2.5, -3.35)
  add({ id: 'fireplace', kind: 'warm', x: fx, z: fz, tx: fireX, tz: fireZ, label: 'warm your hands by the fire', secs: 9, sound: tone([196, 261.63]), fx: { kind: 'ember', x: fireX, y: 0.9, z: fireZ } })

  const pub = LAYOUT.pub
  const [pbx, pbz] = localToWorld(pub.x, pub.z, pub.rotY, -1.35, 0.45)
  const [barX, barZ] = localToWorld(pub.x, pub.z, pub.rotY, -1.3, -0.4)
  add({ id: 'pub-pint', kind: 'sip', x: pbx, z: pbz, tx: barX, tz: barZ, label: 'raise a glass at the bar', secs: 8, sound: chord([392.0, 493.88, 587.33]), fx: { kind: 'heart', x: pbx, y: 1.6, z: pbz } })
  const [pfx, pfz] = localToWorld(pub.x, pub.z, pub.rotY, 2.4, -0.6)
  const [pfireX, pfireZ] = localToWorld(pub.x, pub.z, pub.rotY, 3.25, -0.6)
  add({ id: 'pub-fire', kind: 'warm', x: pfx, z: pfz, tx: pfireX, tz: pfireZ, label: 'warm your hands by the pub fire', secs: 9, sound: tone([174.61, 220]), fx: { kind: 'ember', x: pfireX, y: 0.9, z: pfireZ } })

  const kb = LAYOUT.konbini
  const [kcx, kcz] = localToWorld(kb.x, kb.z, kb.rotY, -1.25, 1.8)
  const [kpx, kpz] = localToWorld(kb.x, kb.z, kb.rotY, -2.15, 1.5)
  add({ id: 'konbini-oden', kind: 'sip', x: kcx, z: kcz, tx: kpx, tz: kpz, label: 'buy a hot oden', secs: 6, sound: chord([783.99, 987.77]), fx: { kind: 'steam', x: kpx, y: 1.5, z: kpz } })

  const tp = LAYOUT.teaPavilion
  const [tbx, tbz] = localToWorld(tp.x, tp.z, tp.rotY, -0.15, -0.85)
  const [tbfx, tbfz] = localToWorld(tp.x, tp.z, tp.rotY, -1.15, -1.25)
  add({ id: 'tea-brazier', kind: 'warm', x: tbx, z: tbz, tx: tbfx, tz: tbfz, label: 'warm hands by the tea brazier', secs: 9, sound: tone([196, 261.63]), fx: { kind: 'ember', x: tbfx, y: 0.75, z: tbfz } })
  const [tsx, tsz] = localToWorld(tp.x, tp.z, tp.rotY, 0.95, 1.35)
  const [tstx, tstz] = localToWorld(tp.x, tp.z, tp.rotY, 0.95, 0.45)
  add({ id: 'tea-sip', kind: 'sip', x: tsx, z: tsz, tx: tstx, tz: tstz, label: 'sip matcha in the tea pavilion', secs: 8, sound: chord([392.0, 493.88, 587.33]), fx: { kind: 'steam', x: tstx, y: 0.75, z: tstz } })

  const tree = LAYOUT.bigTree
  add({ id: 'big-tree', kind: 'admire', x: tree.x, z: tree.z + 2.7, tx: tree.x, tz: tree.z, label: 'admire the grand tree', secs: 7, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: tree.x, y: 1.8, z: tree.z } })

  const phone = LAYOUT.phoneBoxes[0]
  if (phone) {
    // beside the pair on the +x side: in front of box 0 is box 1
    const [px, pz] = localToWorld(phone.x, phone.z, phone.rotY, 1.1, 0.7)
    add({ id: 'phone', kind: 'post', x: px, z: pz, tx: phone.x, tz: phone.z, label: 'pick up the red phone', secs: 5, sound: chord([698.46, 880.0]) })
  }

  const sm = LAYOUT.snowman
  add({ id: 'snowman', kind: 'wave', x: sm.x, z: sm.z + 1.8, tx: sm.x, tz: sm.z, label: 'wave to the snowman', secs: 4, fx: { kind: 'heart', x: sm.x, y: 1.5, z: sm.z } })
  const sf = LAYOUT.snowmanFamily
  add({ id: 'snowman-family', kind: 'wave', x: sf.x, z: sf.z + 1.7, tx: sf.x, tz: sf.z, label: 'wave to the snow family', secs: 4, fx: { kind: 'heart', x: sf.x, y: 1.5, z: sf.z } })

  // ---- added so the market has more to do ----
  const bs = LAYOUT.bandstand
  add({ id: 'bandstand', kind: 'play', x: bs.x + bs.r + 1.2, z: bs.z, tx: bs.x, tz: bs.z, label: 'strum a tune at the bandstand', secs: 8, sound: chord([392.0, 523.25, 659.25]), fx: { kind: 'note', x: bs.x, y: 1.8, z: bs.z } })

  const sl = LAYOUT.sleigh
  add({ id: 'sleigh', kind: 'admire', x: sl.x + 0.4, z: sl.z - 3.6, tx: sl.x, tz: sl.z, label: 'peek at the sleigh', secs: 6, sound: tone([261.63, 329.63]), fx: { kind: 'sparkle', x: sl.x, y: 1.4, z: sl.z } })

  const st = LAYOUT.statue
  add({ id: 'statue', kind: 'admire', x: st.x, z: st.z + 2.4, tx: st.x, tz: st.z, label: 'read the statue plaque', secs: 6, sound: tone([293.66]) })

  const fw = LAYOUT.ferrisWheel
  add({ id: 'ferris', kind: 'watch', x: fw.x + 1.8, z: fw.z + 5.4, tx: fw.x, tz: fw.z, label: 'watch the wheel turn', secs: 8, sound: chord([523.25, 783.99]) })

  LAYOUT.vendingMachines.forEach((v, i) => {
    const [vx, vz] = localToWorld(v.x, v.z, v.rotY, 0, 1.2)
    add({ id: `vending-${i}`, kind: 'sip', x: vx, z: vz, tx: v.x, tz: v.z, label: 'buy a hot canned coffee', secs: 5, sound: chord([880.0, 1174.66]), fx: { kind: 'steam', x: vx, y: 1.1, z: vz } })
  })

  const tg = LAYOUT.toriiGates[0]
  if (tg) add({ id: 'torii', kind: 'wish', x: tg.x - 1.8, z: tg.z, tx: tg.x, tz: tg.z, label: 'bow at the torii', secs: 4, sound: tone([220, 330]) })

  const pb = LAYOUT.pillarBoxes[0]
  if (pb) add({ id: 'pillar-box', kind: 'post', x: pb.x, z: pb.z + 1.4, tx: pb.x, tz: pb.z, label: 'post a letter', secs: 4, sound: tone([392]), fx: { kind: 'heart', x: pb.x, y: 1.5, z: pb.z } })

  const ca = LAYOUT.carousel
  add({ id: 'carousel', kind: 'watch', x: ca.x, z: ca.z + 4.8, tx: ca.x, tz: ca.z, label: 'watch the carousel go round', secs: 8, sound: chord([659.25, 783.99, 987.77]) })

  const wh = LAYOUT.warmingHut
  const [whx, whz] = localToWorld(wh.x, wh.z, wh.rotY, 0.65, -0.35)
  const [wsx, wsz] = localToWorld(wh.x, wh.z, wh.rotY, 0.9, -1.45)
  add({ id: 'warming-hut', kind: 'warm', x: whx, z: whz, tx: wsx, tz: wsz, label: 'warm up by the lodge stove', secs: 9, sound: tone([196, 246.94]), fx: { kind: 'ember', x: wsx, y: 0.7, z: wsz + 0.35 } })
  const [wbx, wbz] = localToWorld(wh.x, wh.z, wh.rotY, -1.45, 0.45)
  const [wex, wez] = localToWorld(wh.x, wh.z, wh.rotY, -0.45, 0.45)
  add({ id: 'warming-hut-bench', kind: 'sit', x: wex, z: wez, tx: wsx, tz: wsz, label: 'rest on the warming lodge bench', secs: 12, sound: tone([261.63]), seat: { x: wbx, y: 0.48, z: wbz, rotY: wh.rotY + Math.PI / 2 } })

  const iz = LAYOUT.flagshipIzakaya
  const [izx, izz] = localToWorld(iz.x, iz.z, iz.rotY, -0.2, 0.65)
  const [igx, igz] = localToWorld(iz.x, iz.z, iz.rotY, -1.75, -0.85)
  add({ id: 'izakaya-sake', kind: 'sip', x: izx, z: izz, tx: izx, tz: izz - 1.5, label: 'sip warm sake at the izakaya', secs: 8, sound: chord([392.0, 523.25]), fx: { kind: 'steam', x: igx, y: 1.35, z: igz } })
  const [isx, isz] = localToWorld(iz.x, iz.z, iz.rotY, -0.9, -0.15)
  const [iex, iez] = localToWorld(iz.x, iz.z, iz.rotY, -0.9, 0.75)
  add({ id: 'izakaya-seat', kind: 'sit', x: iex, z: iez, tx: isx, tz: isz - 0.8, label: 'take a stool at the izakaya', secs: 12, sound: tone([293.66]), seat: { x: isx, y: 0.5, z: isz, rotY: iz.rotY + Math.PI } })

  LAYOUT.standingTables.forEach((t, i) => {
    add({ id: `table-${i}`, kind: 'sip', x: t.x - 1.0, z: t.z, tx: t.x, tz: t.z, label: 'sip a drink at the table', secs: 8, sound: tone([220, 277.18]), fx: { kind: 'steam', x: t.x, y: 1.2, z: t.z } })
  })

  const ay = LAYOUT.ashiyu
  add({ id: 'ashiyu', kind: 'warm', x: ay.x, z: ay.z + 1.6, tx: ay.x, tz: ay.z, label: 'soak your feet in the ashiyu', secs: 10, sound: tone([196, 246.94]), fx: { kind: 'steam', x: ay.x, y: 0.7, z: ay.z } })

  const rk = LAYOUT.iceRink
  add({ id: 'rink', kind: 'watch', x: rk.x + 4, z: rk.z + rk.depth / 2 + 1.2, tx: rk.x + 4, tz: rk.z, label: 'watch the skaters', secs: 8, sound: chord([440, 659.25]) })

  // ---- pocket fillers (props/PocketProps.tsx) ----
  LAYOUT.pockets.benches.forEach((b, i) => {
    const [sx, sz] = localToWorld(b.x, b.z, b.rotY, 0, 0.08)
    const [ex, ez] = localToWorld(b.x, b.z, b.rotY, 0, 1.0)
    add({ id: `pocket-bench-${i}`, kind: 'sit', x: ex, z: ez, tx: b.x, tz: b.z, label: b.cups ? 'sip hot tea on the bench' : 'rest on the bench', secs: 12, sound: tone([261.63]), seat: { x: sx, y: 0.44, z: sz, rotY: b.rotY } })
  })
  const rr = LAYOUT.pockets.chestnutRoaster
  const [rrx, rrz] = localToWorld(rr.x, rr.z, rr.rotY, 0, 1.3)
  add({ id: 'chestnut-roaster', kind: 'warm', x: rrx, z: rrz, tx: rr.x, tz: rr.z, label: 'warm hands at the chestnut roaster', secs: 8, sound: tone([196, 261.63]), fx: { kind: 'ember', x: rr.x, y: 0.95, z: rr.z } })

  // ---- winter-market extras ----
  const org = LAYOUT.barrelOrgan
  const [ogx, ogz] = localToWorld(org.x, org.z, org.rotY, 0, 1.4)
  add({ id: 'barrel-organ', kind: 'play', x: ogx, z: ogz, tx: org.x, tz: org.z, label: 'crank the barrel organ', secs: 8, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'note', x: org.x, y: 1.9, z: org.z } })

  const lot = LAYOUT.treeLot
  const [tlx, tlz] = localToWorld(lot.x, lot.z, lot.rotY, 0, 2.1)
  const [tfx, tfz] = localToWorld(lot.x, lot.z, lot.rotY, 0, 0.5)
  add({ id: 'tree-lot', kind: 'admire', x: tlx, z: tlz, tx: lot.x, tz: lot.z, label: 'pick out a little fir', secs: 7, sound: tone([261.63, 392.0]), fx: { kind: 'snow', x: tfx, y: 1.4, z: tfz } })

  const omi = LAYOUT.omikuji
  const [omx, omz] = localToWorld(omi.x, omi.z, omi.rotY, 0, 1.5)
  add({ id: 'omikuji', kind: 'wish', x: omx, z: omz, tx: omi.x, tz: omi.z, label: 'draw an omikuji fortune', secs: 6, sound: chord([587.33, 880.0, 1174.66]), fx: { kind: 'sparkle', x: omi.x, y: 1.5, z: omi.z + 0.4 } })

  const kt = LAYOUT.kotatsu
  ;[
    // just outside the floor cushions (they reach 1.46 m out), not on them
    [kt.x - 1.6, kt.z],
    [kt.x, kt.z - 1.6],
  ].forEach(([sx = 0, sz = 0], i) => {
    add({ id: `kotatsu-${i}`, kind: 'warm', x: sx, z: sz, tx: kt.x, tz: kt.z, label: 'slip under the kotatsu', secs: 10, sound: tone([196, 261.63]), fx: { kind: 'steam', x: kt.x, y: 0.7, z: kt.z } })
  })

  const mc = LAYOUT.mochitsuki
  const [mcx, mcz] = localToWorld(mc.x, mc.z, mc.rotY, 0, -1.4)
  add({ id: 'mochitsuki', kind: 'play', x: mcx, z: mcz, tx: mc.x, tz: mc.z, label: 'pound the mochi', secs: 7, sound: tone([146.83, 196]), fx: { kind: 'steam', x: mc.x, y: 0.9, z: mc.z } })

  // ---- things to watch and do (fire pit, skate hire, chestnuts, kumade, stalls) ----
  const pit = LAYOUT.firePit
  const toast = (x: number, z: number) => ({ fx: { kind: 'ember', x: pit.x, y: 0.8, z: pit.z } as Burst, then: { kind: 'heart', x, y: 1.4, z } as Burst })
  // deckchairs 0 and 2 are seats (exit spot between the chair and the stones); the third spot stands on the east side, by the spur
  ;[0, 2].forEach((ci) => {
    const a = pit.chairs[ci] ?? 0
    const cx = pit.x + Math.cos(a) * pit.chairR
    const cz = pit.z + Math.sin(a) * pit.chairR
    const ex = pit.x + Math.cos(a) * (pit.r + 0.55)
    const ez = pit.z + Math.sin(a) * (pit.r + 0.55)
    const rotY = Math.atan2(pit.x - cx, pit.z - cz)
    add({ id: `fire-pit-${ci}`, kind: 'warm', x: ex, z: ez, tx: pit.x, tz: pit.z, label: 'toast a marshmallow', secs: 12, sound: tone([196, 293.66]), seat: { x: cx, y: 0.36, z: cz, rotY }, ...toast(cx, cz) })
  })
  {
    const a = 0.35
    const sx = pit.x + Math.cos(a) * (pit.r + 0.95)
    const sz = pit.z + Math.sin(a) * (pit.r + 0.95)
    add({ id: 'fire-pit-east', kind: 'warm', x: sx, z: sz, tx: pit.x, tz: pit.z, label: 'toast a marshmallow', secs: 9, sound: tone([220, 329.63]), ...toast(sx, sz) })
  }

  const sk = LAYOUT.skateHire
  const [skx, skz] = localToWorld(sk.x, sk.z, sk.rotY, 0, 1.7)
  add({ id: 'skate-hire', kind: 'play', x: skx, z: skz, tx: sk.x, tz: sk.z, label: 'lace up skates', secs: 7, sound: tone([329.63, 392]), fx: { kind: 'snow', x: skx, y: 0.5, z: skz } })

  const cn = LAYOUT.chestnutCart
  // the strip in front of the cart is narrow (the bus is behind it), so buyers stand at the drum end (+x)
  const [cnx, cnz] = localToWorld(cn.x, cn.z, cn.rotY, 1.45, 0.25)
  const [cdx, cdz] = localToWorld(cn.x, cn.z, cn.rotY, 0.45, 0)
  add({ id: 'chestnuts', kind: 'sip', x: cnx, z: cnz, tx: cdx, tz: cdz, label: 'buy hot chestnuts', secs: 6, sound: tone([233.08, 311.13]), fx: { kind: 'steam', x: cdx, y: 1.4, z: cdz } })

  const km = LAYOUT.kumadeStall
  const [kmx, kmz] = localToWorld(km.x, km.z, km.rotY, 0.3, 1.7)
  add({ id: 'kumade', kind: 'wish', x: kmx, z: kmz, tx: km.x, tz: km.z, label: 'buy a hagoita for luck', secs: 7, sound: chord([523.25, 659.25, 880.0]), fx: { kind: 'note', x: km.x, y: 2.0, z: km.z + 0.4 } })

  // corner lawn scenes (props/LawnScenes.tsx) sit beyond the fence, off the walkable ground: people look out at them from the
  // open strips just inside it (x -39.3 west, 39.3 east), clear of the cottage fence and the bike rack
  const ls = LAYOUT.lawnScenes
  add({ id: 'lawn-sledges', kind: 'admire', x: -39.3, z: 30.0, tx: ls.sledges.x, tz: ls.sledges.z, label: 'admire the sledges waiting on the snow', secs: 7, sound: tone([261.63, 329.63]), fx: { kind: 'sparkle', x: -39.3, y: 1.5, z: 30.0 } })
  add({ id: 'lawn-picnic', kind: 'admire', x: -39.3, z: 35.0, tx: ls.picnic.x, tz: ls.picnic.z, label: 'look out at the snowy picnic rug', secs: 8, sound: tone([293.66, 392.0]), fx: { kind: 'sparkle', x: -39.3, y: 1.5, z: 35.0 } })
  add({ id: 'lawn-bamboo', kind: 'admire', x: 39.3, z: 31.9, tx: ls.bambooPath.x, tz: ls.bambooPath.z, label: 'admire the bamboo fence path', secs: 7, sound: tone([329.63, 392.0]), fx: { kind: 'sparkle', x: 39.3, y: 1.5, z: 31.9 } })
  add({ id: 'lawn-jizo', kind: 'wish', x: 39.3, z: 34.3, tx: ls.jizo.x, tz: ls.jizo.z, label: 'bow to the three jizo across the fence', secs: 7, sound: chord([523.25, 659.25]), fx: { kind: 'sparkle', x: 39.3, y: 1.5, z: 34.3 } })

  // joya-no-kane: ring the New Year's Eve temple bell (a low bronze boom, then its overtone)
  const jb = LAYOUT.joyaBell
  add({ id: 'joya-bell', kind: 'ring', x: jb.x + 1.5, z: jb.z + 0.6, tx: jb.x, tz: jb.z, label: 'ring the joya-no-kane', secs: 6, sound: (au) => { strikeBonsho(); if (au) { softTone(98, 2.4); softTone(196, 1.6) } }, fx: { kind: 'sparkle', x: jb.x, y: 1.6, z: jb.z + 0.6 } })

  // existing stalls that had nothing to do: a sweets chalet (variant 6 = 'sweets', faces +z), the yakitori yatai and the brazier cart
  const ginger = LAYOUT.marketStalls[6]
  if (ginger) {
    const [gx, gz] = localToWorld(ginger.x, ginger.z, ginger.rotY, 0, 1.5)
    add({ id: 'gingerbread', kind: 'sip', x: gx, z: gz, tx: ginger.x, tz: ginger.z, label: 'buy gingerbread', secs: 6, sound: chord([587.33, 739.99]), fx: { kind: 'heart', x: gx, y: 1.6, z: gz } })
  }
  // every other chalet and yatai is a booth to browse too (the gingerbread chalet and the yakitori yatai have their own spots above)
  const CHALET_LABEL = ['look over the toys', 'try on a scarf', 'buy gingerbread', 'buy mulled wine'] as const
  LAYOUT.marketStalls.forEach((st, i) => {
    if (i === 6) return
    const [bx2, bz2] = localToWorld(st.x, st.z, st.rotY, 0, 1.6)
    const k = i % 4
    add({ id: `chalet-${i}`, kind: k === 0 || k === 1 ? 'admire' : 'sip', x: bx2, z: bz2, tx: st.x, tz: st.z, label: CHALET_LABEL[k] ?? 'browse the chalet', secs: 6, sound: tone([k % 2 ? 329.63 : 261.63, 392]), fx: { kind: k === 3 || k === 2 ? 'steam' : 'sparkle', x: bx2, y: 1.5, z: bz2 } })
  })
  const YATAI_LABEL = { takoyaki: 'buy takoyaki', yakitori: 'share yakitori', taiyaki: 'buy a taiyaki', oden: 'get a bowl of oden', mochi: 'try a mochi', fukubukuro: 'pick a lucky bag' } as const
  LAYOUT.yatai.forEach((y, i) => {
    if (y.kind === 'yakitori' && y.rotY === 0) return
    const [yx2, yz2] = localToWorld(y.x, y.z, y.rotY, 0.2, 2.4)
    add({ id: `yatai-${i}`, kind: y.kind === 'fukubukuro' || y.kind === 'mochi' ? 'wish' : 'sip', x: yx2, z: yz2, tx: y.x, tz: y.z, label: YATAI_LABEL[y.kind], secs: 6, sound: tone([246.94, 329.63]), fx: { kind: y.kind === 'fukubukuro' || y.kind === 'mochi' ? 'sparkle' : 'steam', x: y.x, y: 1.5, z: y.z + (y.rotY === 0 ? 0.6 : -0.6) } })
  })
  // izakaya row shops are closed boxes: sip at the barrel table by the door, or take the pavement stool
  LAYOUT.izakayas.forEach((iz2, i) => {
    const [ox, oz] = localToWorld(iz2.x, iz2.z, iz2.rotY, 0.9, 3.5)
    const [tcx, tcz] = localToWorld(iz2.x, iz2.z, iz2.rotY, 1.7, 2.9)
    add({ id: `izakaya-bar-${i}`, kind: 'sip', x: ox, z: oz, tx: tcx, tz: tcz, label: 'have a warm sake at the barrel table', secs: 8, sound: chord([392.0, 523.25]), fx: { kind: 'steam', x: tcx, y: 1.0, z: tcz } })
    const [sx2, sz2] = localToWorld(iz2.x, iz2.z, iz2.rotY, -1.6, 2.8)
    const [ex2, ez2] = localToWorld(iz2.x, iz2.z, iz2.rotY, -1.6, 3.6)
    add({ id: `izakaya-stool-${i}`, kind: 'sit', x: ex2, z: ez2, tx: iz2.x, tz: iz2.z, label: 'take a pavement stool at the bar', secs: 12, sound: tone([293.66]), seat: { x: sx2, y: 0.5, z: sz2, rotY: iz2.rotY + Math.PI } })
  })

  const yaki = LAYOUT.yatai.find((y) => y.kind === 'yakitori' && y.rotY === 0)
  if (yaki) {
    // the cook stands at z + 1.9, so the customer waits a little further out on the lane
    const [yx, yz] = localToWorld(yaki.x, yaki.z, yaki.rotY, 0.4, 3.0)
    add({ id: 'yakitori', kind: 'sip', x: yx, z: yz, tx: yaki.x, tz: yaki.z, label: 'share yakitori', secs: 7, sound: tone([246.94, 329.63]), fx: { kind: 'steam', x: yaki.x, y: 1.5, z: yaki.z + 0.6 } })
  }
  const bc = LAYOUT.brazierCart
  const [bcx, bcz] = localToWorld(bc.x, bc.z, bc.rotY, 0.4, 1.6)
  const [bpx, bpz] = localToWorld(bc.x, bc.z, bc.rotY, 0.62, 0.2)
  add({ id: 'mulled-wine', kind: 'sip', x: bcx, z: bcz, tx: bpx, tz: bpz, label: 'sip mulled wine', secs: 8, sound: chord([392.0, 466.16]), fx: { kind: 'steam', x: bpx, y: 1.6, z: bpz } })

  const ad = LAYOUT.adventStall
  const [adx, adz] = localToWorld(ad.x, ad.z, ad.rotY, 0, 1.6)
  add({ id: 'advent-stall', kind: 'wish', x: adx, z: adz, tx: ad.x, tz: ad.z, label: 'open an advent door', secs: 6, sound: chord([523.25, 659.25]), fx: { kind: 'note', x: ad.x, y: 2.0, z: ad.z + 0.4 } })

  // ---- inside the walk-in buildings: seats to take, shelves to browse, a bar to lean on ----
  // A seat's exit spot is a step toward the middle of the room; the sitter faces what they sit at.
  const facing = (sx: number, sz: number, tx: number, tz: number) => Math.atan2(tx - sx, tz - sz)
  const stepIn = (sx: number, sz: number, cx: number, cz: number, d: number): [number, number] => {
    const len = Math.hypot(cx - sx, cz - sz) || 1
    return [sx + ((cx - sx) / len) * d, sz + ((cz - sz) / len) * d]
  }

  // pub: two stools at the round tables (match PubInterior's Table: three stools at radius 0.9)
  ;[
    { tx: -2.7, tz: 1.9, a: 0.7 },
    { tx: 2.5, tz: 1.6, a: 2.4 },
  ].forEach((t, i) => {
    const [sx, sz] = localToWorld(pub.x, pub.z, pub.rotY, t.tx + Math.cos(t.a) * 0.9, t.tz + Math.sin(t.a) * 0.9)
    const [tx, tz] = localToWorld(pub.x, pub.z, pub.rotY, t.tx, t.tz)
    const [cx, cz] = localToWorld(pub.x, pub.z, pub.rotY, 0, 0.8)
    const [ex, ez] = stepIn(sx, sz, cx, cz, 0.9)
    add({ id: `pub-stool-${i}`, kind: 'sit', x: ex, z: ez, tx, tz, label: 'pull up a stool at the pub table', secs: 13, sound: tone([261.63, 329.63]), seat: { x: sx, y: 0.5, z: sz, rotY: facing(sx, sz, tx, tz) } })
  })

  // konbini: shelves, the drinks cooler between the gondolas, the magazine bin
  ;[
    { id: 'konbini-snacks', lx: -1.0, lz: 0.8, fx: -1.0, fz: -0.5, label: 'browse the snack shelves' },
    { id: 'konbini-shelf-2', lx: 1.8, lz: 0.85, fx: 1.8, fz: -0.5, label: 'compare instant noodles' },
    { id: 'konbini-cooler', lx: 0.05, lz: -1.2, fx: 0.05, fz: -2.35, label: 'pick a drink from the cooler' },
    { id: 'konbini-mags', lx: 2.2, lz: 0.45, fx: 3.35, fz: 0.4, label: 'flip through a magazine' },
  ].forEach((s) => {
    const [x, z] = localToWorld(kb.x, kb.z, kb.rotY, s.lx, s.lz)
    const [tx, tz] = localToWorld(kb.x, kb.z, kb.rotY, s.fx, s.fz)
    add({ id: s.id, kind: 'admire', x, z, tx, tz, label: s.label, secs: 6, sound: tone([523.25, 659.25]), fx: s.id === 'konbini-cooler' ? undefined : { kind: 'note', x, y: 1.7, z } })
  })

  // izakaya: the two other counter stools (the first is `izakaya-seat`)
  ;[
    { lx: -2.1, ex: -2.1, ez: 0.85 },
    { lx: 0.5, ex: 1.2, ez: 0.85 },
  ].forEach((s, i) => {
    const [sx, sz] = localToWorld(iz.x, iz.z, iz.rotY, s.lx, -0.15)
    const [ex, ez] = localToWorld(iz.x, iz.z, iz.rotY, s.ex, s.ez)
    add({ id: `izakaya-seat-${i + 1}`, kind: 'sit', x: ex, z: ez, tx: sx, tz: sz - 0.8, label: 'take a stool at the izakaya', secs: 12, sound: chord([293.66, 392.0]), seat: { x: sx, y: 0.5, z: sz, rotY: iz.rotY + Math.PI } })
  })

  // tea pavilion: the two zabuton cushions round the chabudai
  ;[
    { sx: 0.25, sz: 0.45, ex: -0.2, ez: 1.15 },
    { sx: 0.95, sz: -0.25, ex: 0.9, ez: -1.0 },
  ].forEach((s, i) => {
    const [cx, cz] = localToWorld(tp.x, tp.z, tp.rotY, s.sx, s.sz)
    const [ex, ez] = localToWorld(tp.x, tp.z, tp.rotY, s.ex, s.ez)
    const [tx, tz] = localToWorld(tp.x, tp.z, tp.rotY, 0.95, 0.45)
    add({ id: `tea-cushion-${i}`, kind: 'sit', x: ex, z: ez, tx, tz, label: 'kneel at the chabudai for tea', secs: 14, sound: chord([392.0, 493.88]), fx: { kind: 'steam', x: tx, y: 0.75, z: tz }, seat: { x: cx, y: 0.16, z: cz, rotY: facing(cx, cz, tx, tz) } })
  })

  // warming lodge: the cocoa table against the back wall
  {
    const [hx, hz] = localToWorld(wh.x, wh.z, wh.rotY, -0.4, -0.85)
    const [htx, htz] = localToWorld(wh.x, wh.z, wh.rotY, -1.35, -1.55)
    add({ id: 'hut-cocoa', kind: 'sip', x: hx, z: hz, tx: htx, tz: htz, label: 'ladle a mug of cocoa at the lodge', secs: 7, sound: tone([196, 261.63]), fx: { kind: 'steam', x: htx, y: 1.1, z: htz } })
  }

  // market hall: three seating nooks inside the glass hall (match MarketHall's NOOKS)
  {
    const mh = LAYOUT.marketHall
    ;[
      { nx: 2.55, nz: 0.35, rotY: 0, ex: 0, ez: -1.05 },
      { nx: -5.9, nz: -1.85, rotY: Math.PI / 2, ex: -1.05, ez: 0.1 },
      { nx: 5.65, nz: -1.65, rotY: -Math.PI / 2, ex: 1.05, ez: 0.1 },
    ].forEach((n, i) => {
      const [sx, sz] = localToWorld(mh.x + n.nx, mh.z + n.nz, n.rotY, 0, -0.42)
      const [ex, ez] = localToWorld(mh.x + n.nx, mh.z + n.nz, n.rotY, n.ex, n.ez)
      add({ id: `market-hall-nook-${i}`, kind: 'sit', x: ex, z: ez, tx: mh.x + n.nx, tz: mh.z + n.nz, label: 'sit in a market hall nook', secs: 13, sound: tone([261.63]), seat: { x: sx, y: 0.38, z: sz, rotY: n.rotY } })
    })
  }

  // double-decker bus cafe: hot chocolate at the +z serving hatch
  {
    const dd = LAYOUT.doubleDecker
    const [ddx, ddz] = localToWorld(dd.x, dd.z, dd.rotY, -0.4, 2.0)
    const [ddtx, ddtz] = localToWorld(dd.x, dd.z, dd.rotY, -0.4, 1.2)
    add({ id: 'bus-cafe-cocoa', kind: 'sip', x: ddx, z: ddz, tx: ddtx, tz: ddtz, label: 'get a hot chocolate at the bus cafe', secs: 7, sound: tone([196, 247]), fx: { kind: 'steam', x: ddtx, y: 1.4, z: ddtz } })
  }

  // christmas cottage: the sofa, the little tree, the kitchen counter
  {
    const [sx, sz] = localToWorld(house.x, house.z, 0, -4.3, -0.5)
    const [ex, ez] = localToWorld(house.x, house.z, 0, -3.2, -0.3)
    add({ id: 'cottage-sofa', kind: 'sit', x: ex, z: ez, tx: house.x, tz: house.z - 0.5, label: 'sink into the cottage sofa', secs: 14, sound: tone([261.63, 329.63]), seat: { x: sx, y: 0.45, z: sz, rotY: Math.PI / 2 } })
    const [gx, gz] = localToWorld(house.x, house.z, 0, -2.0, -1.3)
    const [gtx, gtz] = localToWorld(house.x, house.z, 0, -3.3, -2.4)
    add({ id: 'cottage-tree', kind: 'admire', x: gx, z: gz, tx: gtx, tz: gtz, label: 'peek at the presents under the tree', secs: 7, sound: chord([523.25, 659.25, 783.99]), fx: { kind: 'sparkle', x: gtx, y: 1.5, z: gtz } })
    const [kx, kz] = localToWorld(house.x, house.z, 0, 3.4, 2.4)
    const [ktx, ktz] = localToWorld(house.x, house.z, 0, 4.45, 2.4)
    add({ id: 'cottage-kitchen', kind: 'sip', x: kx, z: kz, tx: ktx, tz: ktz, label: 'sneak a gingerbread man from the kitchen', secs: 6, sound: chord([587.33, 739.99]), fx: { kind: 'heart', x: kx, y: 1.6, z: kz } })
  }

  // ---- Strasbourg Winter Market (north-west): the giant tree, the ring of chalets, the cathedral, the crib, the stork, the oven cart ----
  {
    const sb = LAYOUT.strasbourg
    add({ id: 'sb-tree', kind: 'admire', x: sb.tree.x, z: sb.tree.z + 4.2, tx: sb.tree.x, tz: sb.tree.z, label: 'look up at the giant Christmas tree', secs: 8, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: sb.tree.x, y: 1.8, z: sb.tree.z + 2.6 } })
    const cat = sb.cathedral
    add({ id: 'sb-cathedral', kind: 'admire', x: cat.x - 2.2, z: cat.z + cat.depth / 2 + 2.2, tx: cat.x, tz: cat.z + cat.depth / 2, label: 'gaze up at the cathedral spire', secs: 8, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'sparkle', x: cat.x - 2.2, y: 1.8, z: cat.z + cat.depth / 2 + 1.4 } })
    const [crx, crz] = localToWorld(sb.crib.x, sb.crib.z, sb.crib.rotY, 0, 2.3)
    add({ id: 'sb-crib', kind: 'wish', x: crx, z: crz, tx: sb.crib.x, tz: sb.crib.z, label: 'peek at the nativity crib', secs: 7, sound: chord([523.25, 659.25, 783.99]), fx: { kind: 'sparkle', x: sb.crib.x, y: 1.1, z: sb.crib.z + 0.4 } })
    const stork = sb.houses.find((h) => h.stork)
    if (stork) add({ id: 'sb-stork', kind: 'watch', x: -33.4, z: stork.z, tx: stork.x, tz: stork.z, label: 'watch the stork on its chimney nest', secs: 9, sound: tone([329.63, 392.0]), fx: { kind: 'sparkle', x: -33.4, y: 1.7, z: stork.z } })
    const cart = sb.ovenCart
    const [cax, caz] = localToWorld(cart.x, cart.z, cart.rotY, 0.2, 1.7)
    const [ckx, ckz] = localToWorld(cart.x, cart.z, cart.rotY, 0.45, 0.5)
    add({ id: 'sb-flammekueche', kind: 'sip', x: cax, z: caz, tx: ckx, tz: ckz, label: 'share a tarte flambee', secs: 7, sound: tone([220, 293.66]), fx: { kind: 'steam', x: ckx, y: 1.8, z: ckz } })
    const SB_LABEL = { bredele: 'buy a bag of bredele', vinchaud: 'sip vin chaud', bretzel: 'bite a warm bretzel', pain: 'buy pain d\'epices', baubles: 'pick a glass bauble', toys: 'look over the wooden storks', scarves: 'try on a kelsch scarf', sweets: 'buy a square of nougat', wine: 'taste Alsace wine' } as const
    sb.stalls.forEach((st, i) => {
      const [bx2, bz2] = localToWorld(st.x, st.z, st.rotY, 0, 1.6)
      const browse = st.kind === 'baubles' || st.kind === 'toys' || st.kind === 'scarves'
      add({ id: `sb-stall-${i}`, kind: browse ? 'admire' : 'sip', x: bx2, z: bz2, tx: st.x, tz: st.z, label: SB_LABEL[st.kind], secs: 6, sound: tone([i % 2 ? 329.63 : 261.63, 392]), fx: { kind: st.kind === 'vinchaud' || st.kind === 'wine' ? 'steam' : 'sparkle', x: bx2, y: 1.5, z: bz2 } })
    })
  }

  // ---- Nuremberg Christkindlesmarkt (north-east): the golden fountain and its wish ring, the Frauenkirche and its Christkind, the castle, the grill, the striped stalls ----
  {
    const nb = LAYOUT.nuremberg
    const f = nb.fountain
    add({ id: 'nb-fountain', kind: 'admire', x: f.x - 0.4, z: f.z + 3.4, tx: f.x, tz: f.z, label: 'gaze up the gilded spire of the Schoener Brunnen', secs: 8, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'sparkle', x: f.x, y: 1.8, z: f.z + 2.4 } })
    const rx = f.x + 2.3 * Math.SQRT1_2 + 0.8
    const rz = f.z + 2.3 * Math.SQRT1_2 + 0.8
    add({ id: 'nb-ring', kind: 'wish', x: rx, z: rz, tx: f.x + 1.6, tz: f.z + 1.6, label: 'turn the golden ring for a wish', secs: 7, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: f.x + 1.7, y: 0.9, z: f.z + 1.7 } })
    const fk = nb.frauenkirche
    add({ id: 'nb-frauenkirche', kind: 'admire', x: fk.x + 3.0, z: fk.z + fk.depth / 2 + 4.0, tx: fk.x, tz: fk.z + fk.depth / 2, label: 'watch the clock figures of the Frauenkirche', secs: 8, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'sparkle', x: fk.x + 3.0, y: 1.8, z: fk.z + fk.depth / 2 + 3.2 } })
    add({ id: 'nb-christkind', kind: 'watch', x: fk.x - 2.6, z: fk.z + fk.depth / 2 + 3.6, tx: fk.x, tz: fk.z + fk.depth / 2 + 1.2, label: 'wave up at the Christkind on the balcony', secs: 8, sound: tone([523.25, 659.25]), fx: { kind: 'heart', x: fk.x - 2.6, y: 1.8, z: fk.z + fk.depth / 2 + 3.0 } })
    const kb = nb.kaiserburg
    add({ id: 'nb-kaiserburg', kind: 'admire', x: kb.x - 1.5, z: kb.z + kb.depth / 2 + 3.3, tx: kb.x, tz: kb.z + kb.depth / 2, label: 'look up at the castle on its rock', secs: 8, sound: tone([261.63, 392.0]), fx: { kind: 'sparkle', x: kb.x - 1.5, y: 1.8, z: kb.z + kb.depth / 2 + 2.6 } })
    const g = nb.grill
    const [gax, gaz] = localToWorld(g.x, g.z, g.rotY, 0.2, 1.7)
    const [gkx, gkz] = localToWorld(g.x, g.z, g.rotY, -0.35, 0.3)
    add({ id: 'nb-grill', kind: 'sip', x: gax, z: gaz, tx: gkx, tz: gkz, label: 'eat three Rostbratwuerste in a bun', secs: 7, sound: tone([220, 293.66]), fx: { kind: 'steam', x: gkx, y: 1.8, z: gkz } })
    const NB_LABEL = { lebkuchen: 'buy Nuernberger Lebkuchen', wurst: 'wait for a sausage roll', zwetschgen: 'admire the prune men', feuerzangen: 'sip a Feuerzangenbowle', toys: 'look over the nutcrackers', glass: 'pick a glass bauble' } as const
    nb.stalls.forEach((st, i) => {
      const [bx2, bz2] = localToWorld(st.x, st.z, st.rotY, 0, 1.6)
      const browse = st.kind === 'zwetschgen' || st.kind === 'toys' || st.kind === 'glass'
      add({ id: `nb-stall-${i}`, kind: browse ? 'admire' : 'sip', x: bx2, z: bz2, tx: st.x, tz: st.z, label: NB_LABEL[st.kind], secs: 6, sound: tone([i % 2 ? 329.63 : 261.63, 392]), fx: { kind: st.kind === 'feuerzangen' || st.kind === 'wurst' ? 'steam' : 'sparkle', x: bx2, y: 1.5, z: bz2 } })
    })
  }

  // ---- Prague Old Town Square (south-west): the Astronomical Clock, the Tyn church, the Hus monument, the tree, the crib and pen, the wooden stalls ----
  {
    const pg = LAYOUT.prague
    const th = pg.townHall
    const cx = th.x - 2.5
    const cz = th.z + 3.3
    add({ id: 'pg-clock', kind: 'admire', x: cx - 4.0, z: cz + 4.0, tx: cx, tz: cz, label: 'wait for the Astronomical Clock to strike', secs: 9, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'sparkle', x: cx - 4.0, y: 1.8, z: cz + 3.2 } })
    const ty = pg.tynChurch
    add({ id: 'pg-tyn', kind: 'admire', x: ty.x + 1.0, z: ty.z + ty.depth / 2 + 0.8, tx: ty.x, tz: ty.z + ty.depth / 2, label: 'gaze up at the twin spires of the Tyn church', secs: 8, sound: chord([392.0, 493.88, 587.33]), fx: { kind: 'sparkle', x: ty.x + 1.0, y: 1.8, z: ty.z + ty.depth / 2 + 0.2 } })
    add({ id: 'pg-hus', kind: 'admire', x: pg.hus.x, z: pg.hus.z + 2.7, tx: pg.hus.x, tz: pg.hus.z, label: 'look up at the Jan Hus monument', secs: 8, sound: tone([261.63, 392.0]), fx: { kind: 'sparkle', x: pg.hus.x, y: 1.8, z: pg.hus.z + 2.0 } })
    add({ id: 'pg-tree', kind: 'admire', x: pg.tree.x, z: pg.tree.z + 3.7, tx: pg.tree.x, tz: pg.tree.z, label: 'look up at the Old Town Square tree', secs: 8, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: pg.tree.x, y: 1.8, z: pg.tree.z + 2.4 } })
    const [crx, crz] = localToWorld(pg.crib.x, pg.crib.z, pg.crib.rotY, 0, 2.4)
    add({ id: 'pg-crib', kind: 'wish', x: crx, z: crz, tx: pg.crib.x, tz: pg.crib.z, label: 'peek at the nativity crib', secs: 7, sound: chord([523.25, 659.25, 783.99]), fx: { kind: 'sparkle', x: pg.crib.x, y: 1.1, z: pg.crib.z } })
    // inside the pen, on the straw by the gate, facing the sheep
    const [ppx, ppz] = localToWorld(pg.pen.x, pg.pen.z, pg.pen.rotY, 0, 0.7)
    const [psx, psz] = localToWorld(pg.pen.x, pg.pen.z, pg.pen.rotY, 0.55, -0.1)
    add({ id: 'pg-pen', kind: 'pet', x: ppx, z: ppz, tx: psx, tz: psz, label: 'pat the sheep and the goat', secs: 7, sound: (au) => au && softTone(330, 0.6), fx: { kind: 'heart', x: psx, y: 1.2, z: psz } })
    const PG_LABEL = { trdelnik: 'wait for a trdelnik', klobasa: 'eat a klobasa in a roll', medovina: 'sip hot medovina', toys: 'look over the wooden toys', glass: 'hold a Bohemian glass ornament to the light' } as const
    pg.stalls.forEach((st, i) => {
      const [bx2, bz2] = localToWorld(st.x, st.z, st.rotY, 0, 1.6)
      const browse = st.kind === 'toys' || st.kind === 'glass'
      add({ id: `pg-stall-${i}`, kind: browse ? 'admire' : 'sip', x: bx2, z: bz2, tx: st.x, tz: st.z, label: PG_LABEL[st.kind], secs: 6, sound: tone([i % 2 ? 329.63 : 261.63, 392]), fx: { kind: st.kind === 'medovina' || st.kind === 'klobasa' || st.kind === 'trdelnik' ? 'steam' : 'sparkle', x: bx2, y: 1.5, z: bz2 } })
    })
  }

  // ---- Vienna Rathausplatz (south-east): the Rathaus, the park tree, the skating trail, the choir, the carousel, the Riesenrad, the crib, the huts ----
  {
    const vn = LAYOUT.vienna
    const rh = vn.rathaus
    add({ id: 'vn-rathaus', kind: 'admire', x: rh.x - 3.2, z: rh.z + rh.depth / 2 + 6.8, tx: rh.x, tz: rh.z + rh.depth / 2, label: 'gaze up the Rathaus tower to the golden Rathausmann', secs: 9, sound: chord([392.0, 493.88, 587.33, 783.99]), fx: { kind: 'sparkle', x: rh.x - 3.2, y: 1.8, z: rh.z + rh.depth / 2 + 6.0 } })
    add({ id: 'vn-tree', kind: 'admire', x: vn.tree.x, z: vn.tree.z + 3.6, tx: vn.tree.x, tz: vn.tree.z, label: 'look up at the Rathauspark tree', secs: 8, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: vn.tree.x, y: 1.8, z: vn.tree.z + 2.4 } })
    // watching the skaters from the lawn inside the trail's loop and from the north walk
    add({ id: 'vn-trail-in', kind: 'watch', x: vn.tree.x - 3.6, z: vn.tree.z + 0.4, tx: vn.tree.x - 7.4, tz: vn.tree.z + 1.8, label: 'watch the skaters wind round the park', secs: 8, sound: chord([440, 659.25]), fx: { kind: 'snow', x: vn.tree.x - 3.6, y: 0.5, z: vn.tree.z + 0.4 } })
    add({ id: 'vn-trail-out', kind: 'watch', x: vn.tree.x + 3.0, z: 62.1, tx: vn.tree.x + 3.0, tz: vn.tree.z - 5.6, label: 'cheer on the skaters from the north walk', secs: 7, sound: tone([392, 523.25]), fx: { kind: 'snow', x: vn.tree.x + 3.0, y: 0.5, z: 62.1 } })
    const ch = vn.choir
    const [chx, chz] = localToWorld(ch.x, ch.z, ch.rotY, 1.2, 3.2)
    add({ id: 'vn-choir', kind: 'watch', x: chx, z: chz, tx: ch.x, tz: ch.z, label: "listen to the Vienna Children's Choir", secs: 10, sound: chord([523.25, 659.25, 783.99]), fx: { kind: 'sparkle', x: chx, y: 1.8, z: chz } })
    const [chx2, chz2] = localToWorld(ch.x, ch.z, ch.rotY, -1.2, 3.2)
    add({ id: 'vn-choir-2', kind: 'watch', x: chx2, z: chz2, tx: ch.x, tz: ch.z, label: 'hum along with the choir', secs: 9, sound: chord([392.0, 523.25, 659.25]), fx: { kind: 'heart', x: chx2, y: 1.8, z: chz2 } })
    const [cax, caz] = localToWorld(vn.crib.x, vn.crib.z, vn.crib.rotY, 0, 2.4)
    add({ id: 'vn-crib', kind: 'wish', x: cax, z: caz, tx: vn.crib.x, tz: vn.crib.z, label: 'peek at the Krippe', secs: 7, sound: chord([523.25, 659.25, 783.99]), fx: { kind: 'sparkle', x: vn.crib.x, y: 1.1, z: vn.crib.z } })
    const cr = vn.carousel
    add({ id: 'vn-carousel', kind: 'play', x: cr.x + 3.7, z: cr.z + 1.2, tx: cr.x, tz: cr.z, label: 'wave at the children on the carousel', secs: 8, sound: tone([392, 523.25, 659.25]), fx: { kind: 'sparkle', x: cr.x + 3.4, y: 1.5, z: cr.z + 1.2 } })
    add({ id: 'vn-carousel-2', kind: 'watch', x: cr.x - 1.0, z: cr.z - 4.1, tx: cr.x, tz: cr.z, label: 'watch the horses go round', secs: 8, sound: tone([329.63, 440]), fx: { kind: 'sparkle', x: cr.x - 1.0, y: 1.5, z: cr.z - 3.4 } })
    const rr = vn.riesenrad
    add({ id: 'vn-riesenrad', kind: 'admire', x: rr.x - 4.4, z: rr.z - 3.0, tx: rr.x, tz: rr.z, label: 'watch the Riesenrad turn against the night', secs: 9, sound: chord([329.63, 493.88, 659.25]), fx: { kind: 'sparkle', x: rr.x - 4.4, y: 1.8, z: rr.z - 3.0 } })
    const VN_LABEL = { punsch: 'sip a hot Punsch', kaesekrainer: 'eat a Kaesekrainer in a roll', maroni: 'warm hands on a cone of Maroni', lebkuchen: 'pick out a gingerbread heart', glass: 'hold a glass bauble to the light', krippe: 'look over the carved crib figures' } as const
    vn.stalls.forEach((st, i) => {
      const [bx2, bz2] = localToWorld(st.x, st.z, st.rotY, 0, 1.6)
      const browse = st.kind === 'lebkuchen' || st.kind === 'glass' || st.kind === 'krippe'
      add({ id: `vn-stall-${i}`, kind: browse ? 'admire' : st.kind === 'maroni' ? 'warm' : 'sip', x: bx2, z: bz2, tx: st.x, tz: st.z, label: VN_LABEL[st.kind], secs: 6, sound: tone([i % 2 ? 329.63 : 261.63, 392]), fx: { kind: st.kind === 'punsch' || st.kind === 'kaesekrainer' || st.kind === 'maroni' ? 'steam' : 'sparkle', x: bx2, y: 1.5, z: bz2 } })
    })
  }

  // Riverside: watching the water from the footbridge, the skyline and the benches on the promenade
  {
    const { barge } = LAYOUT.river
    add({ id: 'river-barge-w', kind: 'watch', x: -1.6, z: -16.6, tx: -8, tz: barge.northZ, label: 'watch the lantern barge go by', secs: 10, sound: chord([392, 523.25]) })
    add({ id: 'river-barge-e', kind: 'wave', x: 1.6, z: -13.4, tx: 9, tz: barge.southZ, label: 'wave to the lantern barge', secs: 6, sound: chord([523.25, 659.25]) })
    add({ id: 'river-pagoda', kind: 'admire', x: 4.2, z: -25.4, tx: LAYOUT.pagoda.x, tz: LAYOUT.pagoda.z, label: 'admire the pagoda across the hedge', secs: 8, sound: tone([293.66, 440]) })
    const sc = LAYOUT.starCorner
    add({ id: 'star-telescope', kind: 'admire', x: sc.x - 1.27, z: sc.z - 0.28, tx: sc.x, tz: sc.z, label: 'look at the stars through the telescope', secs: 12, sound: chord([659.25, 987.77]), fx: { kind: 'sparkle', x: sc.x + 0.85, y: 2.3, z: sc.z + 0.2 } })
    add({ id: 'star-cocoa', kind: 'sip', x: sc.x - 1.6, z: sc.z + 1.35, tx: sc.x - 0.9, tz: sc.z + 0.85, label: 'sip cocoa from the thermos', secs: 8, sound: tone([261.63, 392]), fx: { kind: 'steam', x: sc.x - 1.6, y: 1.5, z: sc.z + 1.35 } })
    LAYOUT.north.benches.forEach((b, i) => {
      const [sx, sz] = localToWorld(b.x, b.z, b.rotY, 0, 0.08)
      const [ex, ez] = localToWorld(b.x, b.z, b.rotY, 0, 1.0)
      add({ id: `river-bench-${i}`, kind: 'sit', x: ex, z: ez, tx: b.x, tz: b.z, label: 'sit on the promenade', secs: 14, sound: tone([261.63]), seat: { x: sx, y: 0.44, z: sz, rotY: b.rotY } })
    })
  }

  // Christmas Grove: gazing at the great tree from every side, the toy train, the log benches, the fires, the huts and the letterbox
  {
    const gv = LAYOUT.grove
    const gaze = ['look all the way up to the star', 'pick out a favourite bauble', 'count the candles on the great tree', 'watch the lights breathe in the branches'] as const
    ;[5, 35, 58, 95, 125, 145, 190, 230, 312, 340].forEach((deg, i) => {
      const s = groveSpot(deg, 8.7)
      const b = groveSpot(deg, 6)
      add({ id: `gv-tree-${i}`, kind: 'admire', x: s.x, z: s.z, tx: gv.x, tz: gv.z, label: gaze[i % gaze.length] ?? gaze[0], secs: 14, sound: chord([523.25, 659.25, 783.99, 1046.5]), fx: { kind: 'sparkle', x: b.x, y: 2.2, z: b.z } })
    })
    ;[72, 165, 325].forEach((deg, i) => {
      const s = groveSpot(deg, 8.5)
      const b = groveSpot(deg, 6.4)
      add({ id: `gv-train-${i}`, kind: 'watch', x: s.x, z: s.z, tx: b.x, tz: b.z, label: 'watch the toy train go round', secs: 12, sound: chord([392, 523.25]), fx: { kind: 'steam', x: b.x, y: 1.2, z: b.z } })
    })
    gv.benches.forEach((b, i) => {
      const [sx, sz] = localToWorld(b.x, b.z, b.rotY, 0, 0.08)
      const [ex, ez] = localToWorld(b.x, b.z, b.rotY, 0, 1.0)
      add({ id: `gv-bench-${i}`, kind: 'sit', x: ex, z: ez, tx: b.x, tz: b.z, label: 'sit and look at the great tree', secs: 18, sound: tone([261.63]), seat: { x: sx, y: 0.44, z: sz, rotY: b.rotY } })
    })
    gv.fireBowls.forEach((f, i) => {
      for (const s of [-1, 1]) add({ id: `gv-fire-${i}${s < 0 ? 'a' : 'b'}`, kind: 'warm', x: f.x + s * 1.2, z: f.z - 0.5, tx: f.x, tz: f.z, label: 'warm up by the fire bowl', secs: 10, sound: tone([196, 261.63]), fx: { kind: 'ember', x: f.x, y: 1.1, z: f.z } })
    })
    gv.stalls.forEach((st, i) => {
      const [bx2, bz2] = localToWorld(st.x, st.z, st.rotY, i ? -0.9 : 0.9, 1.75)
      add({ id: `gv-stall-${i}`, kind: 'sip', x: bx2, z: bz2, tx: st.x, tz: st.z, label: i ? 'nibble a gingerbread heart' : 'drink a mug of hot punch', secs: 8, sound: tone([i ? 329.63 : 261.63, 392]), fx: { kind: i ? 'sparkle' : 'steam', x: bx2, y: 1.5, z: bz2 } })
    })
    const { letterbox: lb, snowmen } = gv
    add({ id: 'gv-letter', kind: 'post', x: lb.x, z: lb.z + 1.1, tx: lb.x, tz: lb.z, label: 'post a letter to Father Christmas', secs: 6, sound: chord([659.25, 783.99]), fx: { kind: 'heart', x: lb.x, y: 1.9, z: lb.z + 0.3 } })
    const sn = snowmen[0]
    if (sn) add({ id: 'gv-snowman', kind: 'play', x: sn.x - 1.5, z: sn.z, tx: sn.x, tz: sn.z, label: 'pat more snow onto the snowman', secs: 8, sound: tone([330]), fx: { kind: 'snow', x: sn.x - 0.4, y: 1.0, z: sn.z } })
    const { table: mz, tree: tt, pharmacy: rx } = LAYOUT.tallinn
    add({ id: 'tn-marzipan', kind: 'sip', x: mz.x + 1.0, z: mz.z - 0.9, tx: mz.x, tz: mz.z - 0.4, label: 'choose a marzipan figure', secs: 8, sound: tone([349.23, 440]), fx: { kind: 'sparkle', x: mz.x, y: 1.3, z: mz.z - 0.4 } })
    add({ id: 'tn-tree', kind: 'admire', x: tt.x + 1.9, z: tt.z + 0.3, tx: tt.x, tz: tt.z, label: 'admire the little tree from Tallinn', secs: 12, sound: chord([392, 493.88, 587.33]), fx: { kind: 'sparkle', x: tt.x + 0.9, y: 1.8, z: tt.z } })
    add({ id: 'tn-window', kind: 'watch', x: rx.x + 2.7, z: rx.z + 1.95, tx: rx.x + 1.6, tz: rx.z + 1.95, label: 'look in at the jars in the pharmacy window', secs: 10, sound: chord([329.63, 415.3]) })
  }

  return out
}

export const ACTIVITIES: readonly Activity[] = build()

/** Who is using which activity right now (NPC id), so two NPCs never share a bench or a brazier. */
export const occupied = new Map<string, string>()

/** Pick a free activity of one of `kinds` within `range` of (x, z), weighted toward the nearer ones. */
export function pickActivity(kinds: readonly ActivityKind[], x: number, z: number, range: number): Activity | null {
  const pool: { a: Activity; w: number }[] = []
  for (const a of ACTIVITIES) {
    if (!kinds.includes(a.kind) || occupied.has(a.id)) continue
    const d = Math.hypot(a.x - x, a.z - z)
    if (d > range || d < 1.5) continue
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
