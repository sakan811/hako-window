import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera } from 'three'
import { useWorld, POSTCARDS, type GlideTarget } from '../core/store'
import { useSettings } from '../core/settings'
import { LAYOUT } from '../core/layout'
import { camInput } from '../core/camInput'
import { debug } from '../core/debug'
import { motion } from '../core/motion'
import { sim } from '../sim/core'
import { CASE_ZOOM_FULL, CASE_ZOOM_SHOW } from '../scenery/displayCaseShared'
import { npcPoses } from './npcPoses'

/** Orbit distance from the focus (the old fixed (20, 20, 20) offset); pitch sets how it splits into height and radius. */
const CAM_DIST = 20 * Math.sqrt(3)
/** Default elevation: the classic isometric ~35 deg of the (20, 20, 20) offset. */
const PITCH_DEFAULT = Math.atan2(20, 20 * Math.SQRT2)
const PITCH_MIN = MathUtils.degToRad(15)
const PITCH_MAX = MathUtils.degToRad(80)
const PITCH_KEY_SPEED = 0.9 // rad/s while PageUp / PageDown is held
const ZOOM_DEFAULT = 38
/** Zoom level when following an NPC inside an enterable building (past CUTAWAY_ZOOM = 55). */
const FOLLOW_INDOOR_ZOOM = 78
/** Low enough to pull back and see the whole display case on its table. */
const MIN_ZOOM = 6
/** Close-up at about figure height. */
const MAX_ZOOM = 120
/** Centre of the display case: zooming out past CASE_ZOOM_SHOW eases the view onto it. */
const CASE_X = (LAYOUT.diorama.minX + LAYOUT.diorama.maxX) / 2
const CASE_Z = (LAYOUT.diorama.minZ + LAYOUT.diorama.maxZ) / 2
const ROTATE_KEY_SPEED = 1.6 // rad/s while Q / R is held
const DRAG_ROTATE = 0.006 // rad per px of right-button drag (horizontal: orbit, vertical: tilt)
/** Keyboard pan speed in screen pixels per second, so it feels the same at every zoom; Shift multiplies it. */
const PAN_KEY_PX = 420
const PAN_FAST = 2.5
/** A press that moves less than this (px) is a click (select a person), not a drag. */
const DRAG_PX = 6
/** Wheel / pinch zoom stays anchored on the cursor for this long after the last tick. */
const WHEEL_ANCHOR_S = 0.6
const SNAP = Math.PI / 4
/** Zoom speed (e-folds per second) of the + / - keys and the on-screen zoom buttons. */
const ZOOM_KEY_RATE = 1.3
/** A second tap / click within this long and this close (px) is a double-tap: zoom in, or back out. */
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_PX = 28
const DOUBLE_TAP_ZOOM = 1.9
/** Two fingers must slide this far (px) together before they let go of the person being followed. */
const PINCH_PAN_RELEASE_PX = 24
const ZOOM_IN_KEYS = ['Equal', 'NumpadAdd'] as const
const ZOOM_OUT_KEYS = ['Minus', 'NumpadSubtract'] as const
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

const ENTERABLE_BUILDINGS = [
  { id: 'pub', x: LAYOUT.pub.x, z: LAYOUT.pub.z, rotY: LAYOUT.pub.rotY, hw: 4.0, hd: 3.0 },
  { id: 'konbini', x: LAYOUT.konbini.x, z: LAYOUT.konbini.z, rotY: LAYOUT.konbini.rotY, hw: 4.0, hd: 3.0 },
  {
    id: 'christmasHouse',
    x: LAYOUT.christmasHouse.x,
    z: LAYOUT.christmasHouse.z,
    rotY: 0,
    hw: LAYOUT.christmasHouse.width / 2,
    hd: LAYOUT.christmasHouse.depth / 2,
  },
  { id: 'warmingHut', x: LAYOUT.warmingHut.x, z: LAYOUT.warmingHut.z, rotY: LAYOUT.warmingHut.rotY, hw: 2.4, hd: 2.0 },
  {
    id: 'flagshipIzakaya',
    x: LAYOUT.flagshipIzakaya.x,
    z: LAYOUT.flagshipIzakaya.z,
    rotY: LAYOUT.flagshipIzakaya.rotY,
    hw: 3.8,
    hd: 2.2,
  },
  { id: 'teaPavilion', x: LAYOUT.teaPavilion.x, z: LAYOUT.teaPavilion.z, rotY: LAYOUT.teaPavilion.rotY, hw: 2.5, hd: 2.5 },
] as const

