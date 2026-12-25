import { LAYOUT } from './layout'
import { P } from './palette'

/**
 * Every fake warm light on the map, in one list. Each source can be drawn two ways:
 * - `pool`: a soft additive disc on the ground (scenery/LightPools.tsx),
 * - `wash`: a point light in the pencil surface pass, tinting walls, stalls and faces in reach (fx/WarmLights.tsx).
 * Add a new lamp, stall or room here once and both pick it up.
 */
export interface LightSource {
  x: number
  z: number
  color: string
  /** `x` / `z` move the disc off the source (in front of a counter, say); default: right under it */
  pool?: { r: number; strength: number; x?: number; z?: number }
  /** `x` / `z` as for the pool; `y` is the height of the lamp; the wash falls off as (1 - d / r)^2 */
  wash?: { y: number; r: number; strength: number; x?: number; z?: number }
  /** matching interior id (core/interiors.ts): boosted while you are zoomed into that room */
  interiorId?: string
}

type Spot = { x: number; z: number }
type Facing = Spot & { rotY: number }

/** Victorian lamp heads (scenery/Lamps.tsx, LANTERN_Y 2.95). */
const lamps = (list: readonly Spot[], r = 3.0, strength = 0.22): LightSource[] =>
  list.map(({ x, z }) => ({ x, z, color: P.warmLight, pool: { r, strength }, wash: { y: 2.95, r: 5.2, strength: 1 } }))

/** Something with a lit front on its local +z: the pool lies `poolOut` metres out, the wash `washOut`. */
const front = (s: Facing, color: string, poolOut: number, pool: { r: number; strength: number }, washOut: number, wash: { y: number; r: number; strength: number }): LightSource => {
  const sx = Math.sin(s.rotY)
  const cz = Math.cos(s.rotY)
  return {
    x: s.x,
    z: s.z,
    color,
    pool: { ...pool, x: s.x + sx * poolOut, z: s.z + cz * poolOut },
    wash: { ...wash, x: s.x + sx * washOut, z: s.z + cz * washOut },
  }
}

const stalls = (list: readonly Facing[]): LightSource[] =>
  list.map((s) => front(s, P.warmLight, 1.5, { r: 2.4, strength: 0.18 }, 1.3, { y: 2.0, r: 3.6, strength: 0.85 }))

/** A decorated tree: a wide gold pool and a gold wash. */
const tree = (t: Spot, poolR: number, strength: number, y: number, washR: number, washStrength = 0.8): LightSource => ({
  x: t.x,
  z: t.z,
  color: P.goldLight,
  pool: { r: poolR, strength },
  wash: { y, r: washR, strength: washStrength },
})

/** One spot with its pool and wash in the same place. */
const at = (x: number, z: number, color: string, pool: { r: number; strength: number } | undefined, wash: { y: number; r: number; strength: number } | undefined): LightSource => ({
  x,
  z,
  color,
  ...(pool && { pool }),
  ...(wash && { wash }),
})

/** The pendant of a walk-in room: washes the walls that face it. */
const room = (interiorId: string, b: Spot, y: number, r: number, color: string, strength: number, pool?: LightSource['pool']): LightSource => ({
  x: b.x,
  z: b.z,
  color,
  wash: { y, r, strength },
  interiorId,
  ...(pool && { pool }),
})

