import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'
import { LAYOUT } from '../core/layout'
import { CASE_ZOOM_FULL, CASE_ZOOM_SHOW } from '../scenery/displayCaseShared'

/** Orbit distance from the focus (the old fixed (20, 20, 20) offset); pitch sets how it splits into height and radius. */
const CAM_DIST = 20 * Math.sqrt(3)
/** Default elevation: the classic isometric ~35 deg of the (20, 20, 20) offset. */
const PITCH_DEFAULT = Math.atan2(20, 20 * Math.SQRT2)
const PITCH_MIN = MathUtils.degToRad(15)
const PITCH_MAX = MathUtils.degToRad(80)
const PITCH_KEY_SPEED = 0.9 // rad/s while PageUp / PageDown is held
/** Low enough to pull back and see the whole display case on its table. */
const MIN_ZOOM = 6
/** Centre of the display case: zooming out past CASE_ZOOM_SHOW eases the view from the player onto it. */
const CASE_X = (LAYOUT.diorama.minX + LAYOUT.diorama.maxX) / 2
const CASE_Z = (LAYOUT.diorama.minZ + LAYOUT.diorama.maxZ) / 2
/** Close-up at about figure height. */
const MAX_ZOOM = 120
/** Pan is in screen units; the panned focus is also clamped to the display case (LAYOUT.diorama). */
const MAX_PAN = 120
const ROTATE_KEY_SPEED = 1.6 // rad/s while Q / R is held
const DRAG_ROTATE = 0.006 // rad per px of right-button drag (horizontal: orbit, vertical: tilt)
const SNAP = Math.PI / 4
const POV_EYE_Y = 1.25
const POV_DROP_Y = 4.2
const POV_FOV_DEFAULT = 65
const POV_FOV_MIN = 35
const POV_FOV_MAX = 85

