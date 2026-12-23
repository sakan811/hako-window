import { LAYOUT } from './layout'
import { WORLD } from './store'

/** Bounding box of the museum display case plinth and glass vitrine. */
export interface DioramaCaseBounds {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
  /** Raised wooden rim height around the base board. */
  readonly rimH: number
  /** Top Y of the glass vitrine. */
  readonly glassTop: number
  /** Y where the wooden plinth rests on the gallery table. */
  readonly tableY: number
}

/** Walkable ground bounds for NPCs on the XZ plane. */
export interface DioramaWorldBounds {
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
}

/** Named area inside a diorama map, used by the HUD title card. */
export interface DioramaRegion {
  readonly id: string
  readonly name: string
  readonly strip: string
  readonly minX: number
  readonly maxX: number
  readonly minZ: number
  readonly maxZ: number
}

/** Broad strip/zone of a diorama with its fallback region when a point lies outside detailed rects. */
export interface DioramaStrip {
  readonly id: string
  readonly label: string
  /** Fallback region returned when a point in this strip falls outside specific `regions`. */
  readonly fallback: DioramaRegion
}

/** Map-agnostic configuration for a Hako Window museum diorama. */
export interface DioramaMapConfig {
  /** Romaji kebab-case map id (matches future `src/maps/<id>/` folder). */
  readonly id: string
  /** Title Case display name. */
  readonly displayName: string
  /** Primary engraved heading on the brass plinth plaque. */
  readonly plinthTitle: string
  /** Secondary engraved subtitle on the brass plinth plaque. */
  readonly plinthSubtitle: string
  /** Broad strips / zones of the diorama, ordered west-to-east. */
  readonly strips: readonly DioramaStrip[]
  /** Named areas (first match wins); falls back to the matching strip's fallback region. */
  readonly regions: readonly DioramaRegion[]
  /** Display case plinth & vitrine dimensions. */
  readonly diorama: DioramaCaseBounds
  /** Walkable ground bounds for NPCs. */
  readonly worldBounds: DioramaWorldBounds
  /** Default camera focus point when the diorama loads or resets. */
  readonly cameraStart: { readonly x: number; readonly z: number }
}

const hw = LAYOUT.hallway.halfWidth

/** The currently loaded diorama map (Fuyu Market). */
export const ACTIVE_MAP: DioramaMapConfig = {
  id: 'fuyu-market',
  displayName: 'Fuyu Market',
  plinthTitle: 'HAKO WINDOW',
  plinthSubtitle: 'FUYU MARKET · WINTER MARKET',
  strips: [
    {
      id: 'london',
      label: 'London',
      fallback: {
        id: 'london',
        name: 'London Winter Market',
        strip: 'London',
        minX: WORLD.minX - 1,
        maxX: -hw,
        minZ: WORLD.minZ - 1,
        maxZ: WORLD.maxZ + 1,
      },
    },
    {
      id: 'hallway',
      label: 'Hallway',
      fallback: {
        id: 'hallway',
        name: 'The Hallway',
        strip: 'Hallway',
        minX: -hw,
        maxX: hw,
        minZ: WORLD.minZ - 1,
        maxZ: WORLD.maxZ + 1,
      },
    },
    {
      id: 'tokyo',
      label: 'Tokyo',
      fallback: {
        id: 'tokyo',
        name: 'Tokyo Winter Market',
        strip: 'Tokyo',
        minX: hw,
        maxX: WORLD.maxX + 1,
        minZ: WORLD.minZ - 1,
        maxZ: WORLD.maxZ + 1,
      },
    },
    {
      id: 'strasbourg',
      label: 'Strasbourg',
      fallback: {
        id: 'strasbourg',
        name: 'Strasbourg Winter Market',
        strip: 'Strasbourg',
        minX: WORLD.minX - 1,
        maxX: -hw,
        minZ: WORLD.minZ - 1,
        maxZ: LAYOUT.north.sectionZ,
      },
    },
    {
      id: 'nuremberg',
      label: 'Nuremberg',
      fallback: {
        id: 'nuremberg',
        name: 'Nuremberg Christkindlesmarkt',
        strip: 'Nuremberg',
        minX: hw,
        maxX: WORLD.maxX + 1,
        minZ: WORLD.minZ - 1,
        maxZ: LAYOUT.north.sectionZ,
      },
    },
    {
      id: 'riverside',
      label: 'Riverside',
      fallback: {
        id: 'riverside',
        name: 'Riverside',
        strip: 'Riverside',
        minX: LAYOUT.diorama.minX,
        maxX: LAYOUT.diorama.maxX,
        minZ: LAYOUT.north.sectionZ,
        maxZ: LAYOUT.north.waterZ[1],
      },
    },
    {
      id: 'prague',
      label: 'Prague',
      fallback: {
        id: 'prague',
        name: 'Prague Old Town Square',
        strip: 'Prague',
        minX: WORLD.minX - 1,
        maxX: -hw,
        minZ: LAYOUT.south.sectionZ,
        maxZ: LAYOUT.grove.minZ,
      },
    },
    {
      id: 'vienna',
      label: 'Vienna',
      fallback: {
        id: 'vienna',
        name: 'Vienna Rathausplatz',
        strip: 'Vienna',
        minX: hw,
        maxX: WORLD.maxX + 1,
        minZ: LAYOUT.south.sectionZ,
        maxZ: LAYOUT.grove.minZ,
      },
    },
    {
      id: 'grove',
      label: 'Grove',
      fallback: {
        id: 'grove',
        name: 'Christmas Grove',
        strip: 'Grove',
        minX: LAYOUT.diorama.minX,
        maxX: LAYOUT.diorama.maxX,
        minZ: LAYOUT.grove.minZ,
        maxZ: LAYOUT.diorama.maxZ,
      },
    },
  ],
  regions: LAYOUT.regions,
  diorama: LAYOUT.diorama,
  worldBounds: WORLD,
  cameraStart: LAYOUT.cameraStart,
}
