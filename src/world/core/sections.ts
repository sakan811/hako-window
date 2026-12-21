import { LAYOUT } from './layout'
import { interiorDef } from './interiors'

export type SectionId = 'strasbourg' | 'nuremberg' | 'fuyu' | 'prague' | 'vienna'

export interface SectionDef {
  readonly id: SectionId
  readonly name: string
  readonly subtitle: string
  /** Bounds on the XZ plane for NPC filtering, camera clamping, and the section plinth stage. */
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
  /** Camera start focus when stepping into this district. */
  readonly cx: number
  readonly cz: number
  /** Default orthographic zoom when dropping into this district. */
  readonly defaultZoom: number
  /** Minimum zoom allowed inside this district so it stays framed on its stage. */
  readonly minZoom: number
  /** Whether the district renders the full Fuyu diorama display case instead of a SectionStage table. */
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
 * The 5 lazy-loaded district rabbit holes of Fuyu Market.
 * Layer 0 shows the lightweight OverviewHub with clickable tiles for each district;
 * Layer 1 mounts only the active district's code-split chunk and its NPCs;
 * Layer 2 (inside a building) isolates that building's interior room inside its district.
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
    tile: { x: -23, z: -64, w: 34, d: 38, colorKey: 'sage' },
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
    tile: { x: 23, z: -64, w: 34, d: 38, colorKey: 'clay' },
  },
  {
    id: 'fuyu',
    name: 'Fuyu Market',
    subtitle: 'London · Central Hallway · Tokyo',
    minX: LAYOUT.diorama.minX,
    maxX: LAYOUT.diorama.maxX,
    minZ: -43,
    maxZ: 47,
    cx: LAYOUT.cameraStart.x,
    cz: LAYOUT.cameraStart.z,
    defaultZoom: 26,
    minZoom: 8,
    usesDioramaCase: true,
    tile: { x: 0, z: 2, w: 80, d: 72, colorKey: 'teaGreen' },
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
    tile: { x: -23, z: 68, w: 34, d: 38, colorKey: 'beige' },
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
    tile: { x: 23, z: 68, w: 34, d: 38, colorKey: 'tangerine' },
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

/** Determine which district owns a world point (x, z). */
export function sectionAt(x: number, z: number): SectionId {
  if (z < LAYOUT.north.sectionZ) return x < 0 ? 'strasbourg' : 'nuremberg'
  if (z > LAYOUT.south.sectionZ) return x < 0 ? 'prague' : 'vienna'
  return 'fuyu'
}

/** Determine which district contains a given building interior id. */
export function sectionForInterior(interiorId: string): SectionId {
  const def = interiorDef(interiorId)
  if (!def) return 'fuyu'
  return sectionAt(def.x, def.z)
}