const held = (k: Set<string>, a: string, b: string) => k.has(a) || k.has(b)

function findEnterableAt(px: number, pz: number): string | null {
  for (let i = 0; i < ENTERABLE_BUILDINGS.length; i++) {
    const b = ENTERABLE_BUILDINGS[i]!
    const dx = px - b.x
    const dz = pz - b.z
    const cr = Math.cos(b.rotY)
    const sr = Math.sin(b.rotY)
    const lx = dx * cr - dz * sr
    const lz = dx * sr + dz * cr
    if (Math.abs(lx) < b.hw && Math.abs(lz) < b.hd) return b.id
  }
  return null
}

function buildCycleList(watchingId: string | null, fx: number, fz: number): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  const push = (id: string) => {
    if (!seen.has(id) && sim.agents.has(id) && !sim.agents.get(id)!.gone) {
      seen.add(id)
      out.push(id)
    }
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

type Ptr = { x: number; y: number; button: number; touch: boolean; orbit: boolean }

/**
 * The free camera, the only point of view: an orthographic orbit around a focus point on the ground.
 * Mouse: left-drag pans, right-drag orbits (sideways) and tilts (up/down), wheel zooms toward the cursor.
 * Touch: one finger pans, two fingers pinch to zoom, twist to orbit, and pan by midpoint.
 * Keys: WASD / arrows pan (Shift faster), Q / R orbit, Z / X snap-orbit, PageUp / PageDown tilt, Home resets, Esc stops following,
 * 1-6 glide to curated postcards, [ / ] cycle followed NPC across active scenes and friends.
 * Clicking a person (Npcs) sets `watching`: the focus then eases after them (or their active scene midpoint) until a pan, Esc or a click on empty ground.
 * Writes the focus to `useWorld.getState().focus` every frame (mutated in place, no re-renders).
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  const target = useRef<{ x: number; z: number }>({ x: LAYOUT.cameraStart.x, z: LAYOUT.cameraStart.z })
  const zoomTarget = useRef(ZOOM_DEFAULT)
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
  const prevWatching = useRef<string | null>(null)
  const autoIndoor = useRef<string | null>(null)
  const cycleCache = useRef<{ list: string[]; lastId: string | null; builtAt: number }>({
    list: [],
    lastId: null,
    builtAt: 0,
  })
  const keys = useRef<Set<string>>(null as unknown as Set<string>)
  keys.current ??= new Set<string>()

  /** Home / the touch reset button: back to the default framing. Only touches refs and the store, so one copy serves both. */
  const resetView = () => {
    const w = useWorld.getState()
    if (w.watching) w.setWatching(null)
    if (w.glideTarget) w.clearGlide()
    panVel.current.x = 0
    panVel.current.y = 0
    rotVel.current.yaw = 0
    rotVel.current.pitch = 0
    yawTarget.current = Math.round(yaw.current / (Math.PI * 2)) * Math.PI * 2
    pitchTarget.current = PITCH_DEFAULT
    zoomTarget.current = ZOOM_DEFAULT
    target.current.x = LAYOUT.cameraStart.x
    target.current.z = LAYOUT.cameraStart.z
  }

  useEffect(() => {
    if (camera instanceof OrthographicCamera) zoomTarget.current = camera.zoom
    const el = gl.domElement
    const ptrs = new Map<number, Ptr>()
    // travel of the current press, to tell a click from a drag
    let travel = 0
    // previous two-finger span and angle
    let pinch: { d: number; a: number; mx: number; my: number } | null = null
    // slide of the two-finger midpoint since the pinch began, and the most fingers down in this press
    let pinchSlide = 0
    let maxPtrs = 0
    let lastTap = { t: 0, x: 0, y: 0 }
    const motionSample = { t: 0, vx: 0, vy: 0, kind: null as 'pan' | 'rot' | null }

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
      const w = useWorld.getState()
      if (w.glideTarget) w.clearGlide()
    }
    const releaseFollow = () => {
      const w = useWorld.getState()
      if (w.watching) w.setWatching(null)
    }
    const twoFinger = () => {
      const [a, b] = [...ptrs.values()]
      if (!a || !b) return null
      return {
        d: Math.hypot(b.x - a.x, b.y - a.y),
        a: Math.atan2(b.y - a.y, b.x - a.x),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
      }
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      cancelGlide()
      const modeScale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 240 : 1
      const dy = e.deltaY * modeScale
      const sens = e.ctrlKey ? 0.004 : 0.0008
      zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp(-dy * sens), MIN_ZOOM, MAX_ZOOM)
      const r = el.getBoundingClientRect()
      anchor.current.sx = e.clientX - r.left - r.width / 2
      anchor.current.sy = e.clientY - r.top - r.height / 2
      anchor.current.until = performance.now() + WHEEL_ANCHOR_S * 1000
    }
    // double-tap / double-click: zoom in toward the point, or back out to the default zoom when already close
    const doubleTapZoom = (clientX: number, clientY: number) => {
      cancelGlide()
      zoomTarget.current =
        zoomTarget.current < ZOOM_DEFAULT * 1.5
          ? MathUtils.clamp(zoomTarget.current * DOUBLE_TAP_ZOOM, MIN_ZOOM, MAX_ZOOM)
          : ZOOM_DEFAULT
      const r = el.getBoundingClientRect()
      anchor.current.sx = clientX - r.left - r.width / 2
      anchor.current.sy = clientY - r.top - r.height / 2
      anchor.current.until = performance.now() + WHEEL_ANCHOR_S * 1000
    }
    const onDown = (e: PointerEvent) => {
      // middle button would start the browser's autoscroll
      if (e.button === 1) e.preventDefault()
      clearVel()
      const touch = e.pointerType === 'touch'
      // Shift + left-drag orbits too, for trackpads and one-button mice
      const orbit = !touch && (e.button === 2 || (e.button === 0 && (e.shiftKey || e.ctrlKey)))
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, touch, orbit })
      if (ptrs.size === 1) {
        travel = 0
        maxPtrs = 1
      }
      maxPtrs = Math.max(maxPtrs, ptrs.size)
      pinch = ptrs.size === 2 ? twoFinger() : null
      pinchSlide = 0
      motionSample.t = performance.now()
      el.setPointerCapture(e.pointerId)
      if (!touch) el.style.cursor = orbit ? 'ew-resize' : 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      const p = ptrs.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      const nowMs = performance.now()
      const dtEv = Math.max(0.004, Math.min(0.08, (nowMs - motionSample.t) / 1000))
      const inertiaOn = useSettings.getState().cameraInertia

      if (ptrs.size >= 2) {
        // pinch zooms around midpoint, twist orbits, midpoint pans
        const now = twoFinger()
        if (now && pinch) {
          cancelGlide()
          if (pinch.d > 10 && now.d > 10) {
            zoomTarget.current = MathUtils.clamp(zoomTarget.current * (now.d / pinch.d), MIN_ZOOM, MAX_ZOOM)
            const r = el.getBoundingClientRect()
            anchor.current.sx = now.mx - r.left - r.width / 2
            anchor.current.sy = now.my - r.top - r.height / 2
            anchor.current.until = nowMs + WHEEL_ANCHOR_S * 1000
          }
          if (pinch.d > 14 && now.d > 14) {
            let da = now.a - pinch.a
            if (da > Math.PI) da -= Math.PI * 2
            if (da < -Math.PI) da += Math.PI * 2
            yawTarget.current -= da
          }
          const mdx = now.mx - pinch.mx
          const mdy = now.my - pinch.my
          pinchSlide += Math.abs(mdx) + Math.abs(mdy)
          if (pinchSlide > PINCH_PAN_RELEASE_PX) releaseFollow()
          dragPan.current.x += mdx
          dragPan.current.y += mdy
          if (inertiaOn) {
            motionSample.vx = motionSample.vx * 0.55 + (mdx / dtEv) * 0.45
            motionSample.vy = motionSample.vy * 0.55 + (mdy / dtEv) * 0.45
            motionSample.kind = 'pan'
          }
          motionSample.t = nowMs
          travel = DRAG_PX + 1
        }
        pinch = now
        return
      }
      travel += Math.abs(dx) + Math.abs(dy)
      if (!p.orbit && (p.button === 0 || p.button === 1 || p.touch)) {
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
      ptrs.delete(e.pointerId)
      pinch = ptrs.size === 2 ? twoFinger() : null
      pinchSlide = 0
      if (ptrs.size === 0) {
        el.style.cursor = ''
        // a clean second tap near the first (one finger, no drag, not a cancelled touch) zooms
        if (e.type === 'pointerup' && upPtr && maxPtrs === 1 && travel <= DRAG_PX && (upPtr.button === 0 || upPtr.touch)) {
          const now = performance.now()
          if (now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_TAP_PX) {
            doubleTapZoom(e.clientX, e.clientY)
            lastTap.t = 0
          } else {
            lastTap = { t: now, x: e.clientX, y: e.clientY }
          }
        } else {
          lastTap.t = 0
        }
        const recent = performance.now() - motionSample.t < 90
        if (recent && useSettings.getState().cameraInertia) {
          if (motionSample.kind === 'pan' && !useWorld.getState().watching) {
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
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    }
    const onContext = (e: Event) => e.preventDefault()
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const inInput = Boolean(t?.closest?.('input, select, textarea, [contenteditable]'))
      // a focused HUD control (volume slider, select) keeps the keys it uses itself
      if (CONTROL_KEYS.has(e.code) && inInput) return
      if (PAN_KEYS.has(e.code) || e.code === 'PageUp' || e.code === 'PageDown') e.preventDefault()
      keys.current.add(e.code)
      if (PAN_KEYS.has(e.code)) {
        releaseFollow()
        cancelGlide()
        clearVel()
      }
      if (e.code === 'KeyQ' || e.code === 'KeyR' || e.code === 'PageUp' || e.code === 'PageDown') {
        cancelGlide()
      }
      if (!inInput && (ZOOM_IN_KEYS.includes(e.code as never) || ZOOM_OUT_KEYS.includes(e.code as never))) {
        cancelGlide()
        e.preventDefault()
      }
      if (e.repeat) return
      if (e.code === 'Escape') {
        releaseFollow()
        cancelGlide()
        clearVel()
      }
      if (e.code === 'Home') {
        clearVel()
        resetView()
      }
      if (e.code === 'KeyZ') {
        cancelGlide()
        yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP - SNAP * 2
      }
      if (e.code === 'KeyX') {
        cancelGlide()
        yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP + SNAP * 2
      }
      if (!inInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const pcIdx = POSTCARD_KEYS[e.code]
        if (pcIdx !== undefined) {
          const pc = POSTCARDS[pcIdx]
          if (pc) {
            clearVel()
            const w = useWorld.getState()
            if (w.watching) w.setWatching(null)
            w.glideTo(pc)
          }
          return
        }
        if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
          const dir = e.code === 'BracketRight' ? 1 : -1
          const w = useWorld.getState()
          const nowMs = performance.now()
          const cache = cycleCache.current
          const valid =
            w.watching !== null &&
            w.watching === cache.lastId &&
            cache.list.length > 1 &&
            nowMs - cache.builtAt < 20000
          const list = valid ? cache.list : buildCycleList(w.watching, w.focus.x, w.focus.z)
          if (list.length > 0) {
            let nextIdx = dir > 0 ? 0 : list.length - 1
            if (w.watching) {
              const curIdx = list.indexOf(w.watching)
              nextIdx = ((curIdx < 0 ? 0 : curIdx) + dir + list.length) % list.length
            }
            const nextId = list[nextIdx]!
            cycleCache.current = { list, lastId: nextId, builtAt: valid ? cache.builtAt : nowMs }
            clearVel()
            w.setWatching(nextId)
            if (zoomTarget.current < ZOOM_DEFAULT) zoomTarget.current = ZOOM_DEFAULT
          }
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code)
    const onBlur = () => {
      keys.current.clear()
      camInput.held.clear()
      // a pointerup lost to alt-tab must not leave a ghost finger that turns the next press into a pinch
      ptrs.clear()
      pinch = null
      el.style.cursor = ''
      clearVel()
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('contextmenu', onContext)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      el.style.cursor = ''
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('contextmenu', onContext)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [camera, gl])

  const cancelSnap = (dir: -1 | 1) => {
    const w = useWorld.getState()
    if (w.glideTarget) w.clearGlide()
    yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP + dir * SNAP * 2
  }

  useFrame((state, delta) => {
    const cam = state.camera
    if (!(cam instanceof OrthographicCamera)) return
    const dt = Math.min(delta, 0.05)
    const world = useWorld.getState()
    const inertia = useSettings.getState().cameraInertia
    const k = keys.current
    const tg = target.current
    debug.frames++

    // reset indoor tracking when the watched person changes
    if (world.watching !== prevWatching.current) {
      prevWatching.current = world.watching
      autoIndoor.current = null
    }

    // a scripted look (dev hook) snaps the camera without easing
    const look = debug.look
    if (look) {
      debug.look = null
      if (world.glideTarget) world.clearGlide()
      prevGlide.current = null
      panVel.current.x = 0
      panVel.current.y = 0
      rotVel.current.yaw = 0
      rotVel.current.pitch = 0
      tg.x = look.x
      tg.z = look.z
      if (look.zoom !== undefined) {
        zoomTarget.current = MathUtils.clamp(look.zoom, MIN_ZOOM, MAX_ZOOM)
        cam.zoom = zoomTarget.current
        cam.updateProjectionMatrix()
      }
      if (look.yaw !== undefined) yaw.current = yawTarget.current = look.yaw
      if (look.pitch !== undefined) pitch.current = pitchTarget.current = MathUtils.clamp(look.pitch, PITCH_MIN, PITCH_MAX)
      anchor.current.until = 0
    }

    // initialize newly requested glide targets once (unwrapping yaw to take the shortest turn)
    if (world.glideTarget !== prevGlide.current) {
      prevGlide.current = world.glideTarget
      if (world.glideTarget) {
        anchor.current.until = 0
        panVel.current.x = 0
        panVel.current.y = 0
        rotVel.current.yaw = 0
        rotVel.current.pitch = 0
        if (world.glideTarget.zoom !== undefined) {
          zoomTarget.current = MathUtils.clamp(world.glideTarget.zoom, MIN_ZOOM, MAX_ZOOM)
        }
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
    if (held2.size > 0) {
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
      zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp((zin ? 1 : -1) * ZOOM_KEY_RATE * dt), MIN_ZOOM, MAX_ZOOM)
    }

    const angRate = inertia ? 11 : 42
    const zoomRate = inertia ? 9 : 42

    // rotation: Q / R held, then ease toward target
    if (k.has('KeyQ')) yawTarget.current -= ROTATE_KEY_SPEED * dt
    if (k.has('KeyR')) yawTarget.current += ROTATE_KEY_SPEED * dt
    yaw.current += (yawTarget.current - yaw.current) * (1 - Math.exp(-angRate * dt))
    // tilt: PageUp / PageDown held, then ease toward target
    if (k.has('PageUp')) pitchTarget.current = Math.min(PITCH_MAX, pitchTarget.current + PITCH_KEY_SPEED * dt)
    if (k.has('PageDown')) pitchTarget.current = Math.max(PITCH_MIN, pitchTarget.current - PITCH_KEY_SPEED * dt)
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

    // zoom eases from wherever it is; wheel / pinch keeps the point under the cursor in place
    const zoom0 = cam.zoom
    const zoom1 = zoom0 + (zoomTarget.current - zoom0) * (1 - Math.exp(-zoomRate * dt))
    const frame = MathUtils.smoothstep(CASE_ZOOM_SHOW - zoom1, 0, CASE_ZOOM_SHOW - CASE_ZOOM_FULL)
    if (Math.abs(zoom1 - zoom0) > 1e-4) {
      const a = anchor.current
      if (!world.watching && !world.glideTarget && frame === 0 && performance.now() < a.until) {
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
        const decay = Math.exp(-7.5 * dt)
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
      const glideRate = motion.reduced || !inertia ? 14 : 5.5
      const kg = 1 - Math.exp(-glideRate * dt)
      tg.x += (gx - tg.x) * kg
      tg.z += (gz - tg.z) * kg
      const posDone = Math.hypot(gx - tg.x, gz - tg.z) < 0.05
      const zoomDone = world.glideTarget.zoom === undefined || Math.abs(zoomTarget.current - cam.zoom) < 0.15
      const yawDone = world.glideTarget.yaw === undefined || Math.abs(yawTarget.current - yaw.current) < 0.005
      const pitchDone = world.glideTarget.pitch === undefined || Math.abs(pitchTarget.current - pitch.current) < 0.005
      if (posDone && zoomDone && yawDone && pitchDone) {
        tg.x = gx
        tg.z = gz
        world.clearGlide()
      }
    }

    // following a person: frame active multi-person scene midpoint if nearby, and ease zoom in indoors
    if (world.watching) {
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

        const indoorId = findEnterableAt(pose.x, pose.z)
        if (indoorId && indoorId !== autoIndoor.current) {
          autoIndoor.current = indoorId
          if (zoomTarget.current < FOLLOW_INDOOR_ZOOM) zoomTarget.current = FOLLOW_INDOOR_ZOOM
        } else if (!indoorId) {
          autoIndoor.current = null
        }
      }
    }

    tg.x = MathUtils.clamp(tg.x, minX, maxX)
    tg.z = MathUtils.clamp(tg.z, minZ, maxZ)

    // zoomed far out, frame the whole display case instead of the focus
    const fx = tg.x + (CASE_X - tg.x) * frame
    const fz = tg.z + (CASE_Z - tg.z) * frame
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
