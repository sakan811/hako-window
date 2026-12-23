import { LAYOUT } from './layout'
import { interiorDef } from './interiors'

export type SectionId = 'strasbourg' | 'nuremberg' | 'river' | 'london' | 'hall' | 'tokyo' | 'prague' | 'vienna' | 'grove'

/** A rectangle on the XZ plane (metres). */
export interface Bounds {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
}

export interface SectionDef {
  readonly id: SectionId
  readonly name: string
  readonly subtitle: string
  /** Bounds on the XZ plane for NPC filtering, camera clamping, and the section plinth stage. */
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
  /** Outer strip (m) of the west and east edge that is only ground: the people, lights and props there belong to the neighbour, whose props are not mounted here. */
  readonly sideMargin?: number
  /** Camera start focus when stepping into this city. */
  readonly cx: number
  readonly cz: number
  /** Default orthographic zoom when dropping into this city. */
  readonly defaultZoom: number
  /** Minimum zoom allowed inside this city so it stays framed on its stage. */
  readonly minZoom: number
  /** Overview tile footprint on the Layer 0 hub plinth (centered inside LAYOUT.diorama). */
  readonly tile: {
    readonly x: number
    readonly z: number
    readonly w: number
    readonly d: number
    readonly colorKey: 'sage' | 'tangerine' | 'teaGreen' | 'beige' | 'clay'
  }
}

/**
 * The 9 lazy-loaded city / district rabbit holes of Hako Window.
 * Layer 0 shows the full DisplayCase with the lightweight OverviewHub and clickable tiles for each city;
 * Layer 1 mounts only the active city's code-split chunk and its NPCs on a tailored SectionStage plinth;
 * Layer 2 (inside a building) isolates that building's interior room on its round RoomStage table.
 */
export const SECTIONS: readonly SectionDef[] = [
  {
    id: 'strasbourg',
    name: 'Strasbourg',
    subtitle: 'Cathedral · Petite France · Alsace Chalets',
    minX: -43,
    maxX: 6,
    minZ: -88,
    maxZ: -41,
    cx: -23,
    cz: -65,
    defaultZoom: 13,
    minZoom: 11,
    tile: { x: -23, z: -62, w: 36, d: 40, colorKey: 'sage' },
  },
  {
    id: 'nuremberg',
    name: 'Nuremberg',
    subtitle: 'Hauptmarkt · Frauenkirche · Kaiserburg',
    minX: -6,
    maxX: 43,
    minZ: -88,
    maxZ: -41,
    cx: 22,
    cz: -62,
    defaultZoom: 14,
    minZoom: 11,
    tile: { x: 23, z: -62, w: 36, d: 40, colorKey: 'clay' },
  },
  {
    id: 'river',
    name: 'Riverside',
    subtitle: 'Tower Bridge · Lantern Barge · Far Bank',
    // the whole width of the case: its deck (3 m wider, scenery/SectionStage.tsx) ends exactly where the water does
    minX: -53,
    maxX: 53,
    minZ: -42,
    maxZ: -8.3, // short of the phone boxes and whoever uses them
    cx: 0,
    cz: -22,
    defaultZoom: 13,
    minZoom: 9,
    tile: { x: 0, z: -26, w: 84, d: 28, colorKey: 'beige' },
  },
  {
    id: 'london',
    name: 'London',
    subtitle: 'Elizabeth Tower · Eye · Ice Rink · Chalets',
    // wider than the walkable ground (x -40): the margin beyond the fence holds the domed hall, pines and corner lawn scenes
    minX: -55,
    maxX: -5,
    minZ: -15,
    maxZ: 44,
    cx: -33,
    cz: 6,
    defaultZoom: 13,
    minZoom: 10,
    tile: { x: -33, z: 11, w: 32, d: 42, colorKey: 'clay' },
  },
  {
    id: 'hall',
    name: 'Market Hall',
    subtitle: 'Promenade · Glass Hall · Big Tree',
    minX: -10, // room for the pair of firs on the market hall's flanks (x +-8.2)
    maxX: 10,
    sideMargin: 2,
    minZ: -15,
    maxZ: 42, // just past the old south fence; the strip behind it belongs to London and Tokyo
    cx: 0,
    cz: 14,
    defaultZoom: 18,
    minZoom: 12,
    tile: { x: 0, z: 11, w: 22, d: 42, colorKey: 'teaGreen' },
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    subtitle: 'Kaminarimon · Shrine · Izakaya Alley',
    minX: 5,
    maxX: 55, // the margin beyond the fence, as in London
    minZ: -15,
    maxZ: 44,
    cx: 24,
    cz: 12,
    defaultZoom: 14,
    minZoom: 10,
    tile: { x: 33, z: 11, w: 32, d: 42, colorKey: 'tangerine' },
  },
  {
    id: 'prague',
    name: 'Prague',
    subtitle: 'Old Town Square · Tyn Church · Clock Tower',
    minX: -43,
    maxX: 6,
    minZ: 41,
    maxZ: 91,
    cx: -23,
    cz: 63,
    defaultZoom: 13,
    minZoom: 11,
    tile: { x: -23, z: 64, w: 36, d: 42, colorKey: 'beige' },
  },
  {
    id: 'vienna',
    name: 'Vienna',
    subtitle: 'Rathausplatz · Ice Trail · Riesenrad',
    minX: -6,
    maxX: 43,
    minZ: 41,
    maxZ: 91,
    cx: 22,
    cz: 66,
    defaultZoom: 14,
    minZoom: 11,
    tile: { x: 23, z: 64, w: 36, d: 42, colorKey: 'sage' },
  },
  {
    id: 'grove',
    name: 'Christmas Grove',
    subtitle: 'The Great Tree · Toy Train · Carols',
    minX: -30,
    maxX: 30,
    minZ: 90.5,
    maxZ: 126,
    // up and left of the tree's foot, so the whole tree fits the opening view
    cx: -5,
    cz: 102,
    defaultZoom: 20,
    minZoom: 11,
    tile: { x: 0, z: 110, w: 60, d: 30, colorKey: 'teaGreen' },
  },
] as const

