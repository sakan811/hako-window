export type Burst = { kind: 'heart' | 'steam'; x: number; y: number; z: number }

/** Queue of floating hearts / steam puffs, drained each frame by Interactables' Effects. */
export const bursts: Burst[] = []

export const spawn = (b: Burst) => {
  bursts.push(b)
}
