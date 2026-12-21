import { LAYOUT } from './layout'
import { interiorDef } from './interiors'

export type SectionId = 'strasbourg' | 'nuremberg' | 'london' | 'hall' | 'tokyo' | 'prague' | 'vienna'

export interface SectionDef {
  readonly id: SectionId
  readonly name: string
  readonly subtitle: string
  /** Bounds on the XZ plane for NPC filtering, camera clamping, and the section plinth stage. */
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
  /** Camera start focus when stepping into this city. */
  readonly cx: number
  readonly cz: number
  /** Default orthographic zoom when dropping into this city. */
  readonly defaultZoom: number
  /** Minimum zoom allowed inside this city so it stays framed on its stage. */
  readonly minZoom: number
  /** Whether the city renders the full diorama display case instead of a SectionStage table. */
  readonly usesDioramaCase?: boolean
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
 * The 7 lazy-loaded city / district rabbit holes of Hako Window.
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
    cx: -21,
    cz: -62,
    defaultZoom: 18,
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
    defaultZoom: 18,
    minZoom: 11,
    tile: { x: 23, z: -62, w: 36, d: 40, colorKey: 'clay' },
  },
  {
    id: 'london',
    name: 'London',
    subtitle: 'Elizabeth Tower · Eye · Ice Rink · Chalets',
    minX: -45,
    maxX: -5,
    minZ: -15,
    maxZ: 44,
    cx: -24,
    cz: 12,
    defaultZoom: 18,
    minZoom: 10,
    tile: { x: -33, z: 11, w: 32, d: 42, colorKey: 'clay' },
  },
  {
    id: 'hall',
    name: 'Market Hall',
    subtitle: 'Promenade · Glass Hall · Big Tree',
    minX: -8,
    maxX: 8,
    minZ: -15,
    maxZ: 44,
    cx: 0,
    cz: 14,
    defaultZoom: 20,
    minZoom: 12,
    tile: { x: 0, z: 11, w: 22, d: 42, colorKey: 'teaGreen' },
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    subtitle: 'Kaminarimon · Shrine · Izakaya Alley',
    minX: 5,
    maxX: 45,
    minZ: -15,
    maxZ: 44,
    cx: 24,
    cz: 12,
    defaultZoom: 18,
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
    cx: -21,
    cz: 66,
    defaultZoom: 18,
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
    defaultZoom: 18,
    minZoom: 11,
    tile: { x: 23, z: 64, w: 36, d: 42, colorKey: 'sage' },
  },
] as const

const BY_ID = new Map<string, SectionDef>(SECTIONS.map((s) => [s.id, s]))

export const sectionDef = (id: string): SectionDef | undefined => BY_ID.get(id)

/** True when world (x, z) lies inside section `id` (optionally expanded by `pad` metres). */
export function inSection(id: string, x: number, z: number, pad = 0): boolean {
  const s = BY_ID.get(id)
  if (!s) return false
  return x >= s.minX - pad && x <= s.maxX + pad && z >= s.minZ - pad && z <= s.maxZ + pad
}

const HALL_HW = LAYOUT.hallway.halfWidth

/** Determine which city / section owns a world point (x, z). */
export function sectionAt(x: number, z: number): SectionId {
  if (z < LAYOUT.north.sectionZ) return x < 0 ? 'strasbourg' : 'nuremberg'
  if (z > LAYOUT.south.sectionZ) return x < 0 ? 'prague' : 'vienna'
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
