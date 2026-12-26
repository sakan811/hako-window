import * as THREE from 'three'
import { P } from './palette'
import { create } from 'zustand'
import { ease, lerp } from './math'
import { isChristmas } from './christmas'
import { chooseChristmas, isNewYear, setNewYear } from './newYear'

/**
 * The one clock of light for the whole map. It follows the visitor's real local time (their timezone, via the
 * browser) and runs at real speed: a full day is 24 real hours, cut into six phases of unequal length (DAY_PHASE_HOURS):
 * evening, night, pre-dawn, sunrise, day and golden hour, and then back into evening. The visitor can set any time of
 * day, jump to a phase, hold the clock, or go back to their local time (settings panel); a chosen time keeps running
 * at real speed from there. There is exactly one time of day for the whole case: nothing
 * that reads it depends on where the camera looks or which building it is zoomed into.
 *
 * `tickDay(t)` runs once per frame (from fx/Lighting.tsx) and fills the shared `day` state; everything else
 * (lamps, glow pools, sky, stars, case backdrop) only reads `day`.
 */
interface Key {
  /** 0..1 position in the day */
  u: number
  fog: THREE.Color
  skyLow: THREE.Color
  skyHigh: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  hemiI: number
  ambient: THREE.Color
  ambientI: number
  key: THREE.Color
  keyI: number
  /** key light (moon at night, sun by day) position */
  keyPos: THREE.Vector3
  fill: THREE.Color
  fillI: number
  /** 0..1 how lit the lamps, lanterns and bulbs are */
  lamp: number
  /** 0..1 stars, aurora and moon */
  stars: number
}

const c = (hex: string) => new THREE.Color(hex)
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const MOON = v(-24, 36, -16)
const SUN_LOW_E = v(34, 14, 18)
const SUN_HIGH = v(18, 44, 10)
const SUN_LOW_W = v(-30, 13, 22)

/**
 * One look per phase of the day; `u` is the phase index. Each look holds for most of its phase and eases into the
 * next one over the rest (see KEYS below). Evening opens the day, so it wraps round from Golden Hour.
 */
const LOOKS: readonly Key[] = [
  {
    u: 0,
    fog: c(P.night),
    skyLow: c(P.night),
    skyHigh: c(P.nightDeep),
    hemiSky: c(P.sageMist),
    hemiGround: c(P.clayLight),
    hemiI: 0.6,
    ambient: c(P.dusk),
    ambientI: 0.16,
    key: c(P.coolLight),
    keyI: 0.62,
    keyPos: MOON,
    fill: c(P.warmLight),
    fillI: 0.3,
    lamp: 1,
    stars: 1,
  },
  {
    u: 1,
    fog: c(P.nightDeep),
    skyLow: c(P.nightDeep),
    skyHigh: c(P.nightDeep),
    hemiSky: c(P.night),
    hemiGround: c(P.clayDeep),
    hemiI: 0.6,
    ambient: c(P.nightDeep),
    ambientI: 0.2,
    key: c(P.coolLight),
    keyI: 0.58,
    keyPos: MOON,
    fill: c(P.tangerine),
    fillI: 0.44,
    lamp: 1,
    stars: 1,
  },
  // blue hour before sunrise: the moon sets, lamps are still on
  {
    u: 2,
    fog: c(P.night),
    skyLow: c(P.dusk),
    skyHigh: c(P.night),
    hemiSky: c(P.dusk),
    hemiGround: c(P.clayDeep),
    hemiI: 0.9,
    ambient: c(P.dusk),
    ambientI: 0.24,
    key: c(P.coolLight),
    keyI: 0.7,
    keyPos: v(-30, 18, -12),
    fill: c(P.dawn),
    fillI: 0.4,
    lamp: 1,
    stars: 0.55,
  },
  // sunrise: peach horizon, low sun, lamps fading
  {
    u: 3,
    fog: c(P.dusk),
    skyLow: c(P.dawn),
    skyHigh: c(P.dusk),
    hemiSky: c(P.dawn),
    hemiGround: c(P.clayLight),
    hemiI: 1.1,
    ambient: c(P.dawn),
    ambientI: 0.3,
    key: c(P.tangerine),
    keyI: 1.0,
    keyPos: SUN_LOW_E,
    fill: c(P.warmLight),
    fillI: 0.3,
    lamp: 0.55,
    stars: 0,
  },
  // day
  {
    u: 4,
    fog: c(P.sageMist),
    skyLow: c(P.daySky),
    skyHigh: c(P.dayHigh),
    hemiSky: c(P.daySky),
    hemiGround: c(P.beige),
    hemiI: 1.35,
    ambient: c(P.beige),
    ambientI: 0.4,
    key: c(P.beige),
    keyI: 1.6,
    keyPos: SUN_HIGH,
    fill: c(P.warmLight),
    fillI: 0.2,
    lamp: 0,
    stars: 0,
  },
  // golden afternoon
  {
    u: 5,
    fog: c(P.sageMist),
    skyLow: c(P.beige),
    skyHigh: c(P.dayHigh),
    hemiSky: c(P.daySky),
    hemiGround: c(P.clayLight),
    hemiI: 1.2,
    ambient: c(P.beige),
    ambientI: 0.34,
    key: c(P.goldLight),
    keyI: 1.4,
    keyPos: SUN_LOW_W,
    fill: c(P.tangerine),
    fillI: 0.22,
    lamp: 0.1,
    stars: 0,
  },
]

