import * as THREE from 'three'
import { P } from './palette'
import { marketTime } from './phase'

/**
 * The one clock of light for the whole map. A full day lasts DAY_SECONDS of market time (two evening loops):
 * it opens on the early evening, runs through night to a blue pre-dawn, sunrise, a short pale day and a golden
 * afternoon, and then slides back into evening. There is exactly one time of day for the whole case: nothing
 * that reads it depends on where the camera looks or which building it is zoomed into.
 *
 * `tickDay(t)` runs once per frame (from fx/Lighting.tsx) and fills the shared `day` state; everything else
 * (lamps, glow pools, sky, stars, case backdrop) only reads `day`.
 */
export const DAY_SECONDS = 540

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

// Night keys keep the original three-phase evening moods, so the default look is unchanged.
const KEYS: readonly Key[] = [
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
    u: 0.17,
    fog: c(P.nightDeep),
    skyLow: c(P.night),
    skyHigh: c(P.nightDeep),
    hemiSky: c(P.dusk),
    hemiGround: c(P.clayDeep),
    hemiI: 0.95,
    ambient: c(P.night),
    ambientI: 0.25,
    key: c(P.coolLight),
    keyI: 1.2,
    keyPos: MOON,
    fill: c(P.warmLight),
    fillI: 0.35,
    lamp: 1,
    stars: 1,
  },
  {
    u: 0.5,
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
    u: 0.68,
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
    u: 0.76,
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
    u: 0.84,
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
    u: 0.93,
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
  // sunset into the opening evening: lamps come on
  {
    u: 0.98,
    fog: c(P.dusk),
    skyLow: c(P.tangerine),
    skyHigh: c(P.dusk),
    hemiSky: c(P.dawn),
    hemiGround: c(P.clayLight),
    hemiI: 1.1,
    ambient: c(P.dusk),
    ambientI: 0.28,
    key: c(P.tangerine),
    keyI: 0.9,
    keyPos: v(-30, 12, 20),
    fill: c(P.warmLight),
    fillI: 0.3,
    lamp: 0.8,
    stars: 0.15,
  },
]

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

/** Dev-only: `u` of the clock, or null to follow market time. */
export const dayClock = { pin: null as number | null }

/** Position in the day (0..1) at render-clock time t. */
export function dayPosition(t: number): number {
  if (dayClock.pin !== null) return dayClock.pin
  const raw = (marketTime(t) / DAY_SECONDS) % 1
  return raw < 0 ? raw + 1 : raw
}

/** Fills `day` for render-clock time t. Call exactly once per frame. */
export function tickDay(t: number): DayState {
  const u = dayPosition(t)
  // find the segment; the last key wraps round to the first
  let i = KEYS.length - 1
  for (let k = 0; k < KEYS.length - 1; k++) {
    if (u < KEYS[k + 1]!.u) {
      i = k
      break
    }
  }
  const a = KEYS[i]!
  const b = KEYS[(i + 1) % KEYS.length]!
  const bu = i === KEYS.length - 1 ? 1 : b.u
  const k = ease(THREE.MathUtils.clamp((u - a.u) / (bu - a.u), 0, 1))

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