/**
 * Follows the player with an isometric offset, or switches to a Google-Maps-style
 * first-person Street View PoV (toggled with V).
 * Mouse: wheel zooms, left-drag pans (or looks in PoV), right-drag rotates (sideways) and tilts (up/down).
 * Keys: Q / R rotate, PageUp / PageDown tilt, Home resets, V toggles Street View PoV.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const set = useThree((s) => s.set)
  const pov = useWorld((s) => s.pov)

  const isoCam = useRef<OrthographicCamera | null>(null)
  const povCam = useRef<PerspectiveCamera | null>(null)
  const focus = useRef(new Vector3())
  const ready = useRef(false)
  const zoomTarget = useRef(38)
  const yawTarget = useRef(0)
  const yaw = useRef(0)
  const pitchTarget = useRef(PITCH_DEFAULT)
  const pitch = useRef(PITCH_DEFAULT)
  const pan = useRef({ x: 0, z: 0 }) // screen-space pan, in world units (right, up)
  const lastPlayer = useRef({ x: 0, z: 0 })
  const keys = useRef<Set<string>>(null as unknown as Set<string>)
  keys.current ??= new Set<string>()

  // Street View PoV state
  const povYawTarget = useRef(Math.PI / 4)
  const povYaw = useRef(Math.PI / 4)
  const povPitchTarget = useRef(0.05)
  const povPitch = useRef(0.05)
  const povFovTarget = useRef(POV_FOV_DEFAULT)
  const povDropY = useRef(POV_EYE_Y)

  useEffect(() => {
    if (camera instanceof OrthographicCamera && !isoCam.current) {
      isoCam.current = camera
    }
  }, [camera])

  useEffect(() => {
    if (pov) {
      const st = useWorld.getState()
      povYawTarget.current = st.playerYaw
      povYaw.current = st.playerYaw
      povPitchTarget.current = 0.05
      povPitch.current = 0.05
      povFovTarget.current = POV_FOV_DEFAULT
      povDropY.current = motion.reduced ? POV_EYE_Y : POV_DROP_Y
      if (!povCam.current) {
        povCam.current = new PerspectiveCamera(POV_FOV_DEFAULT, size.width / size.height, 0.08, 250)
      }
      povCam.current.fov = POV_FOV_DEFAULT
      povCam.current.aspect = size.width / size.height
      povCam.current.updateProjectionMatrix()
      set({ camera: povCam.current })
    } else if (isoCam.current && camera !== isoCam.current) {
      set({ camera: isoCam.current })
    }
  }, [pov, set]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (povCam.current && size.width > 0 && size.height > 0) {
      povCam.current.aspect = size.width / size.height
      povCam.current.updateProjectionMatrix()
    }
  }, [size.width, size.height])

  useEffect(() => {
    if (camera instanceof OrthographicCamera) zoomTarget.current = camera.zoom
    const el = gl.domElement
    let drag: { button: number; x: number; y: number } | null = null

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (useWorld.getState().pov) {
        povFovTarget.current = MathUtils.clamp(povFovTarget.current + e.deltaY * 0.04, POV_FOV_MIN, POV_FOV_MAX)
      } else {
        zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp(-e.deltaY * 0.0008), MIN_ZOOM, MAX_ZOOM)
      }
    }
    const onDown = (e: PointerEvent) => {
      drag = { button: e.button, x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
      el.style.cursor = useWorld.getState().pov ? 'grabbing' : e.button === 0 ? 'grabbing' : 'ew-resize'
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      if (useWorld.getState().pov) {
        povYawTarget.current += dx * 0.005
        povPitchTarget.current = MathUtils.clamp(povPitchTarget.current + dy * 0.004, -0.55, 0.75)
      } else if (drag.button === 0) {
        const cam = camera as OrthographicCamera
        const perPx = 1 / cam.zoom
        // dragging moves the world with the cursor; a screen-up pixel covers 1 / sin(pitch) of ground
        pan.current.x = MathUtils.clamp(pan.current.x - dx * perPx, -MAX_PAN, MAX_PAN)
        pan.current.z = MathUtils.clamp(pan.current.z + (dy * perPx) / Math.sin(pitch.current), -MAX_PAN, MAX_PAN)
      } else {
        yawTarget.current += dx * DRAG_ROTATE
        // dragging down lifts the camera toward a top-down view
        pitchTarget.current = MathUtils.clamp(pitchTarget.current + dy * DRAG_ROTATE * 0.6, PITCH_MIN, PITCH_MAX)
      }
    }
    const onUp = (e: PointerEvent) => {
      drag = null
      el.style.cursor = ''
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    }
    const onContext = (e: Event) => e.preventDefault()
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current.add(e.code)
      const w = useWorld.getState()
      if (e.code === 'KeyV' && !e.repeat && !w.dialogue && !w.photo) {
        w.setPov(!w.pov)
        return
      }
      if (e.code === 'Escape' && !e.repeat && !w.dialogue && !w.photo && w.pov) {
        w.setPov(false)
        return
      }
      if (w.pov) {
        if (e.code === 'Home') {
          povPitchTarget.current = 0.05
          povFovTarget.current = POV_FOV_DEFAULT
        }
        if (e.code === 'KeyZ' && !e.repeat) povYawTarget.current = Math.round(povYawTarget.current / SNAP) * SNAP - SNAP * 2
        if (e.code === 'KeyX' && !e.repeat) povYawTarget.current = Math.round(povYawTarget.current / SNAP) * SNAP + SNAP * 2
        return
      }
      if (e.code === 'Home') {
        yawTarget.current = Math.round(yaw.current / (Math.PI * 2)) * Math.PI * 2
        pitchTarget.current = PITCH_DEFAULT
        pan.current = { x: 0, z: 0 }
      }
      if (e.code === 'KeyZ' && !e.repeat) yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP - SNAP * 2
      if (e.code === 'KeyX' && !e.repeat) yawTarget.current = Math.round(yawTarget.current / SNAP) * SNAP + SNAP * 2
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
    const dt = Math.min(delta, 0.05)
    const world = useWorld.getState()
    const { player } = world

    if (world.pov && cam instanceof PerspectiveCamera) {
      if (keys.current.has('KeyQ')) povYawTarget.current += ROTATE_KEY_SPEED * dt
      if (keys.current.has('KeyR')) povYawTarget.current -= ROTATE_KEY_SPEED * dt
      const k = 1 - Math.exp(-12 * dt)
      povYaw.current += (povYawTarget.current - povYaw.current) * k
      povPitch.current += (povPitchTarget.current - povPitch.current) * k
      povDropY.current += (POV_EYE_Y - povDropY.current) * (1 - Math.exp(-8 * dt))
      if (Math.abs(world.camYaw - povYaw.current) > 1e-4) world.setCamYaw(povYaw.current)

      const cp = Math.cos(povPitch.current)
      cam.position.set(player.x, povDropY.current, player.z)
      cam.lookAt(
        player.x + Math.sin(povYaw.current) * cp,
        povDropY.current + Math.sin(povPitch.current),
        player.z + Math.cos(povYaw.current) * cp,
      )
      const talkFov = world.dialogue && !motion.reduced ? -8 : 0
      const targetFov = MathUtils.clamp(povFovTarget.current + talkFov, POV_FOV_MIN - 5, POV_FOV_MAX)
      if (Math.abs(targetFov - cam.fov) > 0.05) {
        cam.fov += (targetFov - cam.fov) * (1 - Math.exp(-8 * dt))
        cam.updateProjectionMatrix()
      }
      return
    }

    if (!(cam instanceof OrthographicCamera)) return

    // rotation: Q / R held, then ease toward target
    if (keys.current.has('KeyQ')) yawTarget.current -= ROTATE_KEY_SPEED * dt
    if (keys.current.has('KeyR')) yawTarget.current += ROTATE_KEY_SPEED * dt
    yaw.current += (yawTarget.current - yaw.current) * (1 - Math.exp(-10 * dt))
    // tilt: PageUp / PageDown held, then ease toward target
    if (keys.current.has('PageUp')) pitchTarget.current = Math.min(PITCH_MAX, pitchTarget.current + PITCH_KEY_SPEED * dt)
    if (keys.current.has('PageDown')) pitchTarget.current = Math.max(PITCH_MIN, pitchTarget.current - PITCH_KEY_SPEED * dt)
    pitch.current += (pitchTarget.current - pitch.current) * (1 - Math.exp(-10 * dt))
    if (Math.abs(world.camYaw - yaw.current) > 1e-4) world.setCamYaw(yaw.current)

    // zoomed far out, frame the whole display case instead of the player
    const frame = MathUtils.smoothstep(CASE_ZOOM_SHOW - cam.zoom, 0, CASE_ZOOM_SHOW - CASE_ZOOM_FULL)
    const tx = player.x + (CASE_X - player.x) * frame
    const tz = player.z + (CASE_Z - player.z) * frame
    if (!ready.current) {
      focus.current.set(tx, 0, tz)
      lastPlayer.current.x = player.x
      lastPlayer.current.z = player.z
      ready.current = true
    } else {
      const k = 1 - Math.exp(-6 * dt)
      focus.current.x += (tx - focus.current.x) * k
      focus.current.z += (tz - focus.current.z) * k
    }

    // walking pulls a panned view back to the player
    if (player.x !== lastPlayer.current.x || player.z !== lastPlayer.current.z) {
      lastPlayer.current.x = player.x
      lastPlayer.current.z = player.z
      const back = Math.exp(-3 * dt)
      pan.current.x *= back
      pan.current.z *= back
    }

    const c = Math.cos(yaw.current)
    const s = Math.sin(yaw.current)
    const S = Math.SQRT1_2
    // rotate base screen axes right=(S,-S) and up=(-S,-S) by yaw (same rotation as the offset / Player)
    const rx = S * c - S * s
    const rz = -S * s - S * c
    const ux = -S * c - S * s
    const uz = S * s - S * c
    const { minX, maxX, minZ, maxZ } = LAYOUT.diorama
    const fx = MathUtils.clamp(focus.current.x + pan.current.x * rx + pan.current.z * ux, minX, maxX)
    const fz = MathUtils.clamp(focus.current.z + pan.current.x * rz + pan.current.z * uz, minZ, maxZ)
    // write a clamped focus back into the pan (r and u are orthonormal), so dragging back responds at once
    const px = fx - focus.current.x
    const pz = fz - focus.current.z
    pan.current.x = px * rx + pz * rz
    pan.current.z = px * ux + pz * uz

    // orbit around the focus: the (+1, +1) direction rotated by yaw, split into radius and height by pitch
    const hr = CAM_DIST * Math.cos(pitch.current) * S
    const ox = hr * (c + s)
    const oz = hr * (c - s)
    cam.position.set(fx + ox, CAM_DIST * Math.sin(pitch.current), fz + oz)
    cam.lookAt(fx, 0, fz)

    // a gentle push-in while talking; the zoom always eases from wherever it is, so it can be interrupted at any time
    const talkZoom = world.dialogue && !motion.reduced ? 1.15 : 1
    const zk = 1 - Math.exp(-8 * dt)
    const nextZoom = cam.zoom + (MathUtils.clamp(zoomTarget.current * talkZoom, MIN_ZOOM, MAX_ZOOM * 1.15) - cam.zoom) * zk
    if (Math.abs(nextZoom - cam.zoom) > 1e-4) {
      cam.zoom = nextZoom
      cam.updateProjectionMatrix()
    }
  })

  return null
}
