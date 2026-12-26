import { chime, requestCarol, softTone } from '../../audio/ambience'
import { lookUp, stopLooking } from '../sim/cues'
import { spawn } from '../interact/bursts'
import { LAYOUT } from './layout'
import { isChristmasMidnight } from './christmas'
import { isNewYearMidnight, yearBeginning } from './newYear'
import { day, dayClock, dayHours } from './daycycle'
import { marketTime, PHASE_COUNT, PHASE_SECONDS, skipMarketTo } from './phase'
import { useWorld } from './store'

/**
 * The evening's timed beats, keyed to the market clock (core/phase.ts: 3 phases of 90 s, looping).
 * `tickEvents(t)` runs once per frame (fx/EventFx.tsx) and fires every beat whose time it crossed since the last frame.
 * Beats with a visual part only bump a counter in `eventSignals`; the components that draw them (EventFx, SkyLanterns)
 * compare it with their own ref in useFrame, so nothing here re-renders React.
 */
export type BeatId = 'phase-chime' | 'hall-bell' | 'lantern-release' | 'fireworks' | 'sleigh' | 'midnight' | 'new-year'

export type Beat = {
  id: BeatId
  /** Phase it belongs to, or 'every' for a beat at the start of each phase. */
  phase: number | 'every'
  /** Seconds into the phase. */
  at: number
  label: string
}

export const BEATS: readonly Beat[] = [
  { id: 'phase-chime', phase: 'every', at: 0.5, label: 'a chime as the evening turns; a wave of light runs down the lamps' },
  { id: 'hall-bell', phase: 2, at: 4, label: 'the market hall bells ring for the late market' },
  { id: 'lantern-release', phase: 2, at: 10, label: 'a cluster of sky lanterns is let go from the hall plaza' },
  { id: 'fireworks', phase: 2, at: 22, label: 'soft fireworks bloom over the river' },
  { id: 'sleigh', phase: 'every', at: 35, label: 'a sleigh and reindeer circle overhead' },
]

/** Duration (ms) a quiet beat whisper stays visible before expiring. */
const WHISPER_DURATION_MS = 10_000

const BELLS_CENTER = LAYOUT.bells.reduce(
  (acc, b) => ({ x: acc.x + b.x / LAYOUT.bells.length, z: acc.z + b.z / LAYOUT.bells.length }),
  { x: 0, z: 0 },
)

// the phases loop every few minutes whatever the clock says (18:00 to pre-dawn), so no line here may name an hour
const PHASE_CHIME_LINES = [
  'A chime rings out — warm light ripples down the walkway lamps.',
  'The market settles — a gentle pulse of gold wakes the lamps.',
  'A low chime — warm lantern light sweeps along the path.',
] as const

function beatWhisperData(id: BeatId, phase: number): { text: string; x: number; z: number; zoom: number } {
  switch (id) {
    case 'phase-chime':
      return {
        text: day.lamp < 0.5 ? 'A chime rings out, and the market carries on.' : (PHASE_CHIME_LINES[phase % PHASE_CHIME_LINES.length] ?? PHASE_CHIME_LINES[0]),
        x: LAYOUT.bigTree.x,
        z: (LAYOUT.hallway.minZ + LAYOUT.hallway.maxZ) / 2,
        zoom: 32,
      }
    case 'hall-bell':
      return {
        text: 'The market hall bells ring softly over the square.',
        x: BELLS_CENTER.x,
        z: BELLS_CENTER.z,
        zoom: 64,
      }
    case 'lantern-release':
      return {
        text: 'Paper sky lanterns lift from the hall plaza into the night.',
        x: LAYOUT.marketHall.x,
        z: LAYOUT.marketHall.z - LAYOUT.marketHall.depth / 2 - 4,
        zoom: 32,
      }
    case 'fireworks':
      return {
        text: 'Soft fireworks bloom and drift above the river.',
        x: (LAYOUT.diorama.minX + LAYOUT.diorama.maxX) / 2,
        z: LAYOUT.river.z,
        zoom: 16, // the shells burst 13-17 m up: closer in, they are above the screen
      }
    case 'sleigh': {
      const { x, z } = useWorld.getState().focus
      return { text: 'Sleigh bells overhead. Look up!', x, z, zoom: 14 }
    }
    case 'midnight':
      return { text: 'Midnight, and every bell in the market is ringing. Merry Christmas!', x: LAYOUT.grove.x, z: LAYOUT.grove.z, zoom: 20 }
    case 'new-year':
      return {
        text: `Happy New Year! Welcome to ${yearBeginning()}, and look at those fireworks.`,
        x: (LAYOUT.diorama.minX + LAYOUT.diorama.maxX) / 2,
        z: LAYOUT.river.z,
        zoom: 14,
      }
  }
}

