/** Slow evening clock for NPC schedules: three phases of 90 s each, looping. Driven by the render clock. */
export const PHASE_SECONDS = 90
export const PHASE_COUNT = 3

/** Dev-only controls of the evening clock (`__hako.skipToPhase`, `__hako.pinPhase`); offset 0 and pin null in normal runs. */
export const phaseClock = { offset: 0, pin: null as number | null }

let lastT = 0
/** Market time: the render clock's elapsed seconds plus the dev offset (or the dev pin, which freezes it). */
export function marketTime(t: number): number {
  // R3F restarts its clock when the tab has been hidden (App pauses the frameloop): carry the evening on from where it was
  if (t < lastT - 1) phaseClock.offset += lastT - t
  lastT = t
  return phaseClock.pin ?? t + phaseClock.offset
}

/** The render clock carried on across hidden tabs, ignoring the dev pin: what the day / night clock runs on. */
export function rawMarketTime(t: number): number {
  marketTime(t)
  return t + phaseClock.offset
}

export function marketPhase(t: number): number {
  return Math.floor(marketTime(t) / PHASE_SECONDS) % PHASE_COUNT
}

/** Continuous position in the 3-phase evening cycle: current phase (0..2), next phase, and 0..1 progress within it. */
export function phaseCycle(t: number): { phase: number; next: number; frac: number } {
  const raw = (marketTime(t) / PHASE_SECONDS) % PHASE_COUNT
  const pos = raw < 0 ? raw + PHASE_COUNT : raw
  const phase = Math.floor(pos) % PHASE_COUNT
  return {
    phase,
    next: (phase + 1) % PHASE_COUNT,
    frac: pos - Math.floor(pos),
  }
}
