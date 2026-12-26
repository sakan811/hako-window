import { create } from 'zustand'
import { chime } from '../../audio/ambience'
import { camInput } from './camInput'
import { interiorDef, roomFocus } from './interiors'
import { enterInterior, leaveSection, OVERVIEW_CENTER_X, OVERVIEW_CENTER_Z, overviewFit, rabbit, roomZoom, showSpot, viewSize } from './rabbit'
import { regionAt } from './regions'
import { sectionDef, type SectionId } from './sections'
import { useWorld, type GlideTarget } from './store'
import { TOUR_STOPS, type TourStop } from './tourStops'

/**
 * The guided tour: takes the visitor past every stop of core/tourStops.ts, district by district and room by room, with a card that
 * says what they are looking at (ui/TourUi.tsx). It only asks for what a visitor could do themselves: open a district, go inside,
 * look at a spot. `tickTour` (fx/EventFx.tsx, every frame) moves it along.
 *
 * Anyone may step off the tour at any time: moving the camera, following someone or going elsewhere sets `away`, and the tour waits
 * where it was until they come back to it.
 */
export type TourMode = 'off' | 'playing' | 'paused' | 'away'

interface TourState {
  mode: TourMode
  /** The stop on show, or being travelled to. While the tour is off: where it would carry on. */
  index: number
}

const KEY = 'hako-window.tour.stop'

function savedStop(): number {
  try {
    const i = TOUR_STOPS.findIndex((s) => s.id === localStorage.getItem(KEY))
    return Math.max(0, i)
  } catch {
    return 0
  }
}

export const useTour = create<TourState>(() => ({ mode: 'off', index: savedStop() }))

/** The tour's stretch through one district; the opening and closing looks at the whole case have none. */
export interface TourChapter {
  section: SectionId
  name: string
  /** Index of its first stop, and how many it has. */
  from: number
  count: number
}

export const TOUR_CHAPTERS: readonly TourChapter[] = TOUR_STOPS.reduce<TourChapter[]>((list, s, i) => {
  const last = list[list.length - 1]
  if (!s.section) return list
  if (last?.section === s.section) last.count++
  else list.push({ section: s.section, name: sectionDef(s.section)?.name ?? s.section, from: i, count: 1 })
  return list
}, [])

/** Seconds at a stop: the way there, a look round, and time to read at an easy pace. */
const stopSecs = (s: TourStop) => 4.5 + s.text.length / 17
/** Seconds the loading card takes for a new district or room. */
const CARD_S = 2

/** Minutes for stops `from` up to `to` (exclusive). */
export function tourMinutes(from = 0, to = TOUR_STOPS.length): number {
  let secs = 0
  for (let i = from; i < to; i++) {
    const s = TOUR_STOPS[i]!
    const before = TOUR_STOPS[i - 1]
    secs += stopSecs(s) + (before && before.section === s.section && before.room === s.room ? 0 : CARD_S)
  }
  return Math.max(1, Math.round(secs / 60))
}

/** Default tilt of the camera (the isometric 35 degrees, as CameraRig's reset). */
const PITCH = Math.atan2(20, 20 * Math.SQRT2)
/** Rad the camera turns while it stays at a stop, half to each side of the stop's own yaw. */
const TURN = 0.22
/** Room (px) the card takes at the bottom: subjects sit this much above the middle. */
const cardLift = () => Math.min(80, viewSize.h * 0.11)
/** A district opens this much further out, and the camera then moves in. */
const OPEN_WIDER = 0.8
/** Give up on a door that will not open after this long. */
const STUCK_S = 6

/** `go`: still to be asked for; `opening`: behind the loading card; `there`: at the stop (or gliding to it). */
let step: 'go' | 'opening' | 'there' = 'go'
/** Seconds spent in this step. */
let t = 0
/** The glide the tour asked for: any other one is the visitor's. */
let mine: GlideTarget | null = null
/** A panel is open over the picture (ui/Hud.tsx): the clock stands still. */
let held = false

/** The camera view of a stop on this screen. */
function viewOf(s: TourStop): GlideTarget {
  if (!s.section) return { x: OVERVIEW_CENTER_X, z: OVERVIEW_CENTER_Z, zoom: overviewFit.zoom, yaw: overviewFit.yaw, pitch: PITCH, slow: true }
  const at = s.room ? (roomFocus(s.room) ?? s) : s
  const def = sectionDef(s.section)!
  const zoom = s.room ? roomZoom(s.room) : Math.max(def.minZoom, Math.min((viewSize.w * 0.94) / s.fit, (viewSize.h * 1.25) / s.fit))
  const yaw = (s.yaw ?? 0) - TURN / 2
  // ground metres to look past the subject (away from the camera), so that its middle, not its foot, is in the free part of the screen
  const past = s.foot ? 0 : ((s.up ?? 0) * Math.cos(PITCH) - cardLift() / zoom) / Math.sin(PITCH)
  const x = at.x - past * Math.SQRT1_2 * (Math.cos(yaw) + Math.sin(yaw))
  const z = at.z + past * Math.SQRT1_2 * (Math.sin(yaw) - Math.cos(yaw))
  if (s.room) return { x, z, zoom, yaw, pitch: PITCH, slow: true }
  // CameraRig holds the focus inside the district: a glide past its edge would never arrive
  return { x: Math.min(def.maxX, Math.max(def.minX, x)), z: Math.min(def.maxZ, Math.max(def.minZ, z)), zoom, yaw, pitch: PITCH, slow: true }
}

