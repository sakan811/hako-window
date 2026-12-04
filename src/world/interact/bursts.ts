export type BurstKind = 'heart' | 'steam' | 'note' | 'sparkle' | 'snow' | 'ripple' | 'ember'
export type Burst = { kind: BurstKind; x: number; y: number; z: number; /** override the number of particles */ n?: number }

/** Queue of floating hearts / steam / notes / sparkles / snow puffs / ripples / embers, drained each frame by Interactables' Effects. */
export const bursts: Burst[] = []

export const spawn = (b: Burst) => {
  if (bursts.length < 24) bursts.push(b)
}
