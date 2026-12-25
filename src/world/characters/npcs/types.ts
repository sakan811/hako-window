import type { ActivityKind } from '../../interact/activities'
import type { Outfit } from '../Character'

export type Point = { x: number; z: number }

export type NpcRoute =
  | { kind: 'idle'; x: number; z: number; rotY: number }
  | { kind: 'wander'; points: readonly Point[]; speed: number }

export type NpcDef = {
  id: string
  name: string
  lines: readonly string[]
  /** Optional further conversations; the HUD caption cycles through `lines`, then these, while the camera follows the NPC. */
  repeat?: readonly (readonly string[])[]
  /** Optional time-of-evening overheard lines (0 = early dusk, 1 = mid-evening, 2 = late evening). */
  phaseLines?: Partial<Record<0 | 1 | 2, string[]>>
  outfit: Outfit
  route: NpcRoute
  /** Optional time-of-day routes (see core/phase.ts); the plain `route` applies to any phase not listed. */
  schedule?: readonly { phase: number; route: NpcRoute }[]
  /** Small ambient motion while standing still: glance around or sway. */
  idle?: 'look' | 'sway'
  /** Wanderers only: what they like doing in the market. Every so often they walk to a free spot of one of these kinds, do it for a while, then carry on. */
  hobbies?: readonly ActivityKind[]
  /** Optional second figure standing beside an idle NPC (e.g. a couple). */
  companion?: { x: number; z: number; outfit: Outfit }
  /** Staff who stand behind a counter or cart: how far in front of them customers queue (default 1.25 m). */
  serveDist?: number
  /** Visitors come in through a map gate, stay `stay` seconds (default [240, 480]) and leave again; gone in between. */
  visitor?: { stay?: [number, number] }
}
