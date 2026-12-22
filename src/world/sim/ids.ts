import { NPCS } from '../characters/npcData'

/** People the sim treats specially by id. Kept in one place so a rename in the data is caught (DEV warning below) instead of silently dropping the behaviour. */
export const SKATER_KASPER = 'skater'
export const SKATER_ELSIE = 'skater-elsie'
/** The Rathauspark skater: glides on her own trail, never leaves the ice. */
export const SKATER_LIESL = 'vn-liesl'
/** Feeds the pigeons (scenery/Birds.tsx). */
export const FEEDER_GRANDPA = 'grandpa'

/** The rink's two regulars, who skate together (skatePair / skateFall). */
export const isRinkRegular = (id: string): boolean => id === SKATER_KASPER || id === SKATER_ELSIE
/** Anyone who skates instead of strolling or sheltering. */
export const isSkater = (id: string): boolean => isRinkRegular(id) || id === SKATER_LIESL

if (import.meta.env.DEV) {
  const known = new Set(NPCS.map((n) => n.id))
  for (const id of [SKATER_KASPER, SKATER_ELSIE, SKATER_LIESL, FEEDER_GRANDPA]) {
    if (!known.has(id)) console.warn(`sim/ids: referenced person "${id}" does not exist in NPCS`)
  }
}
