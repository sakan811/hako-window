/** Time (seconds, performance clock) of the latest strike of the joya-no-kane bell; the bell eases back from it. */
export const bonsho = { lastStrike: -999 }

/** Strike the bell (called by the ring activity). */
export function strikeBonsho(): void {
  bonsho.lastStrike = performance.now() / 1000
}
