import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera } from 'three'
import { useWorld } from '../core/store'
import { LAYOUT } from '../core/layout'
import { debug } from '../core/debug'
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
/** Wheel zoom stays anchored on the cursor for this long after the last wheel tick. */
const WHEEL_ANCHOR_S = 0.6
const SNAP = Math.PI / 4
const PAN_KEYS = new Set(['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'])
/** Keys a focused HUD control (range, select) handles itself. */
const CONTROL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Home', 'End', 'PageUp', 'PageDown'])
const held = (k: Set<string>, a: string, b: string) => k.has(a) || k.has(b)

type Ptr = { x: number; y: number; button: number; touch: boolean }

/**
 * The free camera, the only point of view: an orthographic orbit around a focus point on the ground.
 * Mouse: left-drag pans, right-drag orbits (sideways) and tilts (up/down), wheel zooms toward the cursor.
 * Touch: one finger pans, two fingers pinch to zoom and twist to orbit.
 * Keys: WASD / arrows pan (Shift faster), Q / R orbit, Z / X snap-orbit, PageUp / PageDown tilt, Home resets, Esc stops following.
 * Clicking a person (Npcs) sets `watching`: the focus then eases after them until a pan, Esc or a click on empty ground.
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
  // wheel anchor: cursor offset from the canvas centre (px) and when it expires (performance.now ms)
  const anchor = useRef({ sx: 0, sy: 0, until: 0 })
  // screen-space pan accumulated by pointer events, applied (and cleared) on the next frame: right px, down px
  const dragPan = useRef({ x: 0, y: 0 })
  const keys = useRef<Set<string>>(null as unknown as Set<string>)
  keys.current ??= new Set<string>()

  useEffect(() => {
    if (camera instanceof OrthographicCamera) zoomTarget.current = camera.zoom
    const el = gl.domElement
    const ptrs = new Map<number, Ptr>()
    // travel of the current press, to tell a click from a drag
    let travel = 0
    // previous two-finger span and angle
    let pinch: { d: number; a: number; mx: number; my: number } | null = null

    const releaseFollow = () => {
      const w = useWorld.getState()
      if (w.watching) w.setWatching(null)
    }
    const twoFinger = () => {
      const [a, b] = [...ptrs.values()]
      if (!a || !b) return null
      return { d: Math.hypot(b.x - a.x, b.y - a.y), a: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp(-e.deltaY * 0.0008), MIN_ZOOM, MAX_ZOOM)
      const r = el.getBoundingClientRect()
      anchor.current.sx = e.clientX - r.left - r.width / 2
      anchor.current.sy = e.clientY - r.top - r.height / 2
      anchor.current.until = performance.now() + WHEEL_ANCHOR_S * 1000
    }
    const onDown = (e: PointerEvent) => {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, touch: e.pointerType === 'touch' })
      if (ptrs.size === 1) travel = 0
      pinch = ptrs.size === 2 ? twoFinger() : null
      el.setPointerCapture(e.pointerId)
      if (e.pointerType !== 'touch') el.style.cursor = e.button === 0 ? 'grabbing' : 'ew-resize'
    }
    const onMove = (e: PointerEvent) => {
      const p = ptrs.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (ptrs.size >= 2) {
        // pinch zooms, twist orbits, the midpoint pans
        const now = twoFinger()
        if (now && pinch) {
          if (pinch.d > 1 && now.d > 1) zoomTarget.current = MathUtils.clamp(zoomTarget.current * (now.d / pinch.d), MIN_ZOOM, MAX_ZOOM)
          let da = now.a - pinch.a
          if (da > Math.PI) da -= Math.PI * 2
          if (da < -Math.PI) da += Math.PI * 2
          yawTarget.current -= da
          dragPan.current.x += now.mx - pinch.mx
          dragPan.current.y += now.my - pinch.my
          travel = DRAG_PX + 1
        }
        pinch = now
        return
      }
      travel += Math.abs(dx) + Math.abs(dy)
      if (p.button === 0 || p.touch) {
        dragPan.current.x += dx
        dragPan.current.y += dy
        // a real drag (not the jitter of a click) lets go of the person being followed
        if (travel > DRAG_PX) releaseFollow()
      } else {
        yawTarget.current += dx * DRAG_ROTATE
        // dragging down lifts the camera toward a top-down view
        pitchTarget.current = MathUtils.clamp(pitchTarget.current + dy * DRAG_ROTATE * 0.6, PITCH_MIN, PITCH_MAX)
      }
    }
    const onUp = (e: PointerEvent) => {
      ptrs.delete(e.pointerId)
      pinch = ptrs.size === 2 ? twoFinger() : null
      if (ptrs.size === 0) el.style.cursor = ''
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    }
    const onContext = (e: Event) => e.preventDefault()
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      // a focused HUD control (volume slider, select) keeps the keys it uses itself
      if (CONTROL_KEYS.has(e.code) && t?.closest?.('input, select, textarea')) return
      if (PAN_KEYS.has(e.code) || e.code === 'PageUp' || e.code === 'PageDown') e.preventDefault()
      keys.current.add(e.code)
      if (PAN_KEYS.has(e.code)) releaseFollow()
      if (e.repeat) return
      if (e.code === 'Escape') releaseFollow()
      if (e.code === 'Home') {
        releaseFollow()
        yawTarget.current = Math.round(yaw.current / (Math.PI * 2)) * Math.PI * 2
        pitchTarget.current = PITCH_DEFAULT
        zoomTarget.current = ZOOM_DEFAULT
        target.current.x = LAYOUT.cameraStart.x
        target.current.z = LAYOUT.cameraStart.z
      }
      if (e.code === 'KeyZ') yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP - SNAP * 2
      if (e.code === 'KeyX') yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP + SNAP * 2
    }
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code)
    const onBlur = () => keys.current.clear()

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

  useFrame((state, delta) => {
    const cam = state.camera
    if (!(cam instanceof OrthographicCamera)) return
    const dt = Math.min(delta, 0.05)
    const world = useWorld.getState()
    const k = keys.current
    const tg = target.current
    debug.frames++

    // a scripted look (dev hook) snaps the camera without easing
    const look = debug.look
    if (look) {
      debug.look = null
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

    // rotation: Q / R held, then ease toward target
    if (k.has('KeyQ')) yawTarget.current -= ROTATE_KEY_SPEED * dt
    if (k.has('KeyR')) yawTarget.current += ROTATE_KEY_SPEED * dt
    yaw.current += (yawTarget.current - yaw.current) * (1 - Math.exp(-10 * dt))
    // tilt: PageUp / PageDown held, then ease toward target
    if (k.has('PageUp')) pitchTarget.current = Math.min(PITCH_MAX, pitchTarget.current + PITCH_KEY_SPEED * dt)
    if (k.has('PageDown')) pitchTarget.current = Math.max(PITCH_MIN, pitchTarget.current - PITCH_KEY_SPEED * dt)
    pitch.current += (pitchTarget.current - pitch.current) * (1 - Math.exp(-10 * dt))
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

    // zoom eases from wherever it is; the wheel keeps the point under the cursor in place
    const zoom0 = cam.zoom
    const zoom1 = zoom0 + (zoomTarget.current - zoom0) * (1 - Math.exp(-8 * dt))
    const frame = MathUtils.smoothstep(CASE_ZOOM_SHOW - zoom1, 0, CASE_ZOOM_SHOW - CASE_ZOOM_FULL)
    if (Math.abs(zoom1 - zoom0) > 1e-4) {
      const a = anchor.current
      if (!world.watching && frame === 0 && performance.now() < a.until) {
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

    // following a person: ease after them (they walk slower than the ease, so it never overshoots)
    if (world.watching) {
      const pose = npcPoses.get(world.watching)
      if (pose) {
        const kf = 1 - Math.exp(-4 * dt)
        tg.x += (pose.x - tg.x) * kf
        tg.z += (pose.z - tg.z) * kf
      }
    }

    const { minX, maxX, minZ, maxZ } = LAYOUT.diorama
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
