import { useSettings } from './settings'

/** The settings a season's switch is kept under. */
type SeasonKey = 'christmasMode' | 'newYearMode'

export interface Season {
  /** Whether it is on now: by the visitor's calendar, or by their switch. */
  on: (now?: Date) => boolean
  /** Whether the calendar alone has it on. */
  onCalendar: (now?: Date) => boolean
  /** The visitor's switch. A choice that matches the calendar is kept as 'auto', so the mode still comes and goes with the date. */
  set: (on: boolean) => void
  /**
   * Whether the midnight at `now` is the one it celebrates. On the visitor's real clock by date that is only the one between its
   * two days, never the one that begins the first; with the mode switched on (on other days), or a chosen hour, it is any.
   */
  midnight: (chosenHour: boolean, now?: Date) => boolean
}

/**
 * A mode that is on by itself on two days in a row (an eve and its day, as [month 0..11, date]) on the visitor's own calendar, and any day
 * they switch it on in the settings panel. Dev builds can force the date with `?<param>=1` or `?<param>=0`.
 */
export function season(key: SeasonKey, param: string, eve: readonly [number, number], morrow: readonly [number, number]): Season {
  const forced: string | null =
    import.meta.env.DEV && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get(param) : null
  const is = (now: Date, [month, date]: readonly [number, number]) => now.getMonth() === month && now.getDate() === date
  const mode = () => useSettings.getState()[key]
  const setMode = (m: 'auto' | 'on' | 'off') => {
    const s = useSettings.getState()
    if (key === 'christmasMode') s.setChristmasMode(m)
    else s.setNewYearMode(m)
  }
  const onCalendar = (now: Date = new Date()): boolean => (forced !== null ? forced !== '0' : is(now, eve) || is(now, morrow))
  const on = (now: Date = new Date()): boolean => (mode() === 'auto' ? onCalendar(now) : mode() === 'on')

  // switched on before the day, the mode goes over to the calendar once it is here, so it ends by itself afterwards
  if (forced === null && mode() === 'on' && onCalendar()) setMode('auto')

  return {
    on,
    onCalendar,
    set: (want) => setMode(want === onCalendar() ? 'auto' : want ? 'on' : 'off'),
    midnight: (chosenHour, now = new Date()) => {
      if (!on(now)) return false
      if (chosenHour || forced !== null) return true
      if (is(now, eve)) return false
      return mode() === 'on' || is(now, morrow)
    },
  }
}
