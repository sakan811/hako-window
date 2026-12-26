import { requestCarol } from '../../audio/ambience'
import { playFromHour } from './daycycle'
import { beginNewYearNight } from './newYear'
import { skipMarketTo } from './phase'
import { goOutside } from './rabbit'
import { useWorld } from './store'

/**
 * Christmas and New Year by the hour: the times of day worth seeing, picked in the guide's Events tab (New Year's on any day). A moment sets both
 * clocks, a few seconds before its first beat (core/events.ts BEATS), and lets them run on from there.
 */
export interface FestiveMoment {
  id: string
  name: string
  /** Shown on the button. */
  time: string
  blurb: string
  /** Clock hour the day jumps to. */
  hour: number
  /** Where the market clock jumps to: phase, and seconds into it. */
  phase: number
  secs: number
  carol?: string
}

/** Seconds into a phase from which the sleigh (BEATS 'sleigh', 35) is about to come over. */
const BEFORE_SLEIGH = 32

export const CHRISTMAS_MOMENTS: readonly FestiveMoment[] = [
  { id: 'morning', name: 'Christmas morning', time: '06:30', blurb: 'Sunrise, a carol, and the sleigh on its way home', hour: 6.5, phase: 0, secs: BEFORE_SLEIGH, carol: 'We Wish You a Merry Christmas' },
  { id: 'day', name: 'Christmas Day', time: '11:00', blurb: 'Trees and bulbs stay lit in the daylight', hour: 11, phase: 1, secs: 5 },
  { id: 'opening', name: 'Lights on', time: '18:00', blurb: "Dusk falls and Santa's sleigh circles overhead", hour: 18, phase: 0, secs: BEFORE_SLEIGH, carol: 'Jingle Bells' },
  { id: 'late', name: 'Late market', time: '21:00', blurb: 'Bells and sky lanterns at the hall, then fireworks', hour: 21, phase: 2, secs: 2 },
  // a few seconds early, to hear the bells begin; mid-phase, so no other beat talks over them
  { id: 'midnight', name: 'Midnight', time: '00:00', blurb: 'Every bell, fireworks, the sleigh and Silent Night', hour: 24 - 4 / 3600, phase: 1, secs: 45 },
]

/** The countdown (core/events.ts) sets the market clock itself, so the phase of the last two before midnight hardly matters. */
export const NEW_YEAR_MOMENTS: readonly FestiveMoment[] = [
  { id: 'eve', name: 'The last evening', time: '20:00', blurb: 'Bells and sky lanterns for the old year', hour: 20, phase: 2, secs: 2 },
  { id: 'countdown', name: 'Countdown', time: '23:59', blurb: 'The last minute of the year, second by second', hour: 24 - 61 / 3600, phase: 1, secs: 4 },
  { id: 'midnight', name: 'Midnight', time: '00:00', blurb: 'Ten, nine, eight... then a skyful of fireworks', hour: 24 - 12 / 3600, phase: 1, secs: 53 },
  { id: 'sunrise', name: 'First sunrise', time: '06:30', blurb: 'The first light of the year over the roofs', hour: 6.5, phase: 0, secs: 5, carol: 'Auld Lang Syne' },
]

/** Go to a moment. `t` is the render clock. A visitor indoors is taken back outside, where it happens. */
export function playMoment(m: FestiveMoment, t: number): void {
  playFromHour(m.hour)
  if (NEW_YEAR_MOMENTS.includes(m)) beginNewYearNight()
  skipMarketTo(m.phase, m.secs, t)
  if (m.carol) requestCarol(m.carol)
  // the last moment's message would sit over this one, and the midnight greeting holds others back
  useWorld.getState().setEventWhisper(null)
  goOutside()
}
