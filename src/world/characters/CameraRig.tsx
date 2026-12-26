import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera, Vector3 } from 'three'
import { useWorld, POSTCARDS, type GlideTarget } from '../core/store'
import { useSettings } from '../core/settings'
import { LAYOUT } from '../core/layout'
import { camInput, TAP_CLICK_MS, tapPick } from '../core/camInput'
import { debug } from '../core/debug'
import { createWheelReader } from '../core/wheelInput'
import { motion } from '../core/motion'
import { roomFocus, interiorAt, interiorDef } from '../core/interiors'
import {
  OVERVIEW_CENTER_X,
  OVERVIEW_CENTER_Z,
  OVERVIEW_ZOOM,
  overviewFit,
  roomMinZoom,
  ROOM_PAN,
  rabbit,
  roomZoom,
  showSpot,
  stepOut,
  tickRabbit,
  toggleInterior,
  viewSize,
} from '../core/rabbit'
import { showsIn, sectionDef } from '../core/sections'
import { rideSeatPose } from '../props/rideState'
import { sim } from '../sim/core'
import { setCaseZoomScale } from '../scenery/displayCaseShared'
import { npcPoses } from './npcPoses'

/** Orbit distance from the focus (the old fixed (20, 20, 20) offset); pitch sets how it splits into height and radius. */
const CAM_DIST = 20 * Math.sqrt(3)
/** Default elevation: the classic isometric ~35 deg of the (20, 20, 20) offset. */
const PITCH_DEFAULT = Math.atan2(20, 20 * Math.SQRT2)
const PITCH_MIN = MathUtils.degToRad(15)
const PITCH_MAX = MathUtils.degToRad(80)
const PITCH_KEY_SPEED = 0.9 // rad/s while PageUp / PageDown is held
const ZOOM_DEFAULT = 38
/** Low enough to pull back and see the whole 112 x 189 display case on its table. */
const MIN_ZOOM = 4
/** Close-up at about figure height. */
const MAX_ZOOM = 120
/** On the hub, how far the focus may leave the centre of the case (share of its half size) with the whole case in view... */
const HUB_PAN_FIT = 0.4
/** ...growing to the full case at this many times that zoom, so the case never slides off the screen. */
const HUB_PAN_FULL_AT = 2.5
const ROTATE_KEY_SPEED = 1.6 // rad/s while Q / R is held
const DRAG_ROTATE = 0.006 // rad per px of right-button drag (horizontal: orbit, vertical: tilt)
/** Keyboard pan speed in screen pixels per second, so it feels the same at every zoom; Shift multiplies it. */
const PAN_KEY_PX = 420
const PAN_FAST = 2.5
/** A press that moves less than this (px) is a click (select a person), not a drag. */
const DRAG_PX = 6
/** Wheel / pinch zoom stays anchored on the cursor for this long after the last tick. */
const WHEEL_ANCHOR_S = 0.6
/** Zoom per px of wheel travel (one notch, about 100 px, is 15%) and of a touchpad pinch. */
const WHEEL_ZOOM = 0.0014
const PINCH_ZOOM = 0.01
/** The most one wheel event may zoom (px): a fast spin arrives as one big event. */
const WHEEL_MAX_PX = 480
/** Shift + scroll: rad per px. */
const SCROLL_ROTATE = 0.004
/** A two-finger scroll this long (px) pans, and lets go of the person being followed. */
const SCROLL_SLOP_PX = 4
const SCROLL_RELEASE_PX = 30
/** Easing rate (per second) of a slow glide, and the seconds it takes to get going. */
const SLOW_GLIDE = 1.7
const SLOW_START_S = 0.9
const SNAP = Math.PI / 4
/** Zoom speed (e-folds per second) of the + / - keys and the on-screen zoom buttons. */
const ZOOM_KEY_RATE = 1.3
/** A second tap / click within this long and this close (px) is a double-tap: zoom in, or back out. */
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_PX = 28
const DOUBLE_TAP_ZOOM = 1.9
/** A finger that stays within this (px) of where it landed, for less than TOUCH_TAP_MS, is a tap. */
const TOUCH_SLOP_PX = 16
const TOUCH_TAP_MS = 600
const TOUCH_DOUBLE_TAP_PX = 48
/** Tap, then hold and drag: zoom per px, down for closer (the one-handed zoom of map apps). */
const TAP_DRAG_ZOOM = 0.008
/** Two fingers down and up again within this long, without moving: zoom out. */
const TWO_TAP_MS = 350
/** A tap picks the nearest person within this many px on screen. */
const TAP_PICK_PX = 24
/** Below this zoom people are specks: a tap on the model should not follow someone at random. */
const TAP_PICK_MIN_ZOOM = 10
/** Two fingers: each must move this far before the gesture is read as a tilt or a pinch / pan / twist. */
const TWO_DECIDE_PX = 10
/** One finger moving this far while the other rests is a pinch. */
const TWO_ONE_SIDED_PX = 24
/** Twist dead zone (rad), wider once the gesture is clearly a pinch, so zooming does not rotate by accident. */
const TWIST_SLOP = 0.21
const TWIST_SLOP_PINCHING = 0.42
/** Two-finger vertical swipe: rad of tilt per px. */
const TOUCH_TILT = 0.0045
/** Touch flings: minimum speed (px/s) and decay per second (longer coast than the mouse). */
const FLING_MIN = 150
const FLING_DECAY_TOUCH = 5
const FLING_DECAY_MOUSE = 7.5
/** Projected size of the display case seen from the default 45 deg yaw, with a little margin: what the screen must fit. */
const CASE_SPAN = (LAYOUT.diorama.maxX - LAYOUT.diorama.minX + LAYOUT.diorama.maxZ - LAYOUT.diorama.minZ) * Math.SQRT1_2
const CASE_FIT_W = CASE_SPAN * 1.06
// the view centres on the ground, so the glass above it counts on both sides
const CASE_FIT_H = (CASE_SPAN * Math.sin(PITCH_DEFAULT) + 2 * LAYOUT.diorama.glassTop * Math.cos(PITCH_DEFAULT)) * 1.03
/** On a tall screen the overview is turned by this much: the long case then stands upright in it, half as large again. */
const TALL_YAW = -Math.PI / 6
const TALL_ASPECT = 0.75
/** The same two sizes seen from there. */
const TALL_CASE = (() => {
  const w = LAYOUT.diorama.maxX - LAYOUT.diorama.minX
  const d = LAYOUT.diorama.maxZ - LAYOUT.diorama.minZ
  const a = Math.PI / 4 + TALL_YAW
  return {
    w: (w * Math.cos(a) + d * Math.sin(a)) * 1.06,
    h: ((w * Math.sin(a) + d * Math.cos(a)) * Math.sin(PITCH_DEFAULT) + 2 * LAYOUT.diorama.glassTop * Math.cos(PITCH_DEFAULT)) * 1.03,
  }
})()
/** Clip planes (App.tsx sets the usual ones): a tall overview sees much further up and down the gallery. */
const CLIP = [-150, 300] as const
const CLIP_TALL = [-600, 900] as const
const projected = new Vector3()
/** Two fingers must slide this far (px) together before they let go of the person being followed. */
const PINCH_PAN_RELEASE_PX = 24
const ZOOM_IN_KEYS = ['Equal', 'NumpadAdd'] as const
const ZOOM_OUT_KEYS = ['Minus', 'NumpadSubtract'] as const
/** Letters next to WASD double for the keys a small laptop keyboard hides behind Fn. */
const TILT_UP_KEYS = ['PageUp', 'KeyF'] as const
const TILT_DOWN_KEYS = ['PageDown', 'KeyV'] as const
const ORBIT_RIGHT_KEYS = ['KeyR', 'KeyE'] as const
const VIEW_KEYS = new Set<string>(['KeyQ', ...ORBIT_RIGHT_KEYS, ...TILT_UP_KEYS, ...TILT_DOWN_KEYS])
const HOME_KEYS = new Set(['Home', 'Digit0', 'Numpad0'])
const PAN_KEYS = new Set(['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'])
/** Keys a focused HUD control (range, select) handles itself. */
const CONTROL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Home', 'End', 'PageUp', 'PageDown'])
const POSTCARD_KEYS: Record<string, number> = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Digit4: 3,
  Digit5: 4,
  Digit6: 5,
  Numpad1: 0,
  Numpad2: 1,
  Numpad3: 2,
  Numpad4: 3,
  Numpad5: 4,
  Numpad6: 5,
}
const MULTI_SCRIPTS = new Set(['chat', 'group3', 'buy', 'meeting', 'groupPhoto', 'closingStroll', 'brazierWarm'])
const SOCIAL_SCRIPTS = new Set([
  'chat',
  'group3',
  'buy',
  'meeting',
  'groupPhoto',
  'closingStroll',
  'brazierWarm',
  'shrineBow',
  'invite',
  'snowballs',
  'tag',
  'strollTogether',
  'skatePair',
  'skateFall',
])

