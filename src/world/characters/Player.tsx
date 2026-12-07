import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { debug } from '../core/debug'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { newFollower, steerTarget, type Follower } from '../core/nav'
import { stick, typing } from '../core/input'
import { resolveMovement, useWorld, type Seat } from '../core/store'
import { Character } from './Character'
import { lerpAngle } from './angle'
import { findNpc } from './npcData'
import { interactableWins, isFreeForPlayer } from '../interact/activities'

const WALK_SPEED = 4.5
const RUN_SPEED = 7.5
const SQRT_HALF = Math.SQRT1_2
const MOVE_KEYS = new Set(['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'Space'])
/** True when either key is held (no per-frame closure or rest array). */
const held = (k: Set<string>, a: string, b: string) => k.has(a) || k.has(b)
const INTERACT_KEYS = new Set(['KeyE', 'Space'])
const ADVANCE_KEYS = new Set(['KeyE', 'Space', 'Enter'])

/**
 * Player-controlled character. Movement is camera-relative for the isometric
 * camera: W/Up goes toward screen-top (world -X,-Z), D/Right toward (+X,-Z).
 */
/** keys a focused range/select handles itself */
const CONTROL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Home', 'End', 'PageUp', 'PageDown'])

export function Player() {
  const group = useRef<Group>(null)
  const keys = useRef<Set<string>>(null as unknown as Set<string>)
  keys.current ??= new Set<string>()
  const stall = useRef(0)
  const follower = useRef<Follower>(null as unknown as Follower)
  follower.current ??= newFollower()
  const pos = useRef<{ x: number; z: number }>({ x: LAYOUT.playerSpawn.x, z: LAYOUT.playerSpawn.z })
  const yaw = useRef(Math.PI / 4)
  const sent = useRef<{ x: number; z: number } | null>(null)
  const nearId = useRef<string | null>(null)
  const nearPrompt = useRef<string>('')
  const lastSeat = useRef<Seat | null>(null)
  const movingRef = useRef(false)
  const [walking, setWalking] = useState(false)
  const emote = useWorld((s) => s.emote)
  const seat = useWorld((s) => s.seat)
  const pov = useWorld((s) => s.pov)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const code = e.code
      // a focused HUD control (volume slider, select) keeps the keys it uses itself: arrows adjust it instead of walking.
      // Every other key (E, Escape, WASD, P...) still reaches the game.
      const t = e.target as HTMLElement | null
      if (CONTROL_KEYS.has(code) && t?.closest?.('input, select, textarea')) return
      if (MOVE_KEYS.has(code)) e.preventDefault()
      keys.current.add(code)

      const w = useWorld.getState()
      if (w.dialogue) {
        const pick = code === 'Digit1' ? 0 : code === 'Digit2' ? 1 : code === 'Digit3' ? 2 : -1
        if (code === 'Escape') w.closeDialogue()
        else if (pick >= 0 && !e.repeat) {
          // the choice buttons only appear once the line has finished typing
          if (typing.done) w.chooseDialogue(pick)
          else typing.finish?.()
        }
        else if (ADVANCE_KEYS.has(code) && !e.repeat) {
          if (typing.done) w.advanceDialogue()
          else typing.finish?.()
        }
        return
      }
      if (w.photo) {
        if (code === 'KeyP' || code === 'Escape') w.setPhoto(false)
        return
      }
      if (code === 'KeyP' && !e.repeat) {
        w.setPhoto(true)
        return
      }
      if (e.repeat) return
      if (w.seat) {
        // number-key emotes would clear the seat silently; E stands up
      } else if (code === 'Digit1') w.setEmote(w.emote === 'wave' ? null : 'wave')
      else if (code === 'Digit2') w.setEmote(w.emote === 'dance' ? null : 'dance')
      else if (code === 'Digit3') w.setEmote(w.emote === 'sit' ? null : 'sit')
      if (INTERACT_KEYS.has(code)) {
        if (w.seat) {
          w.setSeat(null)
          w.setEmote(null)
        } else if (w.nearbyNpc && !interactableWins(w)) {
          const def = findNpc(w.nearbyNpc.id)
          if (def) {
            const n = w.markTalked(def.id)
            const rep = def.repeat
            const flagged = Object.keys(def.flagLines ?? {}).find((f) => w.flags[f])
            const lines =
              (n > 0 && flagged && def.flagLines?.[flagged]) ||
              (n > 0 && rep && rep.length > 0 ? rep[(n - 1) % rep.length] : undefined) ||
              def.lines
            // ask once, and keep asking until the player answers with an option that sets a flag
            const answered = def.ask?.options.some((o) => o.set && w.flags[o.set])
            const ask = def.ask && !answered ? def.ask : null
            w.openDialogue(
              def.name,
              ask ? [...lines, ask.prompt] : [...lines],
              ask?.options.map((o) => ({ label: o.label, reply: [...o.reply], set: o.set })),
            )
          }
        } else if (w.nearbyInteract) {
          w.interactables[w.nearbyInteract.id]?.run()
        }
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
    if (import.meta.env.DEV) {
      // dev-only playtest hook: runs before the state snapshot below, so a teleport
      // out of a seat is seen by the rest of this frame
      debug.frames++
      if (debug.teleport) {
        const t = resolveMovement(debug.teleport.x, debug.teleport.z, 0.4)
        pos.current.x = t.x
        pos.current.z = t.z
        debug.teleport = null
        lastSeat.current = null
        const s = useWorld.getState()
        s.setMoveTarget(null)
        s.setSeat(null)
        s.setEmote(null)
      }
    }
    const w = useWorld.getState()
    const k = keys.current

    let f = 0
    let r = 0
    const frozen = w.dialogue !== null || w.photo
    if (!frozen) {
      if (held(k, 'KeyW', 'ArrowUp')) f += 1
      if (held(k, 'KeyS', 'ArrowDown')) f -= 1
      if (held(k, 'KeyD', 'ArrowRight')) r += 1
      if (held(k, 'KeyA', 'ArrowLeft')) r -= 1
      f += stick.y
      r += stick.x
      // click/tap-to-move: steer toward the target until close; any manual input cancels it
      if (f !== 0 || r !== 0) {
        if (w.moveTarget) w.setMoveTarget(null)
      } else if (w.moveTarget) {
        const goal = w.moveTarget
        // path around colliders; null means arrived (or the closest reachable point is reached)
        const wp = Math.hypot(goal.x - pos.current.x, goal.z - pos.current.z) < 0.25 ? null : steerTarget(follower.current, pos.current.x, pos.current.z, goal.x, goal.z)
        if (!wp) w.setMoveTarget(null)
        else {
          const tx = wp.x - pos.current.x
          const tz = wp.z - pos.current.z
          // invert the screen-relative mapping below so the character walks straight at the waypoint
          const cy0 = Math.cos(w.camYaw)
          const sy0 = Math.sin(w.camYaw)
          const wx = tx * cy0 - tz * sy0
          const wz = tx * sy0 + tz * cy0
          const n = Math.hypot(wx, wz)
          r = (wx / n - wz / n) * SQRT_HALF
          f = (-wx / n - wz / n) * SQRT_HALF
        }
      }
    }

    let dx: number
    let dz: number
    if (w.pov) {
      // Street View PoV: W moves forward in the camera look direction, D strafes right.
      dx = f * Math.sin(w.camYaw) - r * Math.cos(w.camYaw)
      dz = f * Math.cos(w.camYaw) + r * Math.sin(w.camYaw)
    } else {
      // forward = (-1,0,-1)/√2 (screen-up), right = (1,0,-1)/√2
      dx = (r - f) * SQRT_HALF
      dz = (-f - r) * SQRT_HALF
      // rotate the input with the camera so W is always screen-up
      const cy = Math.cos(w.camYaw)
      const sy = Math.sin(w.camYaw)
      const rx = dx * cy + dz * sy
      dz = -dx * sy + dz * cy
      dx = rx
    }
    const len = Math.hypot(dx, dz)
    const moving = len > 0
    if (moving && w.emote) w.setEmote(null)
    if (moving) {
      dx /= len
      dz /= len
    }

    const p = pos.current
    let seatY = 0
    const activeSeat = w.seat
    if (activeSeat && w.emote === 'sit' && !moving) {
      lastSeat.current = activeSeat
      p.x = activeSeat.x
      p.z = activeSeat.z
      yaw.current = lerpAngle(yaw.current, activeSeat.rotY, 1 - Math.exp(-16 * dt))
      seatY = activeSeat.y
      if (Math.abs(w.playerYaw - yaw.current) > 1e-3) w.setPlayerYaw(yaw.current)
    } else {
      if (lastSeat.current) {
        p.x = lastSeat.current.exitX
        p.z = lastSeat.current.exitZ
        lastSeat.current = null
        if (w.seat) w.setSeat(null)
      }
      if (moving) {
        const speed = held(k, 'ShiftLeft', 'ShiftRight') ? RUN_SPEED : WALK_SPEED
        const next = resolveMovement(p.x + dx * speed * dt, p.z + dz * speed * dt, 0.4)
        // click-to-move: give up when a collider or the map edge pins us (little real progress for ~1 s)
        if (w.moveTarget) {
          const step = Math.hypot(next.x - p.x, next.z - p.z)
          stall.current = step < speed * dt * 0.3 ? stall.current + dt : 0
          if (stall.current > 1) {
            w.setMoveTarget(null)
            stall.current = 0
          }
        } else stall.current = 0
        p.x = next.x
        p.z = next.z
        yaw.current = lerpAngle(yaw.current, Math.atan2(dx, dz), 1 - Math.exp(-14 * dt))
        if (Math.abs(w.playerYaw - yaw.current) > 1e-3) w.setPlayerYaw(yaw.current)
      }
    }

    g.position.set(p.x, seatY, p.z)
    g.rotation.y = yaw.current

    if (movingRef.current !== moving) {
      movingRef.current = moving
      setWalking(moving)
    }

    // nearest usable thing within range drives the prompt
    let bestId: string | null = null
    let bestPrompt = ''
    let bestD = Infinity
    if (!frozen) {
      for (const id in w.interactables) {
        const it = w.interactables[id]!
        if (!isFreeForPlayer(it.id)) continue
        const d = Math.hypot(it.x - p.x, it.z - p.z)
        if (d < it.r && d < bestD) {
          bestD = d
          bestId = it.id
          bestPrompt = it.prompt
        }
      }
    }
    if (bestId && w.seat && bestId.startsWith('bench-')) {
      bestPrompt = 'stand up'
    }
    if (nearId.current !== bestId || nearPrompt.current !== bestPrompt) {
      nearId.current = bestId
      nearPrompt.current = bestPrompt
      w.setNearbyInteract(bestId ? { id: bestId, prompt: bestPrompt } : null)
    }

    const last = sent.current
    if (!last) {
      sent.current = { x: p.x, z: p.z }
      w.setPlayer(p.x, p.z)
    } else if (Math.abs(last.x - p.x) > 1e-3 || Math.abs(last.z - p.z) > 1e-3) {
      last.x = p.x
      last.z = p.z
      w.setPlayer(p.x, p.z)
    }
  })

  return (
    <group ref={group} position={[LAYOUT.playerSpawn.x, 0, LAYOUT.playerSpawn.z]} visible={!pov}>
      {/* warm glowing ring + soft shadow so the player is easy to spot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} visible={!seat}>
        <circleGeometry args={[0.46, 24]} />
        <meshBasicMaterial color={P.nightDeep} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} visible={!seat}>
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
        emote={emote}
      />
    </group>
  )
}
