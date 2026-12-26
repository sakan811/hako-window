import type { HeldItem, Emote } from './types'

/**
 * A scene for the townspeople asked for from outside the sim (core/sights.ts): the director casts and starts it on its
 * next step, and names its lead in `cue.lead` ('' while nobody could be found).
 */
export type Scene = { kind: 'snowballs' | 'santa' } | GatherPlan | ProcessionPlan

/** A line of people who meet at `from` and walk a round together, each in the steps of the one in front. */
export interface ProcessionPlan {
  kind: 'procession'
  /** The key it is counted under (sim.counts). */
  id: string
  /** What they are up to (HUD) while they gather, and on the way. */
  gathering: string
  status: string
  /** Said by the lead as they set off, and by one of them now and then on the way. */
  line: string
  calls?: readonly string[]
  /** Done now and then on the way. */
  emote: Emote
  item?: HeldItem
  from: { x: number; z: number }
  stops: readonly { x: number; z: number }[]
  /** At most (and at least 3, or all of them when fewer). */
  max: number
  /** Children first. */
  kids?: boolean
}

/** People come together at a spot, or whoever is in the room joins in, and do something together for a while. */
export interface GatherPlan {
  kind: 'gather'
  /** What they are up to (HUD). */
  status: string
  /** Said by the lead as it begins. */
  line: string
  /** Each does one of these after another. */
  emotes: readonly Emote[]
  secs: number
  item?: HeldItem
  burst?: 'heart' | 'note' | 'sparkle' | 'steam'
  /** The person it is about: they lead it. */
  lead?: string
  /** The ring they stand in, facing its middle or `look`. Without one the scene is indoors, and everyone keeps their place. */
  ring?: { x: number; z: number; r: number; look?: { x: number; z: number }; /** How far off people are called up from (m, 30): more where few live nearby. */ reach?: number }
}

export const cue = {
  /** Bumped once per request. */
  seq: 0,
  scene: { kind: 'santa' } as Scene,
  /** The ground the cast is picked from: the district on screen, or the room. */
  here: (_x: number, _z: number): boolean => true,
  lead: '',
}

/**
 * Something passing overhead that people outdoors stop and look up at. Whoever starts it calls `lookUp`; the director picks a few
 * people every second or so (`stepLookUp`), and whatever draws it moves `x`, `z` along (null: no one place to look at).
 */
export const overhead = {
  /** What it is: only its own drawing may move `x`, `z` (the sleigh can fly while an airship is up). */
  by: '',
  seq: 0,
  secs: 0,
  status: '',
  line: '',
  emotes: ['lookup'] as readonly Emote[],
  here: (_x: number, _z: number): boolean => true,
  x: null as number | null,
  z: 0,
}

export interface LookUp {
  status: string
  /** Said by the first who sees it. */
  line: string
  emotes: readonly Emote[]
}

export function lookUp(by: string, what: LookUp, secs: number, here: (x: number, z: number) => boolean): void {
  Object.assign(overhead, what, { by, secs, here, x: null, seq: overhead.seq + 1 })
}

/** Where it is now. */
export function overheadAt(by: string, x: number, z: number): void {
  if (overhead.by !== by) return
  overhead.x = x
  overhead.z = z
}

/** It is gone before its time: nobody goes on looking at an empty sky. */
export function stopLooking(by: string): void {
  if (overhead.by !== by) return
  overhead.by = ''
  overhead.secs = 0
  overhead.x = null
  overhead.seq++
}

/** Let it go: nobody else is called up for it. */
export function dropScene(): void {
  cue.here = () => false
}

export function requestScene(scene: Scene, here: (x: number, z: number) => boolean): void {
  cue.seq++
  cue.scene = scene
  cue.here = here
  cue.lead = ''
}
