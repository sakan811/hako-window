import type { HeldItem, Emote } from './types'

/**
 * A scene for the townspeople asked for from outside the sim (core/sights.ts): the director casts and starts it on its
 * next step, and names its lead in `cue.lead` ('' while nobody could be found).
 */
export type Scene = { kind: 'snowballs' | 'santa' | 'parade' } | GatherPlan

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
  ring?: { x: number; z: number; r: number; look?: { x: number; z: number } }
}

export const cue = {
  /** Bumped once per request. */
  seq: 0,
  scene: { kind: 'santa' } as Scene,
  /** The ground the cast is picked from: the district on screen, or the room. */
  here: (_x: number, _z: number): boolean => true,
  lead: '',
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