const isHere = (s: TourStop) => rabbit.section === s.section && rabbit.id === (s.room ?? '')

/** Glide to a stop on the layer already on screen. */
function glide(s: TourStop) {
  const w = useWorld.getState()
  w.glideTo(viewOf(s))
  mine = useWorld.getState().glideTarget
}

/** Ask for the layer a stop is on; false while another one is still opening. */
function open(s: TourStop): boolean {
  if (!s.section) return leaveSection()
  if (s.room) return enterInterior(s.room)
  const v = viewOf(s)
  return showSpot({ ...v, zoom: (v.zoom ?? 0) * OPEN_WIDER, section: s.section })
}

function go(index: number, mode: TourMode) {
  const i = Math.min(TOUR_STOPS.length - 1, Math.max(0, index))
  step = 'go'
  t = 0
  mine = null
  camInput.drift = 0
  camInput.moved = false
  useTour.setState({ mode, index: i })
  try {
    localStorage.setItem(KEY, TOUR_STOPS[i]!.id)
  } catch {
    /* private mode or storage full: it just starts over next time */
  }
}

export const startTour = (index = 0) => go(index, 'playing')

/** Leave the tour where it is; it can be picked up again from there. */
export function endTour() {
  camInput.drift = 0
  const w = useWorld.getState()
  if (mine && w.glideTarget === mine) w.clearGlide()
  useTour.setState({ mode: 'off' })
}

/** On to the next stop. After the last one the tour is over. */
export function nextStop() {
  const { mode, index } = useTour.getState()
  if (mode === 'off') return
  if (index < TOUR_STOPS.length - 1) go(index + 1, mode === 'away' ? 'playing' : mode)
  else {
    endTour()
    useTour.setState({ index: 0 })
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* nothing was saved then */
    }
  }
}

export function prevStop() {
  const { mode, index } = useTour.getState()
  if (mode !== 'off') go(index - 1, mode === 'away' ? 'playing' : mode)
}

/** Pause and play; from `away`, back to the stop that was on. */
export function toggleTour() {
  const { mode, index } = useTour.getState()
  if (mode === 'playing') {
    camInput.drift = 0
    useTour.setState({ mode: 'paused' })
  } else if (mode === 'paused') useTour.setState({ mode: 'playing' })
  else if (mode === 'away') go(index, 'playing')
}

/** The visitor has taken the camera: the tour waits. */
export function stepAway() {
  const { mode } = useTour.getState()
  if (mode !== 'playing' && mode !== 'paused') return
  camInput.drift = 0
  const w = useWorld.getState()
  if (mine && w.glideTarget === mine) w.clearGlide()
  useTour.setState({ mode: 'away' })
}

export const holdTour = (on: boolean) => {
  held = on
}

const CHAPTER_CHIME = [523.3, 659.3, 784]

/** Per frame, with the seconds since the last one. */
export function tickTour(dt: number) {
  const { mode, index } = useTour.getState()
  if (mode !== 'playing' && mode !== 'paused') return
  const w = useWorld.getState()
  camInput.drift = 0
  // a move made in photo mode counts when the photo is done; one made behind the loading card is undone by it
  if (w.photo) return
  if (rabbit.phase !== 'steady') {
    camInput.moved = false
    return
  }
  if (camInput.moved) {
    stepAway()
    return
  }
  const s = TOUR_STOPS[index]!

  if (step === 'go') {
    t += dt
    if (isHere(s)) glide(s)
    else if (!open(s)) {
      if (t > STUCK_S) nextStop()
      return
    } else {
      step = 'opening'
      return
    }
    step = 'there'
    t = 0
    return
  }
  if (step === 'opening') {
    // it could not be opened (core/rabbit.ts gives up after a while): leave it out
    if (!isHere(s)) {
      nextStop()
      return
    }
    if (TOUR_STOPS[index - 1]?.section !== s.section) chime(CHAPTER_CHIME)
    glide(s)
    step = 'there'
    t = 0
    return
  }

  // someone to follow, another place, a saved view: the visitor has left the tour
  if (w.watching || !isHere(s) || (w.glideTarget && w.glideTarget !== mine)) {
    stepAway()
    return
  }
  if (mode === 'paused' || held) return
  const secs = stopSecs(s)
  t += dt
  if (s.section) camInput.drift = TURN / secs
  if (t >= secs) nextStop()
}

/** Dev hook (`__hako.tour`). */
export const tour = {
  stops: TOUR_STOPS,
  chapters: TOUR_CHAPTERS,
  state: () => ({ ...useTour.getState(), step, t }),
  start: startTour,
  next: nextStop,
  prev: prevStop,
  toggle: toggleTour,
  end: endTour,
  away: stepAway,
  /** Be at the current stop at once, without the glide (screenshots). */
  snap: () => {
    camInput.jump = viewOf(TOUR_STOPS[useTour.getState().index]!)
  },
  minutes: tourMinutes,
  /** The named area a stop shows. */
  regionOf: (s: TourStop) => (s.room ? (interiorDef(s.room)?.name ?? '') : s.section ? regionAt(s.x, s.z).name : ''),
}
