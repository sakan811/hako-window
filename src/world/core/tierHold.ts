/** Turns (a drop followed by a climb) in quick succession before the lower factor is kept. */
const MAX_TURNS = 3
/** Turns further apart than this are one-off hiccups, not a machine that sits between two tiers. */
const TURN_GAP_MS = 20_000

/**
 * Stops the adaptive quality from switching back and forth on a machine that is too slow for one step and fast enough
 * for the one below: after a few quick turns the lower factor becomes the ceiling. Going somewhere else (`place`)
 * lifts it, since each section has its own load. Both functions take drei's PerformanceMonitor api and may lower its factor.
 */
export function createTierHold() {
  let place = ''
  let ceiling = 1
  let low = 1
  let dropped = false
  let turns = 0
  let lastTurn = 0
  const visit = (at: string) => {
    if (at === place) return
    place = at
    ceiling = 1
    turns = 0
    dropped = false
  }
  return {
    drop(api: { factor: number }, at: string) {
      visit(at)
      low = api.factor
      dropped = true
    },
    climb(api: { factor: number }, at: string, now: number) {
      visit(at)
      if (dropped) {
        dropped = false
        turns = now - lastTurn > TURN_GAP_MS ? 1 : turns + 1
        lastTurn = now
        if (turns >= MAX_TURNS) ceiling = Math.min(ceiling, low)
      }
      api.factor = Math.min(api.factor, ceiling)
    },
  }
}