/** Counters and timestamps the drawing side watches. `*At` are render-clock seconds (three's elapsedTime). */
export const eventSignals = {
  /** time of the last phase chime, and the phase it opened (drives the lamp light wave) */
  pulseAt: -1e9,
  pulsePhase: 0,
  /** bumped once per lantern release / fireworks show */
  lanterns: 0,
  fireworks: 0,
  fireworksAt: -1e9,
  /** the show is the long one of New Year */
  fireworksGrand: false,
  /** bumped once per sleigh flight (fx/SleighFlight.tsx) */
  sleigh: 0,
}

// one rising chord per phase: early (bright), middle (warm), late (low and round)
const PHASE_CHORDS = [
  [523.25, 659.25, 783.99, 1046.5],
  [440.0, 554.37, 659.25, 880.0],
  [392.0, 493.88, 587.33, 783.99],
] as const

function ringHallBells() {
  const chords = [
    [261.63, 329.63, 392.0],
    [293.66, 369.99, 440.0],
    [261.63, 329.63, 392.0, 523.25],
  ]
  chords.forEach((c, i) =>
    setTimeout(() => {
      chime(c)
      for (const b of LAYOUT.bells) spawn({ kind: 'note', x: b.x, y: b.y - 0.6, z: b.z, n: 2 })
    }, i * 1400),
  )
}

/** About how long the New Year show runs (s, fx/EventFx.tsx). */
const GRAND_SECS = 62

function startFireworks(t: number, grand = false): void {
  eventSignals.fireworks++
  eventSignals.fireworksAt = t
  eventSignals.fireworksGrand = grand
}

/** Run one beat now (the clock calls this; `__hako.fireBeat` too). `t` is the render clock. */
export function fireBeat(id: BeatId, t: number, phase = 0): void {
  switch (id) {
    case 'phase-chime':
      eventSignals.pulseAt = t
      eventSignals.pulsePhase = phase
      chime([...(PHASE_CHORDS[phase % PHASE_CHORDS.length] ?? PHASE_CHORDS[0])])
      break
    case 'hall-bell':
      ringHallBells()
      break
    case 'lantern-release':
      eventSignals.lanterns++
      softTone(392, 1.4)
      break
    case 'fireworks':
      startFireworks(t)
      break
    case 'sleigh':
      eventSignals.sleigh++
      lookUp('sleigh', { status: 'waving at the sleigh', line: 'Listen, bells! Up there, look, look!', emotes: ['wave', 'lookup', 'cheer'] }, 18, () => true)
      break
    case 'midnight':
      ringHallBells()
      requestCarol('Silent Night')
      eventSignals.pulseAt = t
      startFireworks(t)
      eventSignals.sleigh++
      break
    case 'new-year':
      ringHallBells()
      requestCarol('Auld Lang Syne')
      eventSignals.pulseAt = t
      eventSignals.lanterns++
      startFireworks(t, true)
      lookUp('new-year', { status: 'cheering in the New Year', line: 'Happy New Year! Happy New Year, everyone!', emotes: ['cheer', 'clap', 'lookup', 'wave', 'laugh'] }, 45, () => true)
      break
  }
  // the sleigh comes by every phase; it is announced once an evening, then it is there for whoever looks up
  if (id === 'sleigh' && phase !== 0) return
  // the midnight greeting is not cut short by the next chime, and nor is the note of a sight that has just begun
  const showing = useWorld.getState().eventWhisper
  const midnight = id === 'midnight' || id === 'new-year'
  if (showing && (showing.id === 'midnight' || showing.id === 'new-year' || (showing.sight && !midnight)) && Date.now() < showing.expiresAt) return
  const w = beatWhisperData(id, phase)
  useWorld.getState().setEventWhisper({
    id,
    text: w.text,
    x: w.x,
    z: w.z,
    zoom: w.zoom,
    expiresAt: Date.now() + WHISPER_DURATION_MS,
  })
}

const CYCLE = PHASE_SECONDS * PHASE_COUNT
let last: number | null = null
let lastHour: number | null = null
let lastOffset = 0

