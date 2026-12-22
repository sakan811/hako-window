import { LAYOUT } from './layout'

/** What a building's inside feels like: drives the warm interior light and the room audio (fx/WarmLights, fx/AmbientAudio). */
export type InteriorKind = 'hearth' | 'tavern' | 'shop' | 'hall'

export interface InteriorDef {
  id: string
  kind: InteriorKind
  /** shown on the loading card and the HUD */
  name: string
  x: number
  z: number
  /** the rabbit hole: only enterable buildings can be gone into; the glass market hall is one too, but you can still see into it from outside */
  enterable: boolean
  /** a glass or open-fronted hall: from outside you can see in, so people on its floor stay clickable and the pick box yields to them */
  seeThrough?: boolean
  /** camera zoom when you drop in (default ROOM_ZOOM); a wide room asks for less */
  roomZoom?: number
}

/** Every building with an inside. Enterable ones are rabbit holes: click one (or press I near it) to go in. */
export const INTERIORS = [
  { id: 'pub', kind: 'tavern', name: 'the Pub', x: LAYOUT.pub.x, z: LAYOUT.pub.z, enterable: true, roomZoom: 64 },
  { id: 'konbini', kind: 'shop', name: 'the Konbini', x: LAYOUT.konbini.x, z: LAYOUT.konbini.z, enterable: true, roomZoom: 64 },
  { id: 'christmasHouse', kind: 'hearth', name: 'the Christmas Cottage', x: LAYOUT.christmasHouse.x, z: LAYOUT.christmasHouse.z, enterable: true, roomZoom: 56 },
  { id: 'warmingHut', kind: 'hearth', name: 'the Warming Hut', x: LAYOUT.warmingHut.x, z: LAYOUT.warmingHut.z, enterable: true, roomZoom: 68 },
  { id: 'flagshipIzakaya', kind: 'tavern', name: 'the Izakaya', x: LAYOUT.flagshipIzakaya.x, z: LAYOUT.flagshipIzakaya.z, enterable: true, roomZoom: 64 },
  { id: 'cocoaHut', kind: 'hearth', name: 'the Cocoa Cabin', x: LAYOUT.cocoaHut.x, z: LAYOUT.cocoaHut.z, enterable: true },
  { id: 'doubleDecker', kind: 'tavern', name: 'the Double-decker Café', x: LAYOUT.doubleDecker.x, z: LAYOUT.doubleDecker.z, enterable: true, roomZoom: 64 },
  { id: 'marketHall', kind: 'hall', name: 'the Market Hall', x: LAYOUT.marketHall.x, z: LAYOUT.marketHall.z, enterable: true, seeThrough: true, roomZoom: 50 },
  { id: 'shrine', kind: 'hall', name: 'the Shrine', x: LAYOUT.shrine.x, z: LAYOUT.shrine.z, enterable: true, roomZoom: 64 },
  { id: 'teaPavilion', kind: 'hearth', name: 'the Tea Pavilion', x: LAYOUT.teaPavilion.x, z: LAYOUT.teaPavilion.z, enterable: true, roomZoom: 66 },
  { id: 'strasbourgCathedral', kind: 'hall', name: 'Strasbourg Cathedral', x: LAYOUT.strasbourg.cathedral.x, z: LAYOUT.strasbourg.cathedral.z, enterable: true, roomZoom: 54 },
  { id: 'nurembergFrauenkirche', kind: 'hall', name: 'the Frauenkirche', x: LAYOUT.nuremberg.frauenkirche.x, z: LAYOUT.nuremberg.frauenkirche.z, enterable: true, roomZoom: 56 },
  { id: 'pragueTownHall', kind: 'hall', name: 'Old Town Hall', x: LAYOUT.prague.townHall.x, z: LAYOUT.prague.townHall.z, enterable: true, roomZoom: 56 },
  { id: 'viennaRathaus', kind: 'hall', name: 'the Rathaus', x: LAYOUT.vienna.rathaus.x, z: LAYOUT.vienna.rathaus.z, enterable: true, roomZoom: 52 },
] as const satisfies readonly InteriorDef[]

