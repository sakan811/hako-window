/**
 * Shared vocabulary of the people simulation. The sim core (sim/) decides what everyone does and runs without React;
 * characters/ only draws the result.
 */

/** Things a person can carry in the right hand (two-handed: crate, guitar). Drawn by characters/HeldItem.tsx. */
export type HeldItem =
  | 'cup' | 'skewer' | 'bun' | 'bag' | 'letter' | 'mitten' | 'gift' | 'snowball' | 'crate' | 'guitar' | 'broom' | 'ladle' | 'songbook'
  | 'snack' | 'omikuji' | 'lantern'

/** Alias for HeldItem. */
export type HeldKind = HeldItem

/** Facial expression. */
export type Mood = 'calm' | 'happy' | 'laugh' | 'sad' | 'surprised' | 'sleepy'

/** Body animation. The first row predates the sim; the rest are what people do to and with each other. */
export type Emote =
  | 'wave' | 'dance' | 'sit' | 'sip' | 'pray' | 'warm' | 'pet' | 'ring'
  | 'talk' | 'listen' | 'laugh' | 'clap' | 'cheer' | 'throw' | 'give' | 'take' | 'eat' | 'sing' | 'strum'
  | 'bow' | 'hug' | 'lookup' | 'cook' | 'sweep' | 'push' | 'crouch' | 'point'
  | 'glide' | 'fall' | 'skateL' | 'skateR'

/** Silhouette: kids are smaller with a bigger head, elders stoop, stout people are wider. */
export type Build = 'adult' | 'kid' | 'elder' | 'stout' | 'tall'

/** Extra modelled pieces on top of the coat / hat / scarf. */
export type Wear =
  | 'apron' | 'glasses' | 'beard' | 'moustache' | 'bun-hair' | 'long-hair' | 'pigtails' | 'skirt' | 'long-coat'
  | 'backpack' | 'satchel' | 'cane' | 'hachimaki' | 'happi' | 'flat-cap' | 'police-helmet' | 'earmuffs' | 'headphones'

/** What people run low on; each is 0 (desperate) .. 1 (content). */
export type Need = 'warmth' | 'food' | 'fun' | 'company' | 'rest'
export const NEEDS: readonly Need[] = ['warmth', 'food', 'fun', 'company', 'rest']

/** vendor: serves customers at their spot. performer: draws an audience. staff: stays put, chats. worker: delivery round. */
export type Role = 'vendor' | 'performer' | 'staff' | 'worker' | 'visitor' | 'kid'

export type Person = {
  role: Role
  /** How fast each need drains, as a multiplier (1 = normal). Gives people different priorities. */
  drain?: Partial<Record<Need, number>>
  /** Ids of people they like. Friends greet, meet and talk more often. Make it mutual. */
  friends: readonly string[]
  /** Leaves their idle spot to do things and returns. Never for vendors, performers or staff. */
  roams?: boolean
  /** Roamers only: how far (m) from where they are they will go for an errand. A regular of a walk-in building uses a small one so the room stays lived in. */
  homebody?: number
  /** Vendors: what they hand over, and what need it fills. */
  sells?: { item: HeldItem; need: Need; what: string; /** Not for children. */ grownUps?: true }
  /** Performers: how they play. */
  plays?: 'sing' | 'strum'
  /** What they hold while idle at their spot (vendor's ladle, busker's guitar...). */
  prop?: HeldItem
  /** Optional cross-strip destination ids (activities or vendors) this local occasionally visits. */
  crossStrip?: readonly string[]
}

/** An overheard exchange between two people. `0` is the first speaker, `1` the second. Small talk, never to the visitor. */
export type Talk = {
  /** Two NPC ids, or two roles for a generic exchange (an `any` matches everyone). */
  who: readonly [string, string] | null
  roles?: readonly [Role | 'any', Role | 'any']
  kind: 'chat' | 'buy' | 'meet'
  /** Minimum prior talks between the pair before this conversation unlocks. */
  minTalks?: number
  lines: readonly (readonly [0 | 1, string])[]
}

/** Two people who walk to a spot in a given phase (core/phase.ts) and talk. */
export type Meeting = { id: string; who: readonly [string, string]; phase: number; x: number; z: number }

/** One beat of a small story, in order. A step waits for its phase and for the step before it. */
export type StoryStep =
  | { phase: number; kind: 'drop' | 'pickup'; actor: string; x: number; z: number; line: string }
  | { phase: number; kind: 'give'; actor: string; to: string; x: number; z: number; line: string; reply: string }

/** An object that changes hands over the evening; the story restarts each cycle of phases. */
export type Story = { id: string; item: HeldItem; steps: readonly StoryStep[] }