/** True when a time `offset (mod period)` lies in (from, to]. */
function crossed(from: number, to: number, period: number, offset: number): boolean {
  const k = Math.floor((to - offset) / period)
  const at = k * period + offset
  return at > from && at <= to
}

/** The last seconds of the year that are counted, and how many of them get a stroke each. */
const COUNTDOWN_S = 60
const LAST_STROKES = 10
/** How long the greeting stays up after midnight (ms). */
const GREETING_MS = 9000
let greetUntil = 0

/** Greet the new year: the beat, and the greeting in place of the numbers. */
function strikeNewYear(t: number): void {
  greetUntil = Date.now() + GREETING_MS
  useWorld.setState({ countdown: 0 })
  fireBeat('new-year', t)
}

/** Count down the last minute before New Year's midnight on the day clock at `hour`; a held clock counts nothing. */
function stepCountdown(hour: number, t: number): void {
  const { countdown: shown } = useWorld.getState()
  const left = Math.ceil((24 - hour) * 3600)
  const counting =
    dayClock.pin === null && left <= COUNTDOWN_S && isNewYearMidnight(dayClock.offset !== 0, new Date(Date.now() + left * 1000))
  if (!counting) {
    // the greeting stays its time, unless the clock is moved away
    if (shown !== null && (shown > 0 || Date.now() >= greetUntil || hour > 1)) {
      // called off: nobody goes on counting
      if (shown > 0) stopLooking('countdown')
      useWorld.setState({ countdown: null })
    }
    return
  }
  if (shown === left) return
  if (!shown) {
    // the market must not be closing for the night: midnight comes 65 s into the middle phase, and its bells soon after
    skipMarketTo(1, 5 + COUNTDOWN_S - left, t)
    lookUp('countdown', { status: 'counting down to midnight', line: 'Nearly midnight! Is everybody ready?', emotes: ['lookup', 'cheer', 'clap', 'lookup'] }, left, () => true)
  }
  if (left <= LAST_STROKES) chime([left % 2 ? 523.25 : 659.25])
  useWorld.setState({ countdown: left })
}

/** Fire the beats crossed since the last call. A jump of more than 3 s (hidden tab, dev skip) fires nothing. */
export function tickEvents(t: number): void {
  const whisper = useWorld.getState().eventWhisper
  if (whisper && Date.now() >= whisper.expiresAt) useWorld.getState().setEventWhisper(null)

  // midnight (Christmas, New Year) follows the day clock the HUD and Elizabeth Tower show, not the market's 90 s phases
  const hour = dayHours()
  // it has to run through midnight: moving the slider past it does not count. A tab hidden before midnight and opened
  // again within minutes after it still gets the bells
  const ran = dayClock.pin === null && dayClock.offset === lastOffset
  lastOffset = dayClock.offset
  const chosen = dayClock.offset !== 0
  stepCountdown(hour, t)
  if (ran && lastHour !== null && lastHour > 12 && hour < 0.1) {
    if (isNewYearMidnight(chosen)) strikeNewYear(t)
    else if (isChristmasMidnight(chosen)) fireBeat('midnight', t)
  }
  // a held clock does not run up to midnight, so letting go of it just after does not count either
  lastHour = dayClock.pin === null ? hour : null

  const now = marketTime(t)
  const prev = last
  last = now
  if (prev === null || now - prev > 3 || now <= prev) return
  // fireworks and sky lanterns only make sense in the dark: the day clock (core/daycycle.ts) decides
  const dark = day.lamp >= 0.5
  const grandShow = eventSignals.fireworksGrand && t - eventSignals.fireworksAt < GRAND_SECS
  // nothing talks over the countdown
  if (useWorld.getState().countdown !== null) return
  for (const b of BEATS) {
    if (!dark && (b.id === 'fireworks' || b.id === 'lantern-release')) continue
    // the ordinary show and lanterns would cut the ones of New Year short
    if (grandShow && (b.id === 'fireworks' || b.id === 'lantern-release')) continue
    if (b.phase === 'every') {
      if (crossed(prev, now, PHASE_SECONDS, b.at)) fireBeat(b.id, t, Math.floor(now / PHASE_SECONDS) % PHASE_COUNT)
    } else if (crossed(prev, now, CYCLE, b.phase * PHASE_SECONDS + b.at)) {
      fireBeat(b.id, t, b.phase)
    }
  }
}