/** Every interior id, typed: a typo in a `registerFootprint` / `Enterable` / `InteriorDoor` id fails the typecheck. */
export type InteriorId = (typeof INTERIORS)[number]['id']

const BY_ID = new Map<string, InteriorDef>(INTERIORS.map((d) => [d.id, d]))

export const interiorDef = (id: string): InteriorDef | undefined => BY_ID.get(id)

/** A building's floor plan: centre, turn (a multiple of PI/2) and half sizes along its local x / z (local +z is the door side). */
export type Footprint = { x: number; z: number; rotY: number; hw: number; hd: number }

/** A box in a building's local frame (x / z in metres, same frame as `AnnexRoom`): extra floor that exists only while you are inside. */
export type AnnexRect = { x0: number; x1: number; z0: number; z1: number }

/**
 * The floor of each building's annex rooms (and bespoke rooms that replace the outside), mirroring the `AnnexRoom` boxes in props/*Annex*.tsx
 * and props/*Room*.tsx. Annex content is mounted only while you are inside, so these count as indoors only then (`insideFootprint(..., true)`).
 */
const ANNEX_RECTS: Record<InteriorId, readonly AnnexRect[]> = {
  pub: [{ x0: -9.2, x1: -4.15, z0: -3, z1: 3 }],
  konbini: [{ x0: -9.2, x1: -4.15, z0: -3, z1: 3 }],
  flagshipIzakaya: [{ x0: -8.3, x1: -3.95, z0: -2.2, z1: 2.2 }],
  warmingHut: [{ x0: 2.55, x1: 7.2, z0: -2, z1: 2 }],
  teaPavilion: [{ x0: -7.4, x1: -2.65, z0: -2.5, z1: 2.5 }],
  cocoaHut: [{ x0: 2.15, x1: 6.5, z0: -1.9, z1: 1.9 }],
  christmasHouse: [{ x0: 5.15, x1: 9, z0: -3.9, z1: 3.9 }],
  doubleDecker: [{ x0: -4.5, x1: 4.5, z0: 1.25, z1: 5.6 }],
  marketHall: [{ x0: -7, x1: 7, z0: 3, z1: 8.4 }],
  shrine: [
    { x0: -2.6, x1: 2.6, z0: -2.4, z1: 2.4 },
    { x0: 2.6, x1: 7.6, z0: -2.6, z1: 2.6 },
  ],
  strasbourgCathedral: [
    { x0: -4.2, x1: 4.2, z0: -3.6, z1: 3.6 },
    { x0: 4.2, x1: 8.6, z0: -2.8, z1: 2.8 },
  ],
  nurembergFrauenkirche: [
    { x0: -4.4, x1: 4.4, z0: -3.4, z1: 3.4 },
    { x0: 4.4, x1: 8.4, z0: -2.8, z1: 2.8 },
  ],
  pragueTownHall: [
    { x0: -4.5, x1: 4.5, z0: -3, z1: 3 },
    { x0: 4.5, x1: 9, z0: -3, z1: 3 },
  ],
  viennaRathaus: [
    { x0: -5.4, x1: 4.6, z0: -3.1, z1: 3.1 },
    { x0: 4.6, x1: 9.8, z0: -3.1, z1: 3.1 },
  ],
}

type Registered = Footprint & { annex: readonly AnnexRect[] }
const footprints = new Map<string, Registered>()

/** Each building registers its own floor plan when it mounts, so sizes live with the model and nowhere else. `annex` defaults to the building's `ANNEX_RECTS`. */
export function registerFootprint(
  id: InteriorId,
  x: number,
  z: number,
  rotY: number,
  W: number,
  D: number,
  annex: readonly AnnexRect[] = ANNEX_RECTS[id],
): () => void {
  footprints.set(id, { x, z, rotY, hw: W / 2, hd: D / 2, annex })
  return () => {
    footprints.delete(id)
  }
}

