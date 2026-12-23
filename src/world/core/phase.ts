/** Slow evening clock for NPC schedules: three phases of 90 s each, looping. Driven by the render clock. */
export const PHASE_SECONDS = 90
export const PHASE_COUNT = 3

/** `offset` is seconds skipped; `skips` counts the jumps (skipMarketTo), so the sim starts the phase afresh even when it lands in the same one; `pin` freezes the clock and is dev-only (`__hako.pinPhase`). */
export const phaseClock = { offset: 0, skips: 0, pin: null as number | null }

let lastT = 0
/**
 * Call exactly once per frame with the render clock (fx/EventFx, which already keeps it from going backwards when R3F
 * restarts it after a hidden tab). Should a restarted clock still arrive here, carry the evening on from where it was. Only this function may move the offset: other code
 * reads marketTime / gust / weatherAt with its own local times (characters keep private clocks), and letting those
 * "rewind" the clock made the whole market and day run away.
 */
export function syncMarketClock(t: number): void {
  if (t < lastT - 1) phaseClock.offset += lastT - t
  lastT = t
}

/** Market time: the render clock's elapsed seconds plus the skipped offset (or the dev pin, which freezes it). Pure. */
export function marketTime(t: number): number {
  return phaseClock.pin ?? t + phaseClock.offset
}

/** Jump forward to `secs` into phase `phase` (0..2): schedules switch at once; beats in between do not fire. `t` is the render clock. */
export function skipMarketTo(phase: number, secs: number, t: number): void {
  const cur = marketTime(t)
  const cycle = PHASE_SECONDS * PHASE_COUNT
  const target = Math.floor(cur / cycle) * cycle + phase * PHASE_SECONDS + secs
  phaseClock.offset += target - cur + (target < cur ? cycle : 0)
  phaseClock.skips++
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
