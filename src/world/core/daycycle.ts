import * as THREE from 'three'
import { P } from './palette'
import { create } from 'zustand'
import { rawMarketTime } from './phase'

/**
 * The one clock of light for the whole map. A full day is six phases of ten real minutes each (DAY_SECONDS):
 * evening, night, pre-dawn, sunrise, day and golden hour, and then back into evening. The visitor can jump to a
 * phase or lock the day on one (settings panel). There is exactly one time of day for the whole case: nothing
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
    hemiI: 1.05,
    ambient: c(P.dusk),
    ambientI: 0.26,
    key: c(P.beige),
    keyI: 1.15,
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
    hemiI: 0.78,
    ambient: c(P.nightDeep),
    ambientI: 0.16,
    key: c(P.coolLight),
    keyI: 1.28,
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

/** The day's phases, in order. Each lasts PHASE_LENGTH seconds of day time. */
export const DAY_PHASES = ['Evening', 'Night', 'Pre-dawn', 'Sunrise', 'Day', 'Golden Hour'] as const
export const DAY_PHASE_COUNT = DAY_PHASES.length
/** Real seconds one phase of the day lasts: 10 minutes. */
export const DAY_PHASE_SECONDS = 600
/** A whole day: six phases of ten minutes. */
export const DAY_SECONDS = DAY_PHASE_SECONDS * DAY_PHASE_COUNT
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

const ease = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** Shared uniform for every glow() material: 1 at night, near 0 by day, so all lamps, bulbs and lanterns switch together. */
export const glowLevel = { value: 1 }
const GLOW_DAY_FLOOR = 0.1

/**
 * The day's own clock. It runs on market time, so it follows the same hidden-tab catch-up, but is independent of
 * the 90 s evening phases that drive schedules and beats. `offset` shifts it (jump to a phase); `pin` freezes it
 * at a position (the visitor's lock, or the dev `pinDay`); null follows time.
 */
export const dayClock = { offset: 0, pin: null as number | null }

interface DayControl {
  /** The phase the visitor has locked the day to, or null while the day runs on its own. */
  locked: number | null
}
/** What the visitor chose in the settings panel; the HUD subscribes, nothing else needs to. */
export const useDayControl = create<DayControl>(() => ({ locked: null }))

/** Position in the day (0..1) at render-clock time t. */
export function dayPosition(t: number): number {
  if (dayClock.pin !== null) return dayClock.pin
  const raw = ((rawMarketTime(t) + dayClock.offset) / DAY_SECONDS) % 1
  return raw < 0 ? raw + 1 : raw
}

/** Phase index (0..DAY_PHASE_COUNT-1) of day position u. */
export function dayPhaseAt(u: number): number {
  return Math.min(DAY_PHASE_COUNT - 1, Math.floor(u * DAY_PHASE_COUNT))
}

/** Where the light sits still in phase i: the middle of its hold. */
const phaseCentre = (i: number) => (i + 0.5) / DAY_PHASE_COUNT

/** Where a phase's look is fully settled (the start of its hold). Jumping a running day here leaves most of the phase to watch. */
const phaseSettled = (i: number) => (i + (1 - HOLD) / 2) / DAY_PHASE_COUNT

/** Jump to phase i. If the day is locked it stays locked at the middle of the phase; otherwise it carries on from where its look settles. */
export function selectDayPhase(i: number, t: number): void {
  const phase = ((Math.round(i) % DAY_PHASE_COUNT) + DAY_PHASE_COUNT) % DAY_PHASE_COUNT
  const { locked } = useDayControl.getState()
  if (locked !== null) {
    dayClock.pin = phaseCentre(phase)
    useDayControl.setState({ locked: phase })
  }
  dayClock.offset += ((locked === null ? phaseSettled(phase) : phaseCentre(phase)) - dayPosition(t)) * DAY_SECONDS
  if (locked === null) dayClock.pin = null
}

/** Freeze the day on the phase it is in now, or let it run again from there. */
export function setDayLocked(locked: boolean, t: number): void {
  if (locked) {
    const phase = dayPhaseAt(dayPosition(t))
    dayClock.pin = phaseCentre(phase)
    useDayControl.setState({ locked: phase })
  } else {
    // resume from the frozen spot instead of snapping back to where the clock would have been
    if (dayClock.pin !== null) dayClock.offset += (dayClock.pin - ((rawMarketTime(t) + dayClock.offset) / DAY_SECONDS) % 1) * DAY_SECONDS
    dayClock.pin = null
    useDayControl.setState({ locked: null })
  }
}

/** Fills `day` for render-clock time t. Call exactly once per frame. */
export function tickDay(t: number): DayState {
  let u = dayPosition(t)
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
  glowLevel.value = GLOW_DAY_FLOOR + (1 - GLOW_DAY_FLOOR) * day.lamp
  return day
}
