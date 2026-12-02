import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera, Vector3 } from 'three'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'

const OFFSET = new Vector3(20, 20, 20)
const MIN_ZOOM = 25
const MAX_ZOOM = 70
const MAX_PAN = 16
const ROTATE_KEY_SPEED = 1.6 // rad/s while Q / R is held
const DRAG_ROTATE = 0.006 // rad per px of right-button drag
const SNAP = Math.PI / 4

/**
 * Follows the player with an isometric offset. Mouse: wheel zooms, left-drag
 * pans the view (it eases back once the player walks), right-drag rotates.
 * Keys: Q / R rotate, Home resets the view.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const focus = useRef(new Vector3())
  const ready = useRef(false)
  const zoomTarget = useRef(38)
  const yawTarget = useRef(0)
  const yaw = useRef(0)
  const pan = useRef({ x: 0, z: 0 }) // screen-space pan, in world units (right, up)
  const lastPlayer = useRef({ x: 0, z: 0 })
  const keys = useRef<Set<string>>(null as unknown as Set<string>)
  keys.current ??= new Set<string>()

  useEffect(() => {
    if (camera instanceof OrthographicCamera) zoomTarget.current = camera.zoom
    const el = gl.domElement
    let drag: { button: number; x: number; y: number } | null = null

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp(-e.deltaY * 0.0008), MIN_ZOOM, MAX_ZOOM)
    }
    const onDown = (e: PointerEvent) => {
      drag = { button: e.button, x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
      el.style.cursor = e.button === 0 ? 'grabbing' : 'ew-resize'
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      if (drag.button === 0) {
        const cam = camera as OrthographicCamera
        const perPx = 1 / cam.zoom
        // dragging moves the world with the cursor; screen-up is ~1.41x ground distance in iso
        pan.current.x = MathUtils.clamp(pan.current.x - dx * perPx, -MAX_PAN, MAX_PAN)
        pan.current.z = MathUtils.clamp(pan.current.z + dy * perPx * 1.6, -MAX_PAN, MAX_PAN)
      } else {
        yawTarget.current += dx * DRAG_ROTATE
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
      if (e.code === 'Home') {
        yawTarget.current = Math.round(yaw.current / (Math.PI * 2)) * Math.PI * 2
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
    const { player } = world

    // rotation: Q / R held, then ease toward target
    if (keys.current.has('KeyQ')) yawTarget.current -= ROTATE_KEY_SPEED * dt
    if (keys.current.has('KeyR')) yawTarget.current += ROTATE_KEY_SPEED * dt
    yaw.current += (yawTarget.current - yaw.current) * (1 - Math.exp(-10 * dt))
    if (Math.abs(world.camYaw - yaw.current) > 1e-4) world.setCamYaw(yaw.current)

    if (!ready.current) {
      focus.current.set(player.x, 0, player.z)
      lastPlayer.current.x = player.x
      lastPlayer.current.z = player.z
      ready.current = true
    } else {
      const k = 1 - Math.exp(-6 * dt)
      focus.current.x += (player.x - focus.current.x) * k
      focus.current.z += (player.z - focus.current.z) * k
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
    const fx = focus.current.x + pan.current.x * rx + pan.current.z * ux
    const fz = focus.current.z + pan.current.x * rz + pan.current.z * uz

    // orbit the isometric offset around the focus
    const ox = OFFSET.x * c + OFFSET.z * s
    const oz = -OFFSET.x * s + OFFSET.z * c
    cam.position.set(fx + ox, OFFSET.y, fz + oz)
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
