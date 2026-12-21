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
export const INTERIORS: readonly InteriorDef[] = [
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
]

const BY_ID = new Map(INTERIORS.map((d) => [d.id, d]))

export const interiorDef = (id: string): InteriorDef | undefined => BY_ID.get(id)

/** A building's floor plan: centre, turn (a multiple of PI/2) and half sizes along its local x / z (local +z is the door side). */
export type Footprint = { x: number; z: number; rotY: number; hw: number; hd: number }

const footprints = new Map<string, Footprint>()

/** Each building registers its own floor plan when it mounts, so sizes live with the model and nowhere else. */
export function registerFootprint(id: string, x: number, z: number, rotY: number, W: number, D: number): () => void {
  footprints.set(id, { x, z, rotY, hw: W / 2, hd: D / 2 })
  return () => {
    footprints.delete(id)
  }
}

export const footprintOf = (id: string): Footprint | undefined => footprints.get(id)

/** True when the ground point (x, z) is on the floor of building `id` (grown by `pad` metres on every side). */
export function insideFootprint(id: string, x: number, z: number, pad = 0): boolean {
  const f = footprints.get(id)
  if (!f) return false
  const dx = x - f.x
  const dz = z - f.z
  const c = Math.cos(f.rotY)
  const s = Math.sin(f.rotY)
  const lx = dx * c - dz * s
  const lz = dx * s + dz * c
  return Math.abs(lx) < f.hw + pad && Math.abs(lz) < f.hd + pad
}

/** The building whose floor holds (x, z), or null when it is out in the open. `walledOnly` skips see-through halls (their people are visible from outside). */
export function interiorAt(x: number, z: number, pad = 0, walledOnly = false): string | null {
  for (const id of footprints.keys()) {
    if (walledOnly && BY_ID.get(id)?.seeThrough) continue
    if (insideFootprint(id, x, z, pad)) return id
  }
  return null
}

/** The enterable building nearest to (x, z) within `range` metres, or null. */
export function nearestInterior(x: number, z: number, range = 14): InteriorDef | null {
  let best: InteriorDef | null = null
  let bd = range * range
  for (const def of INTERIORS) {
    if (!def.enterable) continue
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
const ANNEX_AT: Record<string, [number, number]> = {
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
  const a = ANNEX_AT[id]
  const f = footprints.get(id)
  if (!a || !f) return { x: def.x, z: def.z }
  const c = Math.cos(f.rotY)
  const s = Math.sin(f.rotY)
  const k = 0.5
  return { x: def.x + (a[0] * c + a[1] * s) * k, z: def.z + (-a[0] * s + a[1] * c) * k }
}