const held = (k: Set<string>, a: string, b: string) => k.has(a) || k.has(b)

function buildCycleList(watchingId: string | null, fx: number, fz: number): string[] {
  if (!rabbit.section) return []
  const seen = new Set<string>()
  const out: string[] = []
  const push = (id: string) => {
    if (seen.has(id)) return
    const a = sim.agents.get(id)
    if (!a || a.gone) return
    if (!showsIn(rabbit.section, a.x, a.z)) return
    seen.add(id)
    out.push(id)
  }

  if (watchingId) {
    push(watchingId)
    const cur = sim.agents.get(watchingId)
    if (cur?.script && cur.script.name !== 'life') {
      for (const m of cur.script.cast) push(m.id)
    }
    if (cur) {
      for (const fid of cur.person.friends) push(fid)
    }
  }

  for (const s of sim.scripts) {
    if (SOCIAL_SCRIPTS.has(s.name) || s.name.startsWith('story-')) {
      for (const m of s.cast) push(m.id)
    }
  }
  for (const s of sim.scripts) {
    if (s.name !== 'life') {
      for (const m of s.cast) push(m.id)
    }
  }
  for (const a of sim.agents.values()) {
    if (a.person.plays) push(a.id)
  }

  if (out.length <= (watchingId ? 1 : 0)) {
    const rest = [...sim.agents.values()]
      .filter((a) => !a.gone && (a.person.roams || a.def.route.kind === 'wander'))
      .sort((a, b) => Math.hypot(a.x - fx, a.z - fz) - Math.hypot(b.x - fx, b.z - fz))
    for (const a of rest) push(a.id)
  }
  return out
}

/** x0 / y0: where this finger was when the current two-finger gesture began. */
type Ptr = { x: number; y: number; x0: number; y0: number; button: number; touch: boolean; orbit: boolean }

/** Safari's own pinch events (macOS touchpads): no other browser has them, and TypeScript does not know them. */
type SafariGesture = UIEvent & { scale: number; rotation: number; clientX: number; clientY: number }

/** idle; press: maybe a tap; pan: one finger; zoom: tap, then drag; wait: a finger left over from two; two: undecided; move: pinch / pan / twist; tilt. */
type TouchMode = 'idle' | 'press' | 'pan' | 'zoom' | 'wait' | 'two' | 'move' | 'tilt'

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Where a person is drawn, projected to canvas px; returns the distance from (px, py) to their standing body. */
function tapDistance(camera: OrthographicCamera, x: number, y: number, z: number, w: number, h: number, px: number, py: number) {
  projected.set(x, y + 0.15, z).project(camera)
  const ax = ((projected.x + 1) / 2) * w
  const ay = ((1 - projected.y) / 2) * h
  projected.set(x, y + 1.5, z).project(camera)
  const bx = ((projected.x + 1) / 2) * w - ax
  const by = ((1 - projected.y) / 2) * h - ay
  const len2 = bx * bx + by * by
  const t = len2 > 0 ? MathUtils.clamp(((px - ax) * bx + (py - ay) * by) / len2, 0, 1) : 0
  return Math.hypot(px - ax - bx * t, py - ay - by * t)
}

/** The visible person nearest to a tap (canvas px), or null. */
function pickPerson(camera: OrthographicCamera, w: number, h: number, px: number, py: number): string | null {
  if (camera.zoom < TAP_PICK_MIN_ZOOM) return null
  let best: string | null = null
  let bestD = TAP_PICK_PX
  for (const a of sim.agents.values()) {
    if (a.gone) continue
    if (!rabbit.section) return null
    let x = a.x
    let y = a.y
    let z = a.z
    if (a.ride) {
      const pose = rideSeatPose(a.ride.kind, a.ride.slot)
      x = pose.x
      y = pose.y
      z = pose.z
    } else {
      // people outside the active district or inside a walled building cannot be picked from here
      if (!rabbit.id && !showsIn(rabbit.section, x, z)) continue
      if (interiorAt(x, z, 0.2, !rabbit.id) !== (rabbit.id || null)) continue
    }
    const d = tapDistance(camera, x, y, z, w, h, px, py)
    if (d < bestD) {
      bestD = d
      best = a.id
    }
  }
  return best
}

