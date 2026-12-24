import { useSettings } from './settings'

/**
 * Christmas mode: on by itself on 24 and 25 December (the visitor's own calendar), and any day the visitor switches it on
 * in the settings panel. The market is a Christmas market all winter; only what belongs to these two days asks here (the
 * opening hour, the daytime lights, the bells at midnight, the moments of core/moments.ts in the guide).
 * Dev builds can force the date with `?xmas=1` or `?xmas=0`.
 */
const forced: string | null =
  import.meta.env.DEV && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('xmas') : null

function onCalendar(now: Date): boolean {
  if (forced !== null) return forced !== '0'
  return now.getMonth() === 11 && (now.getDate() === 24 || now.getDate() === 25)
}

// switched on before the day, the mode goes over to the calendar once it is here, so it ends by itself after Christmas
if (forced === null && useSettings.getState().christmasMode === 'on' && onCalendar(new Date())) useSettings.getState().setChristmasMode('auto')

export function isChristmas(now: Date = new Date()): boolean {
  const mode = useSettings.getState().christmasMode
  return mode === 'auto' ? onCalendar(now) : mode === 'on'
}

/** The visitor's switch. A choice that matches the calendar is kept as 'auto', so the mode still comes and goes with the date. */
export function setChristmas(on: boolean): void {
  useSettings.getState().setChristmasMode(on === onCalendar(new Date()) ? 'auto' : on ? 'on' : 'off')
}

/**
 * Whether the midnight just struck is Christmas midnight. On the visitor's real clock by date that is only the one that
 * begins Christmas Day, never the one that begins Christmas Eve; with the mode switched on (on other days), or a chosen hour, it is any.
 */
export function isChristmasMidnight(chosenHour: boolean, now: Date = new Date()): boolean {
  if (!isChristmas(now)) return false
  if (chosenHour || forced !== null) return true
  if (now.getMonth() === 11 && now.getDate() === 24) return false
  return useSettings.getState().christmasMode === 'on' || now.getDate() === 25
}
