import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { resolveMovement, useWorld } from '../core/store'
import { Character } from './Character'
import { lerpAngle } from './angle'
import { findNpc } from './npcData'

const WALK_SPEED = 4.5
const RUN_SPEED = 7.5
const SQRT_HALF = Math.SQRT1_2
const MOVE_KEYS = new Set(['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'Space'])
const INTERACT_KEYS = new Set(['KeyE', 'Space'])
const ADVANCE_KEYS = new Set(['KeyE', 'Space', 'Enter'])

/**
 * Player-controlled character. Movement is camera-relative for the isometric
 * camera: W/Up goes toward screen-top (world -X,-Z), D/Right toward (+X,-Z).
 */
export function Player() {
  const group = useRef<Group>(null)
  const keys = useRef(new Set<string>())
  const pos = useRef<{ x: number; z: number }>({ x: LAYOUT.playerSpawn.x, z: LAYOUT.playerSpawn.z })
  const yaw = useRef(Math.PI / 4)
  const sent = useRef<{ x: number; z: number } | null>(null)
  const movingRef = useRef(false)
  const [walking, setWalking] = useState(false)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const code = e.code
      if (MOVE_KEYS.has(code)) e.preventDefault()
      keys.current.add(code)

      const w = useWorld.getState()
      if (w.dialogue) {
        if (code === 'Escape') w.closeDialogue()
        else if (ADVANCE_KEYS.has(code) && !e.repeat) w.advanceDialogue()
        return
      }
      if (INTERACT_KEYS.has(code) && !e.repeat && w.nearbyNpc) {
        const def = findNpc(w.nearbyNpc.id)
        if (def) w.openDialogue(def.name, [...def.lines])
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.code)
    }
    const clear = () => keys.current.clear()

    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const dt = Math.min(delta, 0.05)
    const w = useWorld.getState()
    const k = keys.current
    const held = (...codes: string[]) => codes.some((c) => k.has(c))

    let f = 0
    let r = 0
    if (!w.dialogue) {
      if (held('KeyW', 'ArrowUp')) f += 1
      if (held('KeyS', 'ArrowDown')) f -= 1
      if (held('KeyD', 'ArrowRight')) r += 1
      if (held('KeyA', 'ArrowLeft')) r -= 1
    }

    // forward = (-1,0,-1)/√2 (screen-up), right = (1,0,-1)/√2
    let dx = (r - f) * SQRT_HALF
    let dz = (-f - r) * SQRT_HALF
    // rotate the input with the camera so W is always screen-up
    const cy = Math.cos(w.camYaw)
    const sy = Math.sin(w.camYaw)
    const rx = dx * cy + dz * sy
    dz = -dx * sy + dz * cy
    dx = rx
    const len = Math.hypot(dx, dz)
    const moving = len > 0
    if (moving) {
      dx /= len
      dz /= len
    }

    const p = pos.current
    if (moving) {
      const speed = held('ShiftLeft', 'ShiftRight') ? RUN_SPEED : WALK_SPEED
      const next = resolveMovement(p.x + dx * speed * dt, p.z + dz * speed * dt, 0.4)
      p.x = next.x
      p.z = next.z
      yaw.current = lerpAngle(yaw.current, Math.atan2(dx, dz), 1 - Math.exp(-14 * dt))
    }

    g.position.set(p.x, 0, p.z)
    g.rotation.y = yaw.current

    if (movingRef.current !== moving) {
      movingRef.current = moving
      setWalking(moving)
    }

    const last = sent.current
    if (!last || Math.abs(last.x - p.x) > 1e-3 || Math.abs(last.z - p.z) > 1e-3) {
      sent.current = { x: p.x, z: p.z }
      w.setPlayer(p.x, p.z)
    }
  })

  return (
    <group ref={group} position={[LAYOUT.playerSpawn.x, 0, LAYOUT.playerSpawn.z]}>
      {/* warm glowing ring + soft shadow so the player is easy to spot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <circleGeometry args={[0.46, 24]} />
        <meshBasicMaterial color={P.nightDeep} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.42, 0.5, 32]} />
        <meshBasicMaterial color={P.goldLight} transparent opacity={0.75} depthWrite={false} toneMapped={false} />
      </mesh>

      <Character
        coat={P.coatMustard}
        hat={P.red}
        scarf={P.scarf}
        skin={P.skin}
        hair={P.woodDark}
        hatStyle="bobble"
        walking={walking}
      />
    </group>
  )
}