function build(): LightSource[] {
  const L = LAYOUT
  const { strasbourg: SB, nuremberg: NB, prague: PG, vienna: VN, grove: GV, lawnScenes: K } = L
  const tun = L.illuminationTunnel
  // corner lawn scenes (props/LawnScenes.tsx, scaled 1.4 about their anchor): a light at each lantern
  const lawn = (k: Spot, dx: number, dz: number, color: string = P.warmLight) =>
    at(k.x + 1.4 * dx, k.z + 1.4 * dz, color, { r: 3.0, strength: 0.3 }, { y: 1.3, r: 3.0, strength: 0.8 })

  return [
    // ---- London, hall and Tokyo ----
    ...lamps(L.riversideLamps),
    ...lamps(L.hallwayLamps, 3.2, 0.24),
    ...lamps(L.streetLamps),
    ...L.pathLanterns.map((l) => at(l.x, l.z, P.warmLight, { r: 2.1, strength: 0.22 }, { y: 1.1, r: 3.0, strength: 0.9 })),
    ...L.stoneLanterns.map((l) => at(l.x, l.z, P.warmLight, { r: 2.3, strength: 0.2 }, { y: 1.1, r: 3.0, strength: 0.8 })),
    ...stalls(L.marketStalls),
    ...L.yatai.flatMap((y) => {
      const f = front(y, P.ember, 1.4, { r: 2.3, strength: 0.19 }, 1.2, { y: 2.0, r: 3.4, strength: 0.9 })
      return splitWash(f, P.tangerine)
    }),
    ...L.izakayas.flatMap((iz) => {
      const f = front(iz, P.ember, 1.6, { r: 2.6, strength: 0.2 }, 1.5, { y: 2.1, r: 3.6, strength: 0.9 })
      return splitWash(f, P.tangerine)
    }),
    // chochin runs over the Nakamise lane: two sources per run, at the thirds
    ...L.lanternRuns.flatMap(([a, b]) =>
      a && b
        ? [1 / 3, 2 / 3].map((t) => at(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, P.tangerine, undefined, { y: a.y - 0.5, r: 4.4, strength: 1 }))
        : [],
    ),
    tree(L.bigTree, 5.4, 0.22, 3.0, 7.0),
    tree(L.lightTree, 4.0, 0.2, 3.0, 6.0, 0.75),
    at(L.kaminarimon.x, L.kaminarimon.z, P.tangerine, undefined, { y: 2.6, r: 4.0, strength: 0.8 }),
    ...[0, 1, 2].map((i) => at(tun.x0 + ((i + 0.5) / 3) * (tun.x1 - tun.x0), tun.z, P.goldLight, undefined, { y: 2.6, r: 4.6, strength: 0.7 })),
    at(L.shrine.x, L.shrine.z + 2.4, P.warmLight, { r: 3.8, strength: 0.22 }, { y: 2.2, r: 4.2, strength: 0.8 }),
    room('cocoaHut', { x: L.cocoaHut.x, z: L.cocoaHut.z + 0.3 }, 1.9, 3.6, P.warmLight, 0.9, { x: L.cocoaHut.x, z: L.cocoaHut.z + 2.8, r: 3.0, strength: 0.24 }),
    room('warmingHut', L.warmingHut, 1.8, 3.8, P.ember, 0.85, { x: L.warmingHut.x, z: L.warmingHut.z + 2.0, r: 2.8, strength: 0.22 }),
    room('pub', L.pub, 2.1, 4.8, P.warmLight, 0.85, { x: L.pub.x + 3.2, z: L.pub.z, r: 3.6, strength: 0.24 }),
    room('konbini', L.konbini, 2.3, 4.6, P.coolLight, 0.75, { x: L.konbini.x, z: L.konbini.z + 2.8, r: 3.6, strength: 0.2 }),
    room('christmasHouse', L.christmasHouse, 2.0, 5.2, P.warmLight, 0.8),
    room('flagshipIzakaya', L.flagshipIzakaya, 2.0, 4.6, P.tangerine, 0.9),
    room('doubleDecker', L.doubleDecker, 2.2, 4.4, P.warmLight, 0.85),
    room('marketHall', L.marketHall, 3.0, 7.2, P.warmLight, 0.75),
    room('teaPavilion', L.teaPavilion, 2.0, 4.4, P.warmLight, 0.85),
    room('shrine', L.shrine, 2.2, 4.6, P.warmLight, 0.8),
    // open fires and braziers: low and ember-coloured
    at(L.firePit.x, L.firePit.z, P.ember, undefined, { y: 0.7, r: 4.0, strength: 1.0 }),
    at(L.brazierCart.x, L.brazierCart.z + 0.6, P.ember, undefined, { y: 1.2, r: 3.0, strength: 0.9 }),
    at(L.chestnutCart.x, L.chestnutCart.z + 0.6, P.ember, undefined, { y: 1.2, r: 3.0, strength: 0.9 }),
    at(L.pockets.chestnutRoaster.x, L.pockets.chestnutRoaster.z + 0.4, P.ember, { r: 2.2, strength: 0.18 }, { y: 1.0, r: 2.8, strength: 0.8 }),
    at(L.imagawayakiCart.x + 0.8, L.imagawayakiCart.z, P.warmLight, undefined, { y: 1.4, r: 3.0, strength: 0.8 }),
    lawn(K.picnic, -1.3, 1.2),
    lawn(K.picnic, 1.6, -0.9),
    lawn(K.sledges, 2.6, 0.8),
    lawn(K.jizo, -2.0, 0.5),
    lawn(K.jizo, 2.0, 0.5),
    lawn(K.jizo, -1.9, 1.7, P.ember),
    lawn(K.teaCorner, -2.6, 0.6),
    // the dim lantern on the stargazers' crate
    at(L.starCorner.x - 0.7, L.starCorner.z + 0.8, P.warmLight, { r: 1.8, strength: 0.14 }, { y: 0.8, r: 2.4, strength: 0.5 }),

    // ---- Strasbourg: the stalls round the giant tree, the tree itself, the oven cart, the cathedral forecourt and the crib ----
    ...lamps(SB.lamps),
    ...stalls(SB.stalls),
    tree(SB.tree, 7.5, 0.24, 4.0, 9.0),
    at(SB.ovenCart.x, SB.ovenCart.z + 1.8, P.ember, { r: 2.6, strength: 0.2 }, { y: 1.3, r: 3.2, strength: 0.9 }),
    at(SB.cathedral.x, SB.cathedral.z + 6.2, P.warmLight, { r: 4.2, strength: 0.2 }, { y: 2.6, r: 5.0, strength: 0.7 }),
    at(SB.crib.x, SB.crib.z + 1.6, P.goldLight, { r: 2.4, strength: 0.22 }, { y: 1.4, r: 3.0, strength: 0.8 }),
    room('strasbourgCathedral', SB.cathedral, 3.0, 6.4, P.warmLight, 0.8),

    // ---- Nuremberg: the striped stalls, the fountain, the church front, the castle foot and the grill ----
    ...lamps(NB.lamps),
    ...stalls(NB.stalls),
    tree(NB.fountain, 5.0, 0.24, 2.6, 6.0, 0.7),
    at(NB.frauenkirche.x, NB.frauenkirche.z + 8.2, P.warmLight, { r: 4.4, strength: 0.2 }, { y: 2.6, r: 5.4, strength: 0.7 }),
    at(NB.kaiserburg.x, NB.kaiserburg.z + 5.2, P.warmLight, { r: 4.2, strength: 0.18 }, { y: 2.0, r: 5.0, strength: 0.7 }),
    at(NB.grill.x, NB.grill.z + 1.8, P.ember, { r: 2.6, strength: 0.2 }, { y: 1.3, r: 3.2, strength: 0.9 }),
    room('nurembergFrauenkirche', NB.frauenkirche, 3.0, 6.4, P.warmLight, 0.8),

    // ---- South: the boulevard and main street, then Prague's stalls, tree, monument, church, Old Town Hall front and crib ----
    ...lamps(L.south.lamps, 3.0, 0.2),
    ...lamps(PG.lamps),
    ...stalls(PG.stalls),
    tree(PG.tree, 5.0, 0.24, 3.4, 7.0),
    at(PG.hus.x, PG.hus.z, P.warmLight, { r: 4.4, strength: 0.2 }, { y: 2.2, r: 5.0, strength: 0.6 }),
    at(PG.tynChurch.x, PG.tynChurch.z + 5.6, P.warmLight, { r: 4.2, strength: 0.2 }, { y: 2.6, r: 5.0, strength: 0.7 }),
    at(PG.townHall.x - 2.5, PG.townHall.z + 6.4, P.warmLight, { r: 4.2, strength: 0.2 }, { y: 2.6, r: 5.0, strength: 0.7 }),
    at(PG.crib.x + 1.6, PG.crib.z, P.goldLight, { r: 2.4, strength: 0.22 }, { y: 1.4, r: 3.0, strength: 0.8 }),
    room('pragueTownHall', PG.townHall, 2.8, 6.4, P.warmLight, 0.8),

    // ---- Vienna: the huts, the park tree, the Rathaus front, the choir stage, the crib, the carousel and the wheel ----
    ...lamps(VN.lamps),
    ...stalls(VN.stalls),
    tree(VN.tree, 4.6, 0.24, 3.2, 6.6),
    at(VN.rathaus.x, VN.rathaus.z + 6.0, P.warmLight, { r: 5.2, strength: 0.2 }, { y: 2.8, r: 5.6, strength: 0.7 }),
    at(VN.rathaus.x - 4.5, VN.rathaus.z + 5.6, P.warmLight, { r: 3.6, strength: 0.18 }, undefined),
    at(VN.choir.x + 2.6, VN.choir.z, P.goldLight, { r: 3.0, strength: 0.22 }, { y: 1.8, r: 3.8, strength: 0.8 }),
    at(VN.crib.x + 1.6, VN.crib.z, P.goldLight, { r: 2.4, strength: 0.22 }, { y: 1.4, r: 3.0, strength: 0.8 }),
    at(VN.carousel.x, VN.carousel.z, P.warmLight, { r: 3.6, strength: 0.2 }, { y: 2.2, r: 4.6, strength: 0.8 }),
    at(VN.riesenrad.x + 1.4, VN.riesenrad.z, P.coolLight, { r: 4.2, strength: 0.16 }, { y: 2.4, r: 4.6, strength: 0.5 }),
    room('viennaRathaus', VN.rathaus, 2.8, 6.8, P.warmLight, 0.8),

    // ---- the Christmas Grove: the lamp ring, the huts, the fire bowls, the singers and the great tree ----
    ...lamps(GV.lamps),
    ...stalls(GV.stalls),
    tree(GV, 11, 0.26, 7.5, 13),
    ...GV.fireBowls.map((f) => at(f.x, f.z, P.ember, { r: 3.0, strength: 0.24 }, { y: 1.0, r: 4.0, strength: 1.0 })),
    at(GV.podium.x + 2.2, GV.podium.z, P.goldLight, { r: 3.0, strength: 0.22 }, { y: 1.8, r: 3.8, strength: 0.8 }),
    at(L.tallinn.table.x + 0.4, L.tallinn.pharmacy.z - 0.8, P.warmLight, { r: 3.4, strength: 0.22 }, { y: 1.8, r: 4.4, strength: 0.8 }),
    tree(L.tallinn.tree, 2.4, 0.2, 2.0, 3.4),
  ]
}

/** Two sources out of one, so the ground pool and the surface wash can have different colours. */
function splitWash(s: LightSource, washColor: string): LightSource[] {
  const { pool, wash, ...rest } = s
  return [
    { ...rest, ...(pool && { pool }) },
    { ...rest, color: washColor, ...(wash && { wash }) },
  ]
}

export const LIGHT_SOURCES: readonly LightSource[] = build()
