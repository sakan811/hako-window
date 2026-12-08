/** Slow evening clock for NPC schedules: three phases of 90 s each, looping. Pure function of elapsed time. */
export const PHASE_SECONDS = 90
export const PHASE_COUNT = 3

/** Dev-only controls of the evening clock (`__hako.skipToPhase`, `__hako.pinPhase`); offset 0 and pin null in normal runs. */
export const phaseClock = { offset: 0, pin: null as number | null }

/** Market time: the render clock's elapsed seconds plus the dev offset (or the dev pin, which freezes it). */
export function marketTime(t: number): number {
  return phaseClock.pin ?? t + phaseClock.offset
}

export function marketPhase(t: number): number {
  return Math.floor(marketTime(t) / PHASE_SECONDS) % PHASE_COUNT
}
