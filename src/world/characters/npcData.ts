import { HALL_NPCS } from './npcs/hall'
import { LONDON_NPCS } from './npcs/london'
import { TOKYO_NPCS } from './npcs/tokyo'
import { RIVER_NPCS } from './npcs/river'
import { STRASBOURG_NPCS } from './npcs/strasbourg'
import { NUREMBERG_NPCS } from './npcs/nuremberg'
import { PRAGUE_NPCS } from './npcs/prague'
import { VIENNA_NPCS } from './npcs/vienna'
import { GROVE_NPCS } from './npcs/grove'
import { VISITORS_NPCS } from './npcs/visitors'
import type { NpcDef } from './npcs/types'
import { STAFF } from './staffData'

export type { NpcDef, NpcRoute, Point } from './npcs/types'

/** Everyone: the hand-written people, one file per district (npcs/), then a shopkeeper for every stall (staffData.ts). */
export const NPCS: readonly NpcDef[] = [
  ...HALL_NPCS,
  ...LONDON_NPCS,
  ...TOKYO_NPCS,
  ...RIVER_NPCS,
  ...STRASBOURG_NPCS,
  ...NUREMBERG_NPCS,
  ...PRAGUE_NPCS,
  ...VIENNA_NPCS,
  ...GROVE_NPCS,
  ...VISITORS_NPCS,
  ...STAFF,
]

const BY_ID = new Map(NPCS.map((n) => [n.id, n] as const))

export function findNpc(id: string): NpcDef | undefined {
  return BY_ID.get(id)
}

/** Phase-aware overheard lines for an NPC: prepends any lines for the current evening phase before their timeless lines. */
export function linesForPhase(npc: NpcDef, phase: 0 | 1 | 2): string[] {
  const extra = npc.phaseLines?.[phase]
  return extra && extra.length > 0 ? [...extra, ...npc.lines] : [...npc.lines]
}