export const footprintOf = (id: string): Footprint | undefined => footprints.get(id)

/** True when the ground point (x, z) is on the floor of building `id` (grown by `pad` metres on every side). With `annex` the annex rooms count too (only meaningful while you are inside, when they are mounted). */
export function insideFootprint(id: string, x: number, z: number, pad = 0, annex = false): boolean {
  const f = footprints.get(id)
  if (!f) return false
  const dx = x - f.x
  const dz = z - f.z
  const c = Math.cos(f.rotY)
  const s = Math.sin(f.rotY)
  const lx = dx * c - dz * s
  const lz = dx * s + dz * c
  if (Math.abs(lx) < f.hw + pad && Math.abs(lz) < f.hd + pad) return true
  if (!annex) return false
  return f.annex.some((r) => lx > r.x0 - pad && lx < r.x1 + pad && lz > r.z0 - pad && lz < r.z1 + pad)
}

/** The building whose floor holds (x, z), or null when it is out in the open. `walledOnly` skips see-through halls (their people are visible from outside). */
export function interiorAt(x: number, z: number, pad = 0, walledOnly = false): string | null {
  for (const id of footprints.keys()) {
    if (walledOnly && BY_ID.get(id)?.seeThrough) continue
    if (insideFootprint(id, x, z, pad)) return id
  }
  return null
}

/** The enterable building nearest to (x, z) within `range` metres that passes `ok`, or null. */
export function nearestInterior(x: number, z: number, ok: (id: string) => boolean = () => true, range = 14): InteriorDef | null {
  let best: InteriorDef | null = null
  let bd = range * range
  for (const def of INTERIORS) {
    if (!def.enterable || !ok(def.id)) continue
    const d = (def.x - x) ** 2 + (def.z - z) ** 2
    if (d < bd) {
      bd = d
      best = def
    }
  }
  return best
}

/** World point a few metres in front of a building's door (where you stand when you step back out). */
export function doorFront(id: string, out = 3): { x: number; z: number } | null {
  const f = footprints.get(id)
  if (!f) return null
  const d = f.hd + out
  // local (0, d) turned by rotY: x = sin, z = cos (matches parts.ts localToWorld)
  return { x: f.x + Math.sin(f.rotY) * d, z: f.z + Math.cos(f.rotY) * d }
}

/** Where each building's annex lies, as a local-frame centre (building-local x / z): the camera drops in a little toward it so the extra room is on screen at once. */
const ANNEX_AT: Record<InteriorId, [number, number]> = {
  pub: [-6.7, 0],
  konbini: [-6.7, 0],
  flagshipIzakaya: [-6.1, 0],
  warmingHut: [4.9, 0],
  teaPavilion: [-5, 0],
  cocoaHut: [4.3, 0],
  christmasHouse: [7.1, 0],
  doubleDecker: [0, 3.4],
  marketHall: [0, 5.7],
  shrine: [5.1, 0],
  strasbourgCathedral: [6.4, 0],
  nurembergFrauenkirche: [6.4, 0],
  pragueTownHall: [6.75, 0],
  viennaRathaus: [7.2, 0],
}

/** The ground point the camera frames when you step into building `id`: midpoint between main room and its annex. */
export function roomFocus(id: string): { x: number; z: number } | undefined {
  const def = BY_ID.get(id)
  if (!def) return undefined
  const a = (ANNEX_AT as Record<string, [number, number] | undefined>)[id]
  const f = footprints.get(id)
  if (!a && import.meta.env.DEV) console.warn(`roomFocus: no ANNEX_AT entry for "${id}", framing the building centre`)
  if (!a || !f) return { x: def.x, z: def.z }
  const c = Math.cos(f.rotY)
  const s = Math.sin(f.rotY)
  const k = 0.5
  return { x: def.x + (a[0] * c + a[1] * s) * k, z: def.z + (-a[0] * s + a[1] * c) * k }
}
