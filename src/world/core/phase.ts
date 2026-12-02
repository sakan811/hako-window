/** Slow evening clock for NPC schedules: three phases of 90 s each, looping. Pure function of elapsed time. */
export const PHASE_SECONDS = 90
export function marketPhase(t: number): number {
  return Math.floor(t / PHASE_SECONDS) % 3
}