/**
 * The free camera, the only point of view: an orthographic orbit around a focus point on the ground.
 * Mouse: left-drag pans, right-drag orbits (sideways) and tilts (up/down), wheel zooms toward the cursor.
 * Touchpad: two-finger scroll pans, pinch zooms toward the cursor, Shift + scroll orbits and tilts (core/wheelInput.ts tells it from a wheel).
 * Touch (map-app style): one finger pans (the ground stays under it) and flings; two fingers pinch to zoom about their
 * midpoint, twist to orbit (after a dead zone) and pan; a parallel vertical two-finger swipe tilts; a tap follows the
 * nearest person, a double-tap zooms, tap-then-drag zooms with one finger, a two-finger tap zooms out.
 * Keys: WASD / arrows pan (Shift faster), Q / R (or E) orbit, Z / X snap-orbit, F / V or PageUp / PageDown tilt, Home or 0 resets, Esc stops following,
 * 1-6 glide to curated postcards, [ / ] cycle followed NPC across active scenes and friends.
 * Clicking a person (Npcs) sets `watching`: the focus then eases after them (or their active scene midpoint) until a pan, Esc or a click on empty ground.
 * Writes the focus to `useWorld.getState().focus` every frame (mutated in place, no re-renders).
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const setEvents = useThree((s) => s.setEvents)

  // three starts an orthographic pick ray at the camera's own plane, but this camera also draws what lies behind it
  // (near < 0, App.tsx): start the ray at the near plane, or the near side of the case shows but cannot be hovered or clicked
  useEffect(() => {
    setEvents({
      compute: (event, state) => {
        state.pointer.set((event.offsetX / state.size.width) * 2 - 1, -(event.offsetY / state.size.height) * 2 + 1)
        state.raycaster.setFromCamera(state.pointer, state.camera)
        const { ray } = state.raycaster
        if (state.camera instanceof OrthographicCamera) ray.origin.addScaledVector(ray.direction, state.camera.near)
      },
    })
  }, [setEvents])

  const target = useRef<{ x: number; z: number }>({ x: OVERVIEW_CENTER_X, z: OVERVIEW_CENTER_Z })
  const zoomTarget = useRef(OVERVIEW_ZOOM)
  const yawTarget = useRef(0)
  const yaw = useRef(0)
  const pitchTarget = useRef(PITCH_DEFAULT)
  const pitch = useRef(PITCH_DEFAULT)
  // wheel / pinch anchor: cursor offset from the canvas centre (px) and when it expires (performance.now ms)
  const anchor = useRef({ sx: 0, sy: 0, until: 0 })
  // screen-space pan accumulated by pointer events, applied (and cleared) on the next frame: right px, down px
  const dragPan = useRef({ x: 0, y: 0 })
  // release coast velocities (screen px/s for pan, rad/s for orbit/tilt)
  const panVel = useRef({ x: 0, y: 0 })
  const rotVel = useRef({ yaw: 0, pitch: 0 })
  const prevGlide = useRef<GlideTarget | null>(null)
  const glideAge = useRef(0)
  const prevWatching = useRef<string | null>(null)
  const cycleCache = useRef<{ list: string[]; lastId: string | null; builtAt: number }>({
    list: [],
    lastId: null,
    builtAt: 0,
  })
  // touch gesture movement not yet applied: canvas px from the centre (from -> to), zoom factor, orbit and tilt (rad)
  const gesture = useRef({ pending: false, x0: 0, y0: 0, x1: 0, y1: 0, k: 1, yaw: 0, pitch: 0 })
  // viewport-dependent limits; phones need to zoom further out to fit the case, and start a little wider
  const view = useRef({ w: 0, h: 0, compact: false, minZoom: MIN_ZOOM, homeZoom: ZOOM_DEFAULT })
  const flingDecay = useRef(FLING_DECAY_MOUSE)
  // the visitor is zooming out: on the hub, once the whole case is in view, it eases back to the middle
  const framing = useRef(false)
  const keys = useRef<Set<string>>(null as unknown as Set<string>)
  keys.current ??= new Set<string>()

  /** Home / the touch reset button: back to the default framing. Only touches refs and the store, so one copy serves both. */
  const resetView = () => {
    camInput.moved = true
    const w = useWorld.getState()
    if (w.watching) w.setWatching(null)
    if (w.glideTarget) w.clearGlide()
    panVel.current.x = 0
    panVel.current.y = 0
    rotVel.current.yaw = 0
    rotVel.current.pitch = 0
    yawTarget.current = Math.round(yaw.current / (Math.PI * 2)) * Math.PI * 2
    pitchTarget.current = PITCH_DEFAULT
    zoomTarget.current = view.current.homeZoom
    gesture.current.pending = false
    anchor.current.until = 0
    if (rabbit.id) {
      // inside a room, "home" means the room's own framing (nudged toward its annex)
      const def = interiorDef(rabbit.id)
      const at = roomFocus(rabbit.id) ?? def
      if (def && at) camInput.jump = { x: at.x, z: at.z, zoom: roomZoom(rabbit.id), yaw: 0, pitch: PITCH_DEFAULT }
      return
    }
    if (rabbit.section) {
      // inside a district, "home" means that district's framing
      const sdef = sectionDef(rabbit.section)
      if (sdef) camInput.jump = { x: sdef.cx, z: sdef.cz, zoom: sdef.defaultZoom, yaw: 0, pitch: PITCH_DEFAULT }
      return
    }
    zoomTarget.current = overviewFit.zoom
    w.glideTo({ x: OVERVIEW_CENTER_X, z: OVERVIEW_CENTER_Z, zoom: overviewFit.zoom, yaw: overviewFit.yaw, pitch: PITCH_DEFAULT })
  }

  /** [ / ] and the HUD's previous / next buttons: follow another person. */
  const cycleWatch = (dir: -1 | 1) => {
    const w = useWorld.getState()
    const nowMs = performance.now()
    const cache = cycleCache.current
    const valid = w.watching !== null && w.watching === cache.lastId && cache.list.length > 1 && nowMs - cache.builtAt < 20000
    const list = valid ? cache.list : buildCycleList(w.watching, w.focus.x, w.focus.z)
    if (list.length === 0) return
    let nextIdx = dir > 0 ? 0 : list.length - 1
    if (w.watching) {
      const curIdx = list.indexOf(w.watching)
      nextIdx = ((curIdx < 0 ? 0 : curIdx) + dir + list.length) % list.length
    }
    const nextId = list[nextIdx]!
    cycleCache.current = { list, lastId: nextId, builtAt: valid ? cache.builtAt : nowMs }
    panVel.current.x = 0
    panVel.current.y = 0
    rotVel.current.yaw = 0
    rotVel.current.pitch = 0
    w.setWatching(nextId)
    if (zoomTarget.current < view.current.homeZoom) zoomTarget.current = view.current.homeZoom
  }

  useEffect(() => {
    if (camera instanceof OrthographicCamera) zoomTarget.current = camera.zoom
    const el = gl.domElement
    const ptrs = new Map<number, Ptr>()
    // travel of the current mouse press, to tell a click from a drag
    let travel = 0
    let maxPtrs = 0
    const lastTap = { t: 0, x: 0, y: 0, pick: null as string | null }
    const motionSample = { t: 0, vx: 0, vy: 0, kind: null as 'pan' | 'rot' | null }
    // the running touch gesture
    const touchState = {
      mode: 'idle' as TouchMode,
      multi: false,
      // this press follows a tap: dragging it zooms
      again: false,
      // both fingers of a pair lifted without moving
      twoTap: false,
      downT: 0,
      // where the single finger landed, and where it was last read
      sx: 0,
      sy: 0,
      lx: 0,
      ly: 0,
      // two fingers: span, angle and midpoint at the start and at the last read
      d0: 0,
      a0: 0,
      mx0: 0,
      my0: 0,
      ld: 0,
      la: 0,
      lmx: 0,
      lmy: 0,
      twisting: false,
      // how much the whole gesture has zoomed (one read jitters around 1)
      zoomed: 1,
    }
    // recent one-finger positions, for the fling speed
    const trail = { n: 0, t: new Float64Array(8), x: new Float64Array(8), y: new Float64Array(8) }
    // what the last touch tap selected: re-applied on the click that follows, after R3F's own click handling

    const clearVel = () => {
      panVel.current.x = 0
      panVel.current.y = 0
      rotVel.current.yaw = 0
      rotVel.current.pitch = 0
      motionSample.vx = 0
      motionSample.vy = 0
      motionSample.kind = null
    }
    const cancelGlide = () => {
      camInput.moved = true
      const w = useWorld.getState()
      if (w.glideTarget) w.clearGlide()
    }
    const releaseFollow = () => {
      const w = useWorld.getState()
      if (w.watching) w.setWatching(null)
    }
    // queue a touch movement (client px) for the next frame
    const moveGesture = (fromX: number, fromY: number, toX: number, toY: number, k: number, dYaw: number, dPitch: number) => {
      const g = gesture.current
      const r = el.getBoundingClientRect()
      const ox = r.left + r.width / 2
      const oy = r.top + r.height / 2
      if (!g.pending) {
        g.pending = true
        g.x0 = fromX - ox
        g.y0 = fromY - oy
        g.k = 1
        g.yaw = 0
        g.pitch = 0
      }
      g.x1 = toX - ox
      g.y1 = toY - oy
      g.k *= k
      g.yaw += dYaw
      g.pitch += dPitch
      anchor.current.until = 0
    }
    const firstTwo = () => {
      const it = ptrs.values()
      return [it.next().value as Ptr, it.next().value as Ptr] as const
    }
    const startTwo = () => {
      const [a, b] = firstTwo()
      a.x0 = a.x
      a.y0 = a.y
      b.x0 = b.x
      b.y0 = b.y
      const t = touchState
      t.mode = 'two'
      t.multi = true
      t.twisting = false
      t.zoomed = 1
      framing.current = false
      t.d0 = Math.hypot(b.x - a.x, b.y - a.y)
      t.a0 = Math.atan2(b.y - a.y, b.x - a.x)
      t.mx0 = (a.x + b.x) / 2
      t.my0 = (a.y + b.y) / 2
    }
    const waitAt = (p: Ptr) => {
      touchState.mode = 'wait'
      touchState.sx = p.x
      touchState.sy = p.y
    }
    const pushTrail = (time: number, x: number, y: number) => {
      const i = trail.n++ % trail.t.length
      trail.t[i] = time
      trail.x[i] = x
      trail.y[i] = y
    }
    const fling = (upTime: number) => {
      if (trail.n < 2 || !useSettings.getState().cameraInertia || useWorld.getState().watching) return
      const size = trail.t.length
      const last = (trail.n - 1) % size
      // a finger that rested before lifting does not fling
      if (upTime - trail.t[last]! > 70) return
      let first = last
      for (let back = 1; back < Math.min(size, trail.n); back++) {
        const i = (trail.n - 1 - back) % size
        if (trail.t[last]! - trail.t[i]! > 110) break
        first = i
      }
      const secs = (trail.t[last]! - trail.t[first]!) / 1000
      if (secs < 0.008) return
      const vx = (trail.x[last]! - trail.x[first]!) / secs
      const vy = (trail.y[last]! - trail.y[first]!) / secs
      if (Math.hypot(vx, vy) < FLING_MIN) return
      flingDecay.current = FLING_DECAY_TOUCH
      panVel.current.x = MathUtils.clamp(vx, -4000, 4000)
      panVel.current.y = MathUtils.clamp(vy, -4000, 4000)
    }

    const touchDown = (p: Ptr, time: number) => {
      const t = touchState
      if (ptrs.size === 1) {
        t.mode = 'press'
        t.multi = false
        t.twoTap = false
        t.again = time - lastTap.t < DOUBLE_TAP_MS && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < TOUCH_DOUBLE_TAP_PX
        t.downT = time
        t.sx = p.x
        t.sy = p.y
        gesture.current.pending = false
      } else if (ptrs.size === 2) {
        startTwo()
      }
      trail.n = 0
      if (ptrs.size === 1) pushTrail(time, p.x, p.y)
    }
    const touchMove = (p: Ptr, time: number) => {
      const t = touchState
      if (ptrs.size === 1) {
        if (t.mode === 'press') {
          if (Math.hypot(p.x - t.sx, p.y - t.sy) <= TOUCH_SLOP_PX) return
          if (t.again) {
            t.mode = 'zoom'
            t.ly = p.y
            cancelGlide()
            return
          }
          t.mode = 'pan'
          // include the slop, so the grabbed spot of ground sits under the finger
          t.lx = t.sx
          t.ly = t.sy
          releaseFollow()
          cancelGlide()
        } else if (t.mode === 'wait') {
          if (Math.hypot(p.x - t.sx, p.y - t.sy) <= TOUCH_SLOP_PX) return
          t.mode = 'pan'
          t.lx = p.x
          t.ly = p.y
          releaseFollow()
          cancelGlide()
        }
        if (t.mode === 'zoom') {
          const dy = p.y - t.ly
          if (dy !== 0) framing.current = dy < 0
          moveGesture(t.sx, t.sy, t.sx, t.sy, Math.exp(dy * TAP_DRAG_ZOOM), 0, 0)
          t.ly = p.y
          return
        }
        if (t.mode !== 'pan') return
        framing.current = false
        moveGesture(t.lx, t.ly, p.x, p.y, 1, 0, 0)
        t.lx = p.x
        t.ly = p.y
        pushTrail(time, p.x, p.y)
        return
      }
      const [a, b] = firstTwo()
      const d = Math.hypot(b.x - a.x, b.y - a.y)
      const ang = Math.atan2(b.y - a.y, b.x - a.x)
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2
      if (t.mode === 'two') {
        const ax = a.x - a.x0
        const ay = a.y - a.y0
        const bx = b.x - b.x0
        const by = b.y - b.y0
        const ma = Math.hypot(ax, ay)
        const mb = Math.hypot(bx, by)
        const both = ma >= TWO_DECIDE_PX && mb >= TWO_DECIDE_PX
        if (!both && Math.max(ma, mb) < TWO_ONE_SIDED_PX) return
        // tilt: fingers side by side, both sliding the same way up or down, span about unchanged
        const tilt =
          both &&
          Math.abs(b.y0 - a.y0) < Math.abs(b.x0 - a.x0) * 1.2 &&
          Math.abs(ay) > Math.abs(ax) * 1.4 &&
          Math.abs(by) > Math.abs(bx) * 1.4 &&
          ay * by > 0 &&
          Math.abs(d - t.d0) < Math.min(ma, mb) * 0.6 + 8
        t.mode = tilt ? 'tilt' : 'move'
        t.ld = t.d0
        t.la = t.a0
        t.lmx = t.mx0
        t.lmy = t.my0
        cancelGlide()
      }
      if (t.mode === 'tilt') {
        // dragging down lifts the camera toward a top-down view, like the mouse
        // pivot on the screen centre, not the fingers, so the view tips without sliding
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        moveGesture(cx, cy, cx, cy, 1, 0, (my - t.lmy) * TOUCH_TILT)
        t.lmy = my
        return
      }
      if (t.mode !== 'move') return
      const k = t.ld > 10 && d > 10 ? d / t.ld : 1
      t.zoomed *= k
      if (t.zoomed < 0.95) framing.current = true
      else if (t.zoomed > 1.05) framing.current = false
      let dYaw = 0
      if (t.twisting) {
        dYaw = -wrapAngle(ang - t.la)
      } else {
        const pinching = t.d0 > 10 && Math.abs(Math.log(Math.max(d, 1) / t.d0)) > 0.25
        if (d > 30 && Math.abs(wrapAngle(ang - t.a0)) > (pinching ? TWIST_SLOP_PINCHING : TWIST_SLOP)) t.twisting = true
      }
      if (Math.hypot(mx - t.mx0, my - t.my0) > PINCH_PAN_RELEASE_PX) releaseFollow()
      moveGesture(t.lmx, t.lmy, mx, my, k, dYaw, 0)
      t.ld = d
      t.la = ang
      t.lmx = mx
      t.lmy = my
    }
    const touchUp = (e: PointerEvent) => {
      const t = touchState
      const cancelled = e.type !== 'pointerup'
      if (ptrs.size >= 2) {
        startTwo()
        t.downT = 0
        return
      }
      if (ptrs.size === 1) {
        t.twoTap = !cancelled && t.mode === 'two'
        // one finger stays down: it may carry on panning, from where it is now (no jump)
        waitAt(ptrs.values().next().value as Ptr)
        trail.n = 0
        return
      }
      const tap =
        !cancelled &&
        !t.multi &&
        t.mode === 'press' &&
        e.timeStamp - t.downT < TOUCH_TAP_MS &&
        Math.hypot(e.clientX - t.sx, e.clientY - t.sy) <= TOUCH_SLOP_PX
      if (tap) onTap(e)
      else if (!cancelled && t.twoTap && t.mode === 'wait' && e.timeStamp - t.downT < TWO_TAP_MS) {
        lastTap.t = 0
        cancelGlide()
        framing.current = true
        zoomTarget.current = Math.max(zoomTarget.current / DOUBLE_TAP_ZOOM, view.current.minZoom)
        anchorAt(t.mx0, t.my0)
      } else {
        lastTap.t = 0
        if (!cancelled && t.mode === 'pan') fling(e.timeStamp)
      }
      t.mode = 'idle'
      trail.n = 0
    }
    const onTap = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const near = e.timeStamp - lastTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < TOUCH_DOUBLE_TAP_PX
      const picked = camera instanceof OrthographicCamera ? pickPerson(camera, r.width, r.height, e.clientX - r.left, e.clientY - r.top) : null
      // a second tap that lands on a different person is a new selection, not a zoom
      const double = near && (picked === null || picked === lastTap.pick)
      const id = double ? lastTap.pick : picked
      const w = useWorld.getState()
      if (id) w.setWatching(id)
      else releaseFollow()
      tapPick.id = id
      tapPick.at = id || double ? performance.now() : 0
      if (double) {
        doubleTapZoom(e.clientX, e.clientY)
        lastTap.t = 0
      } else {
        lastTap.t = e.timeStamp
        lastTap.x = e.clientX
        lastTap.y = e.clientY
        lastTap.pick = id
      }
    }
    // bubbles after R3F's click handling on the canvas wrapper, which would otherwise read a near miss as "empty ground"
    const onClick = (e: MouseEvent) => {
      if (tapPick.at === 0 || e.target !== el) return
      if (performance.now() - tapPick.at < TAP_CLICK_MS) useWorld.getState().setWatching(tapPick.id)
      tapPick.at = 0
    }

    // keep the point under the cursor in place while the zoom eases
    const anchorAt = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect()
      anchor.current.sx = clientX - r.left - r.width / 2
      anchor.current.sy = clientY - r.top - r.height / 2
      anchor.current.until = performance.now() + WHEEL_ANCHOR_S * 1000
    }
    const readWheel = createWheelReader()
    // where the camera was already heading when the current swipe began
    let swipeGoal: unknown = null
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const w = readWheel(e, useSettings.getState().scrollMode)
      if (safari.active) return
      const { watching, glideTarget } = useWorld.getState()
      const goal = watching ?? glideTarget
      if (w.first) swipeGoal = goal
      if (w.action === 'pinch') {
        if (w.dy === 0) return
        cancelGlide()
        framing.current = w.dy < 0
        moveGesture(e.clientX, e.clientY, e.clientX, e.clientY, Math.exp(w.dy * PINCH_ZOOM), 0, 0)
        return
      }
      if (w.action === 'zoom') {
        if (w.dy === 0) return
        cancelGlide()
        framing.current = w.dy < 0
        const dy = MathUtils.clamp(w.dy, -WHEEL_MAX_PX, WHEEL_MAX_PX)
        zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp(dy * WHEEL_ZOOM), view.current.minZoom, MAX_ZOOM)
        anchorAt(e.clientX, e.clientY)
        return
      }
      // a touchpad keeps sending momentum after the fingers lift: it must not undo a person or a postcard picked meanwhile
      if ((goal !== null && goal !== swipeGoal) || ptrs.size > 0) return
      if (w.travel < (watching ? SCROLL_RELEASE_PX : SCROLL_SLOP_PX)) return
      cancelGlide()
      clearVel()
      if (w.action === 'orbit') {
        yawTarget.current += w.dx * SCROLL_ROTATE
        pitchTarget.current = MathUtils.clamp(pitchTarget.current + w.dy * SCROLL_ROTATE * 0.6, PITCH_MIN, PITCH_MAX)
        return
      }
      releaseFollow()
      dragPan.current.x += w.dx
      dragPan.current.y += w.dy
    }
    // a pinch that starts on a HUD card would zoom the whole page
    const onPageWheel = (e: WheelEvent) => {
      if (e.ctrlKey && e.target !== el) e.preventDefault()
    }
    // Safari on a Mac reports a touchpad pinch and twist here; on iOS the same events only repeat the touches
    const safari = { active: false, scale: 1, rotation: 0, twisting: false }
    const onGestureStart = (ev: Event) => {
      ev.preventDefault()
      if (ev.target !== el || ptrs.size > 0) return
      safari.active = true
      safari.scale = 1
      safari.rotation = 0
      safari.twisting = false
      clearVel()
      cancelGlide()
    }
    const onGestureChange = (ev: Event) => {
      ev.preventDefault()
      const e = ev as SafariGesture
      if (!safari.active || ptrs.size > 0 || !(e.scale > 0)) return
      const k = e.scale / safari.scale
      safari.scale = e.scale
      if (k !== 1) framing.current = k < 1
      const slop = Math.abs(Math.log(e.scale)) > 0.25 ? TWIST_SLOP_PINCHING : TWIST_SLOP
      const turned = safari.twisting ? MathUtils.degToRad(e.rotation - safari.rotation) : 0
      if (Math.abs(MathUtils.degToRad(e.rotation)) > slop) safari.twisting = true
      safari.rotation = e.rotation
      moveGesture(e.clientX, e.clientY, e.clientX, e.clientY, k, -turned, 0)
    }
    const onGestureEnd = (ev: Event) => {
      ev.preventDefault()
      safari.active = false
    }
    // double-tap / double-click: zoom in toward the point, or back out to the default zoom when already close
    const doubleTapZoom = (clientX: number, clientY: number) => {
      cancelGlide()
      zoomTarget.current =
        zoomTarget.current < view.current.homeZoom * 1.5
          ? MathUtils.clamp(zoomTarget.current * DOUBLE_TAP_ZOOM, view.current.minZoom, MAX_ZOOM)
          : view.current.homeZoom
      anchorAt(clientX, clientY)
    }
    const onDown = (e: PointerEvent) => {
      // middle button would start the browser's autoscroll
      if (e.button === 1) e.preventDefault()
      const touch = e.pointerType === 'touch'
      // a palm resting on the screen while a pen or mouse draws is not a second finger
      if (touch) for (const p of ptrs.values()) if (!p.touch) return
      clearVel()
      // Shift + left-drag orbits too, for trackpads and one-button mice
      const orbit = !touch && (e.button === 2 || (e.button === 0 && (e.shiftKey || e.ctrlKey)))
      const p: Ptr = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, button: e.button, touch, orbit }
      ptrs.set(e.pointerId, p)
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* the pointer ended before this handler ran (a very fast tap): carry on without capture */
      }
      if (touch) {
        touchDown(p, e.timeStamp)
        return
      }
      tapPick.at = 0
      if (ptrs.size === 1) {
        travel = 0
        maxPtrs = 1
      }
      maxPtrs = Math.max(maxPtrs, ptrs.size)
      motionSample.t = performance.now()
      el.style.cursor = orbit ? 'ew-resize' : 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      const p = ptrs.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (p.touch) {
        touchMove(p, e.timeStamp)
        return
      }
      const nowMs = performance.now()
      const dtEv = Math.max(0.004, Math.min(0.08, (nowMs - motionSample.t) / 1000))
      const inertiaOn = useSettings.getState().cameraInertia

      travel += Math.abs(dx) + Math.abs(dy)
      if (!p.orbit && (p.button === 0 || p.button === 1)) {
        dragPan.current.x += dx
        dragPan.current.y += dy
        if (inertiaOn && (dx !== 0 || dy !== 0)) {
          motionSample.vx = motionSample.vx * 0.55 + (dx / dtEv) * 0.45
          motionSample.vy = motionSample.vy * 0.55 + (dy / dtEv) * 0.45
          motionSample.kind = 'pan'
          motionSample.t = nowMs
        }
        // a real drag (not the jitter of a click) lets go of the person being followed and cancels any glide
        if (travel > DRAG_PX) {
          releaseFollow()
          cancelGlide()
        }
      } else {
        if (dx !== 0 || dy !== 0) cancelGlide()
        yawTarget.current += dx * DRAG_ROTATE
        // dragging down lifts the camera toward a top-down view
        pitchTarget.current = MathUtils.clamp(pitchTarget.current + dy * DRAG_ROTATE * 0.6, PITCH_MIN, PITCH_MAX)
        if (inertiaOn && (dx !== 0 || dy !== 0)) {
          motionSample.vx = motionSample.vx * 0.55 + (dx / dtEv) * 0.45
          motionSample.vy = motionSample.vy * 0.55 + (dy / dtEv) * 0.45
          motionSample.kind = 'rot'
          motionSample.t = nowMs
        }
      }
    }
    const onUp = (e: PointerEvent) => {
      const upPtr = ptrs.get(e.pointerId)
      if (!upPtr) return
      ptrs.delete(e.pointerId)
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      if (upPtr.touch) {
        touchUp(e)
        return
      }
      if (ptrs.size === 0) {
        el.style.cursor = ''
        // a clean second tap near the first (one finger, no drag, not a cancelled touch) zooms
        if (e.type === 'pointerup' && maxPtrs === 1 && travel <= DRAG_PX && upPtr.button === 0) {
          const now = performance.now()
          if (now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_TAP_PX) {
            doubleTapZoom(e.clientX, e.clientY)
            lastTap.t = 0
          } else {
            lastTap.t = now
            lastTap.x = e.clientX
            lastTap.y = e.clientY
          }
        } else {
          lastTap.t = 0
        }
        const recent = performance.now() - motionSample.t < 90
        if (recent && useSettings.getState().cameraInertia) {
          if (motionSample.kind === 'pan' && !useWorld.getState().watching) {
            flingDecay.current = FLING_DECAY_MOUSE
            panVel.current.x = MathUtils.clamp(motionSample.vx, -2400, 2400)
            panVel.current.y = MathUtils.clamp(motionSample.vy, -2400, 2400)
          } else if (motionSample.kind === 'rot') {
            rotVel.current.yaw = MathUtils.clamp(motionSample.vx * DRAG_ROTATE, -6, 6)
            rotVel.current.pitch = MathUtils.clamp(motionSample.vy * DRAG_ROTATE * 0.6, -4, 4)
          }
        }
        motionSample.vx = 0
        motionSample.vy = 0
        motionSample.kind = null
      }
    }
    const onContext = (e: Event) => e.preventDefault()
    const onKeyDown = (e: KeyboardEvent) => {
      // browser and system shortcuts (zoom, bookmark, back) stay the browser's
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      const inInput = Boolean(t?.closest?.('input, select, textarea, [contenteditable]'))
      // a focused HUD control (volume slider, select) keeps the keys it uses itself
      if (CONTROL_KEYS.has(e.code) && inInput) return
      // typing in a text field must not pan the camera (sliders and selects still pan: see the playtest)
      const typing = Boolean(t?.closest?.('textarea, [contenteditable], input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button])'))
      if (typing && PAN_KEYS.has(e.code)) return
      if (PAN_KEYS.has(e.code) || e.code === 'PageUp' || e.code === 'PageDown') e.preventDefault()
      keys.current.add(e.code)
      if (PAN_KEYS.has(e.code)) {
        releaseFollow()
        cancelGlide()
        clearVel()
      }
      if (VIEW_KEYS.has(e.code)) {
        cancelGlide()
      }
      if (!inInput && (ZOOM_IN_KEYS.includes(e.code as never) || ZOOM_OUT_KEYS.includes(e.code as never))) {
        cancelGlide()
        e.preventDefault()
      }
      if (e.repeat) return
      if (e.code === 'Escape') {
        // Esc lets go of a followed person first, then pops one rabbit-hole layer (Building -> District -> Overview Hub)
        if (!useWorld.getState().watching && !useWorld.getState().glideTarget) stepOut()
        releaseFollow()
        cancelGlide()
        clearVel()
      }
      const mod = e.ctrlKey || e.metaKey || e.altKey
      if (e.code === 'KeyI' && !inInput && !mod) {
        releaseFollow()
        toggleInterior()
      }
      if (HOME_KEYS.has(e.code) && (e.code === 'Home' || !inInput)) {
        clearVel()
        resetView()
      }
      if (e.code === 'KeyZ' && !inInput && !mod) {
        cancelGlide()
        yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP - SNAP * 2
      }
      if (e.code === 'KeyX' && !inInput && !mod) {
        cancelGlide()
        yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP + SNAP * 2
      }
      if (!inInput) {
        const pcIdx = POSTCARD_KEYS[e.code]
        if (pcIdx !== undefined) {
          const pc = POSTCARDS[pcIdx]
          if (pc && showSpot(pc)) clearVel()
          return
        }
        if (e.code === 'BracketLeft') cycleWatch(-1)
        if (e.code === 'BracketRight') cycleWatch(1)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      // macOS drops the keyup of anything released while Cmd is held: let go of everything with it
      if (e.key === 'Meta') keys.current.clear()
      else keys.current.delete(e.code)
    }
    const onBlur = () => {
      keys.current.clear()
      camInput.held.clear()
      // a pointerup lost to alt-tab must not leave a ghost finger that turns the next press into a pinch
      ptrs.clear()
      touchState.mode = 'idle'
      safari.active = false
      gesture.current.pending = false
      el.style.cursor = ''
      clearVel()
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('wheel', onPageWheel, { passive: false })
    window.addEventListener('gesturestart', onGestureStart, { passive: false })
    window.addEventListener('gesturechange', onGestureChange, { passive: false })
    window.addEventListener('gestureend', onGestureEnd, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('lostpointercapture', onUp)
    el.addEventListener('contextmenu', onContext)
    window.addEventListener('click', onClick)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      el.style.cursor = ''
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('wheel', onPageWheel)
      window.removeEventListener('gesturestart', onGestureStart)
      window.removeEventListener('gesturechange', onGestureChange)
      window.removeEventListener('gestureend', onGestureEnd)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('lostpointercapture', onUp)
      el.removeEventListener('contextmenu', onContext)
      window.removeEventListener('click', onClick)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [camera, gl])

  const cancelSnap = (dir: -1 | 1) => {
    camInput.moved = true
    const w = useWorld.getState()
    if (w.glideTarget) w.clearGlide()
    yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP + dir * SNAP * 2
  }

  useFrame((state, delta) => {
    const cam = state.camera
    if (!(cam instanceof OrthographicCamera)) return
    const dt = Math.min(delta, 0.05)
    const world = useWorld.getState()
    // calm motion also means no coasting after a drag
    const inertia = useSettings.getState().cameraInertia && !motion.reduced
    const k = keys.current
    const tg = target.current
    debug.frames++

    // viewport limits (first frame, window resize, phone rotation)
    const vp = view.current
    const { width, height } = state.size
    if (width < 1 || height < 1) return // collapsed canvas: keep the last good limits (a zero size would drive minZoom to 0)
    if (width !== vp.w || height !== vp.h) {
      const first = vp.w === 0
      // a room that filled the old window is fitted to the new one
      const wasRoom = rabbit.id !== '' && Math.abs(zoomTarget.current - roomZoom(rabbit.id)) < 0.05
      const onHub = !rabbit.section && !rabbit.id
      // on the hub, whoever still sees the opening view keeps it when the window changes shape
      const wasOverview = onHub && Math.abs(zoomTarget.current - overviewFit.zoom) < 0.05
      const wasWhole = !first && zoomTarget.current <= vp.minZoom * 1.2
      vp.w = viewSize.w = width
      vp.h = viewSize.h = height
      vp.compact = window.matchMedia('(pointer: coarse)').matches
      vp.minZoom = Math.min(MIN_ZOOM, width / CASE_FIT_W, height / CASE_FIT_H)
      const tall = width / height < TALL_ASPECT
      const wasYaw = overviewFit.yaw
      overviewFit.yaw = tall ? TALL_YAW : 0
      overviewFit.zoom = Math.max(vp.minZoom, Math.min(OVERVIEW_ZOOM, width / (tall ? TALL_CASE.w : CASE_FIT_W), height / (tall ? TALL_CASE.h : CASE_FIT_H)))
      if (first && onHub) yaw.current = yawTarget.current = overviewFit.yaw
      else if (wasOverview && Math.abs(yawTarget.current - wasYaw) < 0.05) yawTarget.current = overviewFit.yaw
      vp.homeZoom = vp.compact ? ZOOM_DEFAULT * MathUtils.clamp(width / 560, 0.7, 1) : ZOOM_DEFAULT
      setCaseZoomScale(vp.minZoom / MIN_ZOOM)
      if (first) {
        zoomTarget.current = cam.zoom = overviewFit.zoom
        cam.updateProjectionMatrix()
      }
      zoomTarget.current = wasRoom ? roomZoom(rabbit.id) : wasOverview || first ? overviewFit.zoom : wasWhole ? vp.minZoom : Math.max(vp.minZoom, zoomTarget.current)
    }

    // reset indoor tracking when the watched person changes
    if (world.watching !== prevWatching.current) {
      prevWatching.current = world.watching
    }

    const [near, far] = overviewFit.yaw !== 0 && !rabbit.section ? CLIP_TALL : CLIP
    if (cam.near !== near) {
      cam.near = near
      cam.far = far
      cam.updateProjectionMatrix()
    }

    // a scripted look (dev hook) snaps the camera without easing
    const look = debug.look ?? camInput.jump
    if (look) {
      debug.look = null
      camInput.jump = null
      if (world.glideTarget) world.clearGlide()
      prevGlide.current = null
      panVel.current.x = 0
      panVel.current.y = 0
      rotVel.current.yaw = 0
      rotVel.current.pitch = 0
      tg.x = look.x
      tg.z = look.z
      if (look.zoom !== undefined) {
        zoomTarget.current = MathUtils.clamp(look.zoom, vp.minZoom, MAX_ZOOM)
        cam.zoom = zoomTarget.current
        cam.updateProjectionMatrix()
      }
      if (look.yaw !== undefined) yaw.current = yawTarget.current = look.yaw
      if (look.pitch !== undefined) pitch.current = pitchTarget.current = MathUtils.clamp(look.pitch, PITCH_MIN, PITCH_MAX)
      anchor.current.until = 0
      // a look at the whole case is centred on it
      if (!rabbit.section && !rabbit.id && look.zoom !== undefined && zoomTarget.current <= overviewFit.zoom + 0.01) {
        tg.x = OVERVIEW_CENTER_X
        tg.z = OVERVIEW_CENTER_Z
      }
    }

    // initialize newly requested glide targets once (unwrapping yaw to take the shortest turn)
    if (world.glideTarget !== prevGlide.current) {
      prevGlide.current = world.glideTarget
      if (world.glideTarget) {
        glideAge.current = 0
        anchor.current.until = 0
        panVel.current.x = 0
        panVel.current.y = 0
        rotVel.current.yaw = 0
        rotVel.current.pitch = 0
        const gz = world.glideTarget.zoom
        if (gz !== undefined) zoomTarget.current = MathUtils.clamp(gz, vp.minZoom, MAX_ZOOM)
        if (world.glideTarget.yaw !== undefined) {
          const dy = Math.atan2(Math.sin(world.glideTarget.yaw - yaw.current), Math.cos(world.glideTarget.yaw - yaw.current))
          yawTarget.current = yaw.current + dy
        }
        if (world.glideTarget.pitch !== undefined) {
          pitchTarget.current = MathUtils.clamp(world.glideTarget.pitch, PITCH_MIN, PITCH_MAX)
        }
      }
    }

    if (!inertia) {
      panVel.current.x = 0
      panVel.current.y = 0
      rotVel.current.yaw = 0
      rotVel.current.pitch = 0
    } else if (Math.abs(rotVel.current.yaw) > 1e-3 || Math.abs(rotVel.current.pitch) > 1e-3) {
      yawTarget.current += rotVel.current.yaw * dt
      pitchTarget.current = MathUtils.clamp(pitchTarget.current + rotVel.current.pitch * dt, PITCH_MIN, PITCH_MAX)
      const decay = Math.exp(-10 * dt)
      rotVel.current.yaw *= decay
      rotVel.current.pitch *= decay
    } else {
      rotVel.current.yaw = 0
      rotVel.current.pitch = 0
    }

    // on-screen buttons (touch): one-shots first, then held buttons act like the matching keys
    const held2 = camInput.held
    if (camInput.reset) {
      camInput.reset = false
      resetView()
    }
    if (camInput.snap !== 0) {
      cancelSnap(camInput.snap)
      camInput.snap = 0
    }
    if (camInput.cycle !== 0) {
      cycleWatch(camInput.cycle)
      camInput.cycle = 0
    }
    if (camInput.yawTo !== null) {
      yawTarget.current = yaw.current + Math.atan2(Math.sin(camInput.yawTo - yaw.current), Math.cos(camInput.yawTo - yaw.current))
      camInput.yawTo = null
    }
    if (camInput.zoomTo !== 0) {
      anchor.current.until = 0
      zoomTarget.current = MathUtils.clamp((camInput.zoomTo * vp.homeZoom) / ZOOM_DEFAULT, vp.minZoom, MAX_ZOOM)
      camInput.zoomTo = 0
    }
    if (held2.size > 0) {
      camInput.moved = true
      if (world.glideTarget) world.clearGlide()
      if (held2.has('rotL')) yawTarget.current -= ROTATE_KEY_SPEED * dt
      if (held2.has('rotR')) yawTarget.current += ROTATE_KEY_SPEED * dt
      if (held2.has('tiltUp')) pitchTarget.current = Math.min(PITCH_MAX, pitchTarget.current + PITCH_KEY_SPEED * dt)
      if (held2.has('tiltDown')) pitchTarget.current = Math.max(PITCH_MIN, pitchTarget.current - PITCH_KEY_SPEED * dt)
    }
    // + / - keys and the zoom buttons: steady exponential zoom around the screen centre
    const zin = held2.has('zoomIn') || ZOOM_IN_KEYS.some((c) => k.has(c))
    const zout = held2.has('zoomOut') || ZOOM_OUT_KEYS.some((c) => k.has(c))
    if (zin !== zout) {
      if (world.glideTarget) world.clearGlide()
      anchor.current.until = 0
      framing.current = zout
      zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp((zin ? 1 : -1) * ZOOM_KEY_RATE * dt), vp.minZoom, MAX_ZOOM)
    }

    // touch gestures apply directly (no easing): the ground under the fingers stays under them
    const gs = gesture.current
    if (gs.pending) {
      gs.pending = false
      const zoomFrom = cam.zoom
      const zoomTo = gs.k === 1 ? zoomFrom : MathUtils.clamp(zoomFrom * gs.k, vp.minZoom, MAX_ZOOM)
      const yawFrom = yaw.current
      const yawTo = yawFrom + gs.yaw
      const pitchFrom = pitch.current
      const pitchTo = MathUtils.clamp(pitchFrom + gs.pitch, PITCH_MIN, PITCH_MAX)
      // ground offset of a screen point from the focus: screen-right is (cos - sin, -sin - cos) * S, screen-up its turn
      if (!world.watching) {
        const c0 = Math.cos(yawFrom)
        const s0 = Math.sin(yawFrom)
        const c1 = Math.cos(yawTo)
        const s1 = Math.sin(yawTo)
        const ax = gs.x0 / zoomFrom
        const ay = gs.y0 / zoomFrom / Math.sin(pitchFrom)
        const bx = gs.x1 / zoomTo
        const by = gs.y1 / zoomTo / Math.sin(pitchTo)
        const S2 = Math.SQRT1_2
        tg.x += S2 * (ax * (c0 - s0) + ay * (c0 + s0) - bx * (c1 - s1) - by * (c1 + s1))
        tg.z += S2 * (-ax * (s0 + c0) + ay * (c0 - s0) + bx * (s1 + c1) - by * (c1 - s1))
      }
      yaw.current = yawTarget.current = yawTo
      pitch.current = pitchTarget.current = pitchTo
      zoomTarget.current = zoomTo
      if (zoomTo !== zoomFrom) {
        cam.zoom = zoomTo
        cam.updateProjectionMatrix()
      }
    }

    // a slow glide sets off gently and carries zoom, orbit and tilt along at its own pace
    const slow = inertia && useWorld.getState().glideTarget?.slow === true
    glideAge.current += dt
    const slowRate = SLOW_GLIDE * Math.min(1, glideAge.current / SLOW_START_S)
    const angRate = slow ? slowRate : inertia ? 11 : 42
    const zoomRate = slow ? slowRate : inertia ? 9 : 42
    if (camInput.drift !== 0 && !motion.reduced) yawTarget.current += camInput.drift * dt

    // rotation: Q / R (E) held, then ease toward target
    if (k.has('KeyQ')) yawTarget.current -= ROTATE_KEY_SPEED * dt
    if (ORBIT_RIGHT_KEYS.some((c) => k.has(c))) yawTarget.current += ROTATE_KEY_SPEED * dt
    yaw.current += (yawTarget.current - yaw.current) * (1 - Math.exp(-angRate * dt))
    // tilt: F / V or PageUp / PageDown held, then ease toward target
    if (TILT_UP_KEYS.some((c) => k.has(c))) pitchTarget.current = Math.min(PITCH_MAX, pitchTarget.current + PITCH_KEY_SPEED * dt)
    if (TILT_DOWN_KEYS.some((c) => k.has(c))) pitchTarget.current = Math.max(PITCH_MIN, pitchTarget.current - PITCH_KEY_SPEED * dt)
    pitch.current += (pitchTarget.current - pitch.current) * (1 - Math.exp(-angRate * dt))
    if (Math.abs(world.camYaw - yaw.current) > 1e-4) world.setCamYaw(yaw.current)

    const c = Math.cos(yaw.current)
    const s = Math.sin(yaw.current)
    const S = Math.SQRT1_2
    // ground directions of screen-right and screen-up: base right=(S,-S) and up=(-S,-S) rotated by yaw
    const rx = S * c - S * s
    const rz = -S * s - S * c
    const ux = -S * c - S * s
    const uz = S * s - S * c
    // a screen-up pixel covers 1 / sin(pitch) of ground
    const upScale = 1 / Math.max(0.2, Math.sin(pitch.current))

    tickRabbit(Math.min(delta, 0.3), state.scene)
    // zoom eases from wherever it is; wheel / pinch keeps the point under the cursor in place
    const zoom0 = cam.zoom
    const zoom1 = zoom0 + (zoomTarget.current - zoom0) * (1 - Math.exp(-zoomRate * dt))
    if (Math.abs(zoom1 - zoom0) > 1e-4) {
      const a = anchor.current
      if (!world.watching && !world.glideTarget && performance.now() < a.until) {
        const g = 1 / zoom0 - 1 / zoom1
        tg.x += a.sx * g * rx - a.sy * g * upScale * ux
        tg.z += a.sx * g * rz - a.sy * g * upScale * uz
      }
      cam.zoom = zoom1
      cam.updateProjectionMatrix()
    }

    // pointer drags: the world moves with the cursor
    const dp = dragPan.current
    if (dp.x !== 0 || dp.y !== 0) {
      framing.current = false
      const px = 1 / cam.zoom
      tg.x += -dp.x * px * rx + dp.y * px * upScale * ux
      tg.z += -dp.x * px * rz + dp.y * px * upScale * uz
      dp.x = 0
      dp.y = 0
    }

    // pointer release pan inertia
    if (inertia && !world.watching && !world.glideTarget) {
      const pv = panVel.current
      if (Math.abs(pv.x) > 0.5 || Math.abs(pv.y) > 0.5) {
        const px = dt / cam.zoom
        tg.x += -pv.x * px * rx + pv.y * px * upScale * ux
        tg.z += -pv.x * px * rz + pv.y * px * upScale * uz
        const decay = Math.exp(-flingDecay.current * dt)
        pv.x *= decay
        pv.y *= decay
      } else {
        pv.x = 0
        pv.y = 0
      }
    }

    // keyboard pan: camera-relative, constant on screen at any zoom
    let f = 0
    let r = 0
    if (held(k, 'KeyW', 'ArrowUp')) f += 1
    if (held(k, 'KeyS', 'ArrowDown')) f -= 1
    if (held(k, 'KeyD', 'ArrowRight')) r += 1
    if (held(k, 'KeyA', 'ArrowLeft')) r -= 1
    if (f !== 0 || r !== 0) {
      framing.current = false
      const n = Math.hypot(f, r)
      const speed = (PAN_KEY_PX / cam.zoom) * (held(k, 'ShiftLeft', 'ShiftRight') ? PAN_FAST : 1) * dt
      tg.x += ((r * rx + f * upScale * ux) / n) * speed
      tg.z += ((r * rz + f * upScale * uz) / n) * speed
    }

    // curated glide target (cancelled on manual input above)
    const { minX, maxX, minZ, maxZ } = LAYOUT.diorama
    if (world.glideTarget && !world.watching) {
      const gx = MathUtils.clamp(world.glideTarget.x, minX, maxX)
      const gz = MathUtils.clamp(world.glideTarget.z, minZ, maxZ)
      const glideRate = slow ? slowRate : inertia ? 5.5 : 14
      const kg = 1 - Math.exp(-glideRate * dt)
      tg.x += (gx - tg.x) * kg
      tg.z += (gz - tg.z) * kg
      const posDone = Math.hypot(gx - tg.x, gz - tg.z) < 0.05
      const zoomDone = world.glideTarget.zoom === undefined || Math.abs(zoomTarget.current - cam.zoom) < 0.15
      // while the tour turns the view, the camera trails its target by about the turning rate
      const yawDone = world.glideTarget.yaw === undefined || Math.abs(yawTarget.current - yaw.current) < 0.005 + Math.abs(camInput.drift)
      const pitchDone = world.glideTarget.pitch === undefined || Math.abs(pitchTarget.current - pitch.current) < 0.005
      if (posDone && zoomDone && yawDone && pitchDone) {
        tg.x = gx
        tg.z = gz
        world.clearGlide()
      }
    }

    // following a person: frame active multi-person scene midpoint if nearby, and ease zoom in indoors
    // (re-read: a HUD reset earlier in this frame may have released the follow)
    if (world.watching && useWorld.getState().watching) {
      const agent = sim.agents.get(world.watching)
      const pose = npcPoses.get(world.watching) ?? (agent ? { x: agent.x, z: agent.z } : undefined)
      if (pose) {
        let tx = pose.x
        let tz = pose.z
        if (agent?.script && MULTI_SCRIPTS.has(agent.script.name) && agent.script.cast.length > 1) {
          let sumX = 0
          let sumZ = 0
          let count = 0
          const cast = agent.script.cast
          for (let i = 0; i < cast.length; i++) {
            const m = cast[i]!
            const mp = npcPoses.get(m.id) ?? m
            if (m.id === agent.id || Math.hypot(mp.x - pose.x, mp.z - pose.z) <= 8) {
              sumX += mp.x
              sumZ += mp.z
              count++
            }
          }
          if (count > 1) {
            tx = sumX / count
            tz = sumZ / count
          }
        }
        const followRate = inertia ? 4.5 : 10
        const kf = 1 - Math.exp(-followRate * dt)
        tg.x += (tx - tg.x) * kf
        tg.z += (tz - tg.z) * kf
      }
    }

    tg.x = MathUtils.clamp(tg.x, minX, maxX)
    tg.z = MathUtils.clamp(tg.z, minZ, maxZ)
    // inside a room the camera stays on its table; inside a district it stays within that district's bounds
    if (rabbit.id) {
      const def = interiorDef(rabbit.id)
      if (def) {
        const dx = tg.x - def.x
        const dz = tg.z - def.z
        const d = Math.hypot(dx, dz)
        if (d > ROOM_PAN) {
          tg.x = def.x + (dx / d) * ROOM_PAN
          tg.z = def.z + (dz / d) * ROOM_PAN
        }
      }
      zoomTarget.current = Math.max(zoomTarget.current, roomMinZoom())
    } else if (rabbit.section) {
      const sdef = sectionDef(rabbit.section)
      if (sdef) {
        tg.x = MathUtils.clamp(tg.x, sdef.minX, sdef.maxX)
        tg.z = MathUtils.clamp(tg.z, sdef.minZ, sdef.maxZ)
        if (zoomTarget.current < sdef.minZoom) zoomTarget.current = sdef.minZoom
      }
    } else {
      // a pinch rarely ends exactly at the whole case: close to it counts
      if (framing.current && !world.glideTarget && zoomTarget.current <= overviewFit.zoom * 1.1) {
        panVel.current.x = 0
        panVel.current.y = 0
        const kc = 1 - Math.exp(-(inertia ? 6 : 14) * dt)
        tg.x += (OVERVIEW_CENTER_X - tg.x) * kc
        tg.z += (OVERVIEW_CENTER_Z - tg.z) * kc
        if (Math.hypot(OVERVIEW_CENTER_X - tg.x, OVERVIEW_CENTER_Z - tg.z) < 0.05) framing.current = false
      }
      const grown = MathUtils.clamp((cam.zoom / overviewFit.zoom - 1) / (HUB_PAN_FULL_AT - 1), 0, 1)
      const reach = MathUtils.lerp(HUB_PAN_FIT, 1, grown)
      const hx = ((maxX - minX) / 2) * reach
      const hz = ((maxZ - minZ) / 2) * reach
      tg.x = MathUtils.clamp(tg.x, OVERVIEW_CENTER_X - hx, OVERVIEW_CENTER_X + hx)
      tg.z = MathUtils.clamp(tg.z, OVERVIEW_CENTER_Z - hz, OVERVIEW_CENTER_Z + hz)
    }

    const fx = tg.x
    const fz = tg.z
    world.focus.x = fx
    world.focus.z = fz

    // orbit around the focus: the (+1, +1) direction rotated by yaw, split into radius and height by pitch
    const hr = CAM_DIST * Math.cos(pitch.current) * S
    cam.position.set(fx + hr * (c + s), CAM_DIST * Math.sin(pitch.current), fz + hr * (c - s))
    cam.lookAt(fx, 0, fz)

    const dc = debug.camera
    dc.x = fx
    dc.z = fz
    dc.zoom = cam.zoom
    dc.yaw = yaw.current
    dc.pitch = pitch.current
  })

  return null
}