/** The day's phases, in order. */
export const DAY_PHASES = ['Evening', 'Night', 'Pre-dawn', 'Sunrise', 'Day', 'Golden Hour'] as const
export const DAY_PHASE_COUNT = DAY_PHASES.length
/**
 * Local clock hour each phase starts at (a winter day: lamps on from 17:30). Phases are unequal, so the day is a
 * piecewise map between clock hours and the 0..1 day position `u` (phase i covers u in [i/6, (i+1)/6)).
 */
export const DAY_PHASE_START_HOURS = [17.5, 19.5, 3.5, 5.5, 7.5, 15.5] as const
/** Real hours in which Christmas and New Year visitors are shown the evening instead, and the hour they find: it ends at that hour, so the clock runs on without a step. */
const FESTIVE_OPENING = 18
const FESTIVE_DAYLIGHT = [6.5, FESTIVE_OPENING] as const
/** Hours since the evening started at which each phase begins, plus the closing 24. */
const BREAKS: readonly number[] = [...DAY_PHASE_START_HOURS.map((h) => (h - DAY_PHASE_START_HOURS[0] + 24) % 24), 24]
/** Share of a phase spent holding its look; the rest is the slow ease into the next phase. */
const HOLD = 0.6

/** Look at each phase's hold start and end, so the light sits still for HOLD of the phase and drifts for the rest. */
const KEYS: readonly Key[] = LOOKS.flatMap((look, i) => {
  const lead = (1 - HOLD) / 2
  return [
    { ...look, u: (i + lead) / DAY_PHASE_COUNT },
    { ...look, u: (i + lead + HOLD) / DAY_PHASE_COUNT },
  ]
})

export interface DayState {
  /** 0..1 position in the day (0 = early evening) */
  u: number
  fog: THREE.Color
  skyLow: THREE.Color
  skyHigh: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  hemiI: number
  ambient: THREE.Color
  ambientI: number
  key: THREE.Color
  keyI: number
  keyPos: THREE.Vector3
  fill: THREE.Color
  fillI: number
  /** 0..1 how lit lamps, lanterns, bulbs and ground glow pools are (0 in full daylight) */
  lamp: number
  /** 0..1 stars, aurora and moon */
  stars: number
  /** 0..1 darkness, for anything that should only happen at night */
  night: number
}

/** Shared, mutated in place once per frame by tickDay; read it, never subscribe. */
export const day: DayState = {
  u: 0,
  fog: new THREE.Color(),
  skyLow: new THREE.Color(),
  skyHigh: new THREE.Color(),
  hemiSky: new THREE.Color(),
  hemiGround: new THREE.Color(),
  hemiI: 1,
  ambient: new THREE.Color(),
  ambientI: 0.25,
  key: new THREE.Color(),
  keyI: 1,
  keyPos: new THREE.Vector3(),
  fill: new THREE.Color(),
  fillI: 0.3,
  lamp: 1,
  stars: 1,
  night: 1,
}


/** Shared uniform for every glow() material: 1 at night, near 0 by day, so all lamps, bulbs and lanterns switch together. */
export const glowLevel = { value: 1 }
const GLOW_DAY_FLOOR = 0.1
/** In Christmas and New Year mode the trees and bulbs stay lit through the day. */
const GLOW_FESTIVE_FLOOR = 0.6

/** Local clock hours (0..24) of the visitor's timezone right now. Date handles the zone and daylight saving. */
export function realHours(now: number = Date.now()): number {
  const d = new Date(now)
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3.6e6
}

/** Day position (0..1) of a clock hour. */
export function dayPosOfHours(hours: number): number {
  const since = (((hours - DAY_PHASE_START_HOURS[0]) % 24) + 24) % 24
  let i = BREAKS.length - 2
  while (i > 0 && since < BREAKS[i]!) i--
  return (i + (since - BREAKS[i]!) / (BREAKS[i + 1]! - BREAKS[i]!)) / DAY_PHASE_COUNT
}