const BY_ID = new Map<string, SectionDef>(SECTIONS.map((s) => [s.id, s]))

export const sectionDef = (id: string): SectionDef | undefined => BY_ID.get(id)

/** True when the person, light or effect at world (x, z) shows in section `id` (optionally expanded by `pad` metres). Leaves out its `sideMargin`. */
export function inSection(id: string, x: number, z: number, pad = 0): boolean {
  const s = BY_ID.get(id)
  if (!s) return false
  const m = s.sideMargin ?? 0
  return inBounds(s, x, z, pad) && x >= s.minX + m - pad && x <= s.maxX - m + pad
}

/**
 * True when a person or effect at (x, z) is drawn in section `id`. The footbridge and the promenade are drawn by the river
 * section alone, so nobody shows there in its neighbours, whose bounds reach a little over it.
 */
export function showsIn(id: string, x: number, z: number, pad = 0): boolean {
  if (id !== 'river' && z > LAYOUT.north.sectionZ + pad && z < LAYOUT.north.waterZ[1] - pad) return false
  return inSection(id, x, z, pad)
}

/** True when (x, z) lies inside `b` (grown by `pad` metres), or when there are no bounds at all (the whole map). */
export const inBounds = (b: Bounds | undefined, x: number, z: number, pad = 0): boolean =>
  !b || (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad)

/** The part of [a, b] inside [lo, hi], or null when nothing is left. */
export function clipSpan(a: number, b: number, lo: number, hi: number): [number, number] | null {
  const from = Math.max(a, lo)
  const to = Math.min(b, hi)
  return to > from ? [from, to] : null
}

const HALL_HW = LAYOUT.hallway.halfWidth

/** Determine which city / section owns a world point (x, z). */
export function sectionAt(x: number, z: number): SectionId {
  if (z < LAYOUT.north.sectionZ) return x < 0 ? 'strasbourg' : 'nuremberg'
  if (z > LAYOUT.grove.minZ - 0.4) return 'grove'
  if (z > LAYOUT.south.sectionZ) return x < 0 ? 'prague' : 'vienna'
  if (z < LAYOUT.north.waterZ[1]) return 'river'
  if (x < -HALL_HW) return 'london'
  if (x > HALL_HW) return 'tokyo'
  return 'hall'
}

/** Determine which city / section contains a given building interior id. */
export function sectionForInterior(interiorId: string): SectionId {
  const def = interiorDef(interiorId)
  if (!def) return 'hall'
  return sectionAt(def.x, def.z)
}
