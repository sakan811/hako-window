/**
 * Christmas on the visitor's own calendar: 24 and 25 December. The market is a Christmas market all winter; only what
 * belongs to these two days asks here (the opening hour, the daytime lights, the bells at midnight).
 * Dev builds can force it with `?xmas=1` or `?xmas=0`.
 */
const forced: string | null =
  import.meta.env.DEV && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('xmas') : null

export function isChristmas(now: Date = new Date()): boolean {
  if (forced !== null) return forced !== '0'
  return now.getMonth() === 11 && (now.getDate() === 24 || now.getDate() === 25)
}

/** Whether the midnight just struck is the one that begins Christmas Day (not the one that begins Christmas Eve). */
export function isChristmasMidnight(now: Date = new Date()): boolean {
  if (forced !== null) return forced !== '0'
  return now.getMonth() === 11 && now.getDate() === 25
}
