import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { AdditiveBlending, Color, MeshBasicMaterial } from 'three'
import type { Mesh } from 'three'
import { P } from '../core/palette'
import { clampToWorld, useWorld } from '../core/store'

const DRAG_PX = 6
const MARK_SECONDS = 1.2

/** Invisible ground plane: a click (not a drag) sets the walk target and drops a fading ring there. */
export function ClickToMove() {
  const down = useRef<{ x: number; y: number } | null>(null)
  const ring = useRef<Mesh>(null)
  const age = useRef(MARK_SECONDS)
  const ringMat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: new Color(P.goldLight).multiplyScalar(2),
        toneMapped: false,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  )
  useEffect(() => () => ringMat.dispose(), [ringMat])

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    down.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY }
  }
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    const d = down.current
    down.current = null
    if (!d || e.nativeEvent.button !== 0) return
    if (Math.hypot(e.nativeEvent.clientX - d.x, e.nativeEvent.clientY - d.y) > DRAG_PX) return
    const w = useWorld.getState()
    if (w.photo || w.dialogue || w.pov) return
    const t = clampToWorld(e.point.x, e.point.z)
    w.setMoveTarget({ x: t.x, z: t.z })
    if (ring.current) ring.current.position.set(t.x, 0.06, t.z)
    age.current = 0
  }

  useFrame((_, dt) => {
    const m = ring.current
    if (!m) return
    age.current += dt
    const k = Math.min(age.current / MARK_SECONDS, 1)
    m.visible = k < 1
    ;(m.material as MeshBasicMaterial).opacity = (1 - k) * 0.9
    m.scale.setScalar(0.6 + k * 0.7)
  })

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 15]} onPointerDown={onDown} onPointerUp={onUp}>
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false} material={ringMat} renderOrder={5}>
        <ringGeometry args={[0.35, 0.5, 32]} />
      </mesh>
    </>
  )
}