/** Clock hour (0..24) of a day position. Inverse of dayPosOfHours. */
export function hoursOfDayPos(u: number): number {
  const x = (((u % 1) + 1) % 1) * DAY_PHASE_COUNT
  const i = Math.min(DAY_PHASE_COUNT - 1, Math.floor(x))
  const since = BREAKS[i]! + (x - i) * (BREAKS[i + 1]! - BREAKS[i]!)
  return (since + DAY_PHASE_START_HOURS[0]) % 24
}

/** "07:05" for a clock hour. */
export function formatHours(hours: number): string {
  // the nudge undoes rounding: an hour turned into a day position and back can come out a hair under its minute
  const total = Math.floor((((hours % 24) + 24) % 24) * 60 + 1e-6) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * The day's own clock. `offset` is hours added to the visitor's real local time (0 = in step with their clock; a
 * chosen time is stored as the difference, so it keeps passing at real speed); `pin` freezes the day at a position
 * (the visitor's hold, or the dev `pinDay`); null follows the clock.
 */
export const dayClock = { offset: 0, pin: null as number | null }

/** Christmas or New Year mode. */
const isFestive = () => isChristmas() || isNewYear()

/**
 * In Christmas and New Year mode (on their days, or switched on) the market waits at dusk, lights on, through the visitor's daylight hours, instead of looking
 * switched off. After dark it runs on their own clock, so midnight on the eve is their own midnight. Any choice in
 * the settings panel, "my local time" included, ends it for the visit.
 */
let festiveDusk = true
/** Last look at the clock with the page in view: when (ms), whether it was daylight, and whether this visit watched the sun come up. */
const duskCheck = { at: 0, daylight: false, sunrise: false }
/** Looks closer together than this (ms) are one visit running on, not a tab opened again. */
const DUSK_LIVE_MS = 60_000
function atFestiveDusk(): boolean {
  if (!festiveDusk || !isFestive()) return false
  const now = Date.now()
  const h = realHours(now)
  const daylight = h >= FESTIVE_DAYLIGHT[0] && h < FESTIVE_DAYLIGHT[1]
  // the HUD's timers go on in a hidden tab, where nobody is watching
  if (!document.hidden) {
    // whoever is watching the real sunrise keeps it: the light does not cut back to dusk in front of them
    if (now - duskCheck.at >= DUSK_LIVE_MS) duskCheck.sunrise = false
    else if (daylight && !duskCheck.daylight) duskCheck.sunrise = true
    duskCheck.at = now
    duskCheck.daylight = daylight
  }
  return daylight && !duskCheck.sunrise
}

interface DayControl {
  /** The phase the visitor has locked the day to, or null while the day runs on its own. */
  locked: number | null
  /** True while the day shows the visitor's own local time (nothing chosen, nothing held). */
  synced: boolean
  /** True while the market waits at dusk for a Christmas or New Year visitor (the clock stands still). */
  dusk: boolean
}
/** What the visitor chose in the settings panel; the HUD subscribes, nothing else needs to. */
export const useDayControl = create<DayControl>(() => ({ locked: null, synced: !atFestiveDusk(), dusk: atFestiveDusk() }))

/** The clock hour the day shows (0..24). */
export function dayHours(_t?: number): number {
  if (dayClock.pin !== null) return hoursOfDayPos(dayClock.pin)
  return atFestiveDusk() ? FESTIVE_OPENING : (((realHours() + dayClock.offset) % 24) + 24) % 24
}

/** Position in the day (0..1). The render time is no longer needed: the day follows the wall clock. */
export function dayPosition(_t?: number): number {
  return dayClock.pin ?? dayPosOfHours(dayHours())
}

/** Phase index (0..DAY_PHASE_COUNT-1) of day position u. */
export function dayPhaseAt(u: number): number {
  return Math.min(DAY_PHASE_COUNT - 1, Math.floor(u * DAY_PHASE_COUNT))
}

/** Where the light sits still in phase i: the middle of its hold. */
const phaseCentre = (i: number) => (i + 0.5) / DAY_PHASE_COUNT

/** Where a phase's look is fully settled (the start of its hold). Jumping a running day here leaves most of the phase to watch. */
const phaseSettled = (i: number) => (i + (1 - HOLD) / 2) / DAY_PHASE_COUNT

/** Jump to phase i. If the day is held it stays held at the middle of the phase; otherwise it carries on from where its look settles. */
export function selectDayPhase(i: number, _t?: number): void {
  const phase = ((Math.round(i) % DAY_PHASE_COUNT) + DAY_PHASE_COUNT) % DAY_PHASE_COUNT
  festiveDusk = false
  const { locked } = useDayControl.getState()
  if (locked !== null) {
    dayClock.pin = phaseCentre(phase)
    useDayControl.setState({ locked: phase, synced: false })
    return
  }
  dayClock.offset = hoursOfDayPos(phaseSettled(phase)) - realHours()
  useDayControl.setState({ synced: false })
}

/** Set the time of day to a clock hour (0..24). It keeps passing from there, or stays put while the day is held. */
export function setDayHour(hours: number): void {
  festiveDusk = false
  const h = ((hours % 24) + 24) % 24
  if (useDayControl.getState().locked !== null) {
    dayClock.pin = dayPosOfHours(h)
    useDayControl.setState({ locked: dayPhaseAt(dayClock.pin), synced: false })
    return
  }
  dayClock.offset = h - realHours()
  useDayControl.setState({ synced: false })
}

/** Back to the visitor's own local time, running. */
export function syncDayToReal(): void {
  festiveDusk = false
  dayClock.pin = null
  dayClock.offset = 0
  useDayControl.setState({ locked: null, synced: true })
}

/** Go to a clock hour and run on from there, letting go of a held day. */
export function playFromHour(hours: number): void {
  dayClock.pin = null
  useDayControl.setState({ locked: null })
  setDayHour(hours)
}

/** Switch Christmas or New Year mode on or off. Switched on by day it goes to dusk, lights on, unless the visitor has chosen an hour. */
function switchFestive(set: (on: boolean) => void, on: boolean): void {
  set(on)
  if (on && dayClock.pin === null && dayClock.offset === 0) {
    festiveDusk = true
    duskCheck.at = 0
  }
}
export const switchChristmas = (on: boolean): void => switchFestive(chooseChristmas, on)
export const switchNewYear = (on: boolean): void => switchFestive(setNewYear, on)

/** Freeze the day on the phase it is in now, or let it run again from there. */
export function setDayLocked(locked: boolean, _t?: number): void {
  if (locked) {
    // hold the exact time shown, not the middle of its phase
    dayClock.pin = dayPosition()
    festiveDusk = false
    useDayControl.setState({ locked: dayPhaseAt(dayClock.pin), synced: false })
  } else {
    // resume from the frozen spot instead of snapping back to where the clock would have been
    if (dayClock.pin !== null) dayClock.offset = hoursOfDayPos(dayClock.pin) - realHours()
    dayClock.pin = null
    useDayControl.setState({ locked: null, synced: Math.abs(dayClock.offset) < 1e-6 })
  }
}

/** Fills `day` for render-clock time t. Call exactly once per frame. */
export function tickDay(_t?: number): DayState {
  let u = dayPosition()
  // dusk hands over to the visitor's clock by itself: keep the settings panel in step
  if (festiveDusk && dayClock.pin === null) {
    const synced = !atFestiveDusk()
    if (useDayControl.getState().synced !== synced) useDayControl.setState({ synced })
  }
  const dusk = dayClock.pin === null && atFestiveDusk()
  if (useDayControl.getState().dusk !== dusk) useDayControl.setState({ dusk })
  // find the segment; before the first look and after the last, the day wraps round
  let i = KEYS.length - 1
  for (let k = 0; k < KEYS.length - 1; k++) {
    if (u < KEYS[k + 1]!.u) {
      i = k
      break
    }
  }
  if (u < KEYS[0]!.u) {
    i = KEYS.length - 1
    u += 1
  }
  const a = KEYS[i]!
  const b = KEYS[(i + 1) % KEYS.length]!
  const au = a.u
  const bu = i === KEYS.length - 1 ? b.u + 1 : b.u
  const k = ease(THREE.MathUtils.clamp((u - au) / (bu - au), 0, 1))
  u %= 1

  day.u = u
  day.fog.copy(a.fog).lerp(b.fog, k)
  day.skyLow.copy(a.skyLow).lerp(b.skyLow, k)
  day.skyHigh.copy(a.skyHigh).lerp(b.skyHigh, k)
  day.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, k)
  day.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, k)
  day.hemiI = lerp(a.hemiI, b.hemiI, k)
  day.ambient.copy(a.ambient).lerp(b.ambient, k)
  day.ambientI = lerp(a.ambientI, b.ambientI, k)
  day.key.copy(a.key).lerp(b.key, k)
  day.keyI = lerp(a.keyI, b.keyI, k)
  day.keyPos.copy(a.keyPos).lerp(b.keyPos, k)
  day.fill.copy(a.fill).lerp(b.fill, k)
  day.fillI = lerp(a.fillI, b.fillI, k)
  day.lamp = lerp(a.lamp, b.lamp, k)
  day.stars = lerp(a.stars, b.stars, k)
  day.night = (day.stars + day.lamp) * 0.5
  const floor = isFestive() ? GLOW_FESTIVE_FLOOR : GLOW_DAY_FLOOR
  glowLevel.value = floor + (1 - floor) * day.lamp
  return day
}
