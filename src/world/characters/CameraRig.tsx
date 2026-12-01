import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera, Vector3 } from 'three'
import { useWorld } from '../core/store'

const OFFSET = new Vector3(20, 20, 20)
const MIN_ZOOM = 25
const MAX_ZOOM = 70

/** Follows the player with the isometric offset and eases the orthographic zoom. */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const focus = useRef(new Vector3())
  const ready = useRef(false)
  const zoomTarget = useRef(38)

  useEffect(() => {
    if (camera instanceof OrthographicCamera) zoomTarget.current = camera.zoom
    const el = gl.domElement
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomTarget.current = MathUtils.clamp(zoomTarget.current * Math.exp(-e.deltaY * 0.0008), MIN_ZOOM, MAX_ZOOM)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [camera, gl])

  useFrame((state, delta) => {
    const cam = state.camera
    if (!(cam instanceof OrthographicCamera)) return
    const dt = Math.min(delta, 0.05)
    const { player } = useWorld.getState()

    if (!ready.current) {
      focus.current.set(player.x, 0, player.z)
      ready.current = true
    } else {
      const k = 1 - Math.exp(-6 * dt)
      focus.current.x += (player.x - focus.current.x) * k
      focus.current.z += (player.z - focus.current.z) * k
    }

    cam.position.set(focus.current.x + OFFSET.x, OFFSET.y, focus.current.z + OFFSET.z)
    cam.lookAt(focus.current.x, 0, focus.current.z)

    const zk = 1 - Math.exp(-8 * dt)
    const nextZoom = cam.zoom + (zoomTarget.current - cam.zoom) * zk
    if (Math.abs(nextZoom - cam.zoom) > 1e-4) {
      cam.zoom = nextZoom
      cam.updateProjectionMatrix()
    }
  })

  return null
}
