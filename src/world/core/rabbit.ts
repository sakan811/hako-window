import { create } from 'zustand'
import type { Object3D, Scene } from 'three'
import { camInput } from './camInput'
import { doorFront, footprintOf, insideFootprint, interiorDef, nearestInterior, roomFocus } from './interiors'
import { easeTo } from './math'
import { motion } from './motion'
import { sim } from '../sim/core'
import { useWorld } from './store'

/**
 * Buildings are rabbit holes. Click a building (or press I near it) and a paper "loading" card covers the screen; behind it
 * the rest of the miniature is hidden and the camera drops into that one room. Nothing else is on screen, so a neighbour can
 * never block the view, and the room is free to be bigger than the building's outside. Esc / I / the HUD button climb back out.
 *
 * Nothing moves in the simulation: the room is the building's own floor in place, people keep walking and using it, and only
 * the drawing changes (the world is hidden, `Person` shows only those standing on this floor). Everything here is plain data
 * read per frame; the zustand store below is only for the HUD, which needs React updates.
 */

/** Zoom the camera drops into a room at. */
export const ROOM_ZOOM = 78
/** Inside, the camera cannot zoom out past this: the room is the whole picture. */
export const ROOM_MIN_ZOOM = 36
/** Zoom when you step back out, in front of the door. */
export const EXIT_ZOOM = 56
/** Inside, the camera focus stays within this many metres of the room's centre. */
export const ROOM_PAN = 9
/** Radius of the round table the room stands on while you are inside (a little past ROOM_PAN, so panning never shows the void). */
export const STAGE_RADIUS = ROOM_PAN + 3.5

/** Seconds: the veil closing, holding on the loading card, and opening again (halved when motion is calmed). */
const CLOSE_S = 0.5
const LOAD_S = 0.55
const OPEN_S = 0.5

type Phase = 'steady' | 'closing' | 'loading' | 'opening'

export const rabbit = {
  /** the building you are in ('' outside); set when the veil is fully closed, cleared the same way on the way out */
  id: '',
  phase: 'steady' as Phase,
  /** seconds into the current phase */
  t: 0,
  /** where the transition is heading ('' = back outside) */
  next: '',
  /** 0..1 smooth: how much "inside" there is (interior lights and room audio ramp with it) */
  amount: 0,
}

/** HUD state: what the loading card says, whether it covers the screen, and which building the pointer is over. */
export const useRabbit = create<{
  veil: boolean
  label: string
  /** id of the enterable building under the pointer, for the "click to go inside" hint */
  hover: string
  inside: string
}>(() => ({ veil: false, label: '', hover: '', inside: '' }))

export const setHoverInterior = (id: string) => {
  if (useRabbit.getState().hover !== id) useRabbit.setState({ hover: id })
}

const busy = () => rabbit.phase !== 'steady'

/** Go into an enterable building. Ignored while a transition runs, or when the building is not enterable. */
export function enterInterior(id: string): boolean {
  const def = interiorDef(id)
  if (!def?.enterable || busy() || rabbit.id === id) return false
  if (!footprintOf(id)) return false
  useWorld.getState().setWatching(null)
  begin(id, `Going inside ${def.name}`)
  return true
}

/** Climb back out to the front of the door. Ignored when outside or already moving. */
export function leaveInterior(): boolean {
  if (!rabbit.id || busy()) return false
  begin('', 'Stepping back outside')
  return true
}

/** I key and the HUD button: leave if inside, otherwise go into the building nearest the camera focus. */
export function toggleInterior(): boolean {
  if (rabbit.id) return leaveInterior()
  const f = useWorld.getState().focus
  const b = nearestInterior(f.x, f.z)
  return b ? enterInterior(b.id) : false
}

function begin(next: string, label: string) {
  rabbit.next = next
  rabbit.phase = 'closing'
  rabbit.t = 0
  useRabbit.setState({ veil: true, label, hover: '' })
}

const scale = () => (motion.reduced ? 0.5 : 1)

const hidden: Object3D[] = []

/**
 * Hides every part of the scene except the chain of groups leading down to building `id` (marked `userData.interiorId`),
 * lights and anything flagged `userData.keepInRoom`. Hidden roots are remembered and shown again by `restore`.
 */
function isolate(scene: Scene, id: string): boolean {
  const found: Object3D[] = []
  scene.traverse((o) => {
    if (found.length === 0 && o.userData.interiorId === id) found.push(o)
  })
  if (found.length === 0) return false
  const chain = new Set<Object3D>()
  for (let o: Object3D | null = found[0]!; o; o = o.parent) chain.add(o)
  for (const parent of chain) {
    // the building itself stays whole: only what surrounds it goes
    if (parent === found[0]) continue
    for (const child of parent.children) {
      if (chain.has(child) || !child.visible || child.userData.keepInRoom) continue
      if ((child as { isLight?: boolean }).isLight || (child as { isCamera?: boolean }).isCamera) continue
      child.visible = false
      hidden.push(child)
    }
  }
  return true
}

function restore() {
  for (const o of hidden) o.visible = true
  hidden.length = 0
}

function swap(scene: Scene) {
  const w = useWorld.getState()
  const next = rabbit.next
  if (next) {
    const def = interiorDef(next)
    if (!def || !isolate(scene, next)) return
    rabbit.id = next
    useRabbit.setState({ inside: next })
    const at = roomFocus(next) ?? def
    camInput.jump = { x: at.x, z: at.z, zoom: def.roomZoom ?? ROOM_ZOOM, yaw: 0 }
  } else {
    const from = rabbit.id
    restore()
    rabbit.id = ''
    useRabbit.setState({ inside: '' })
    const door = doorFront(from)
    const def = interiorDef(from)
    const at = door ?? (def ? { x: def.x, z: def.z } : w.focus)
    camInput.jump = { x: at.x, z: at.z, zoom: EXIT_ZOOM, yaw: 0 }
  }
  w.setWatching(null)
  if (w.glideTarget) w.clearGlide()
}

/** Per frame (CameraRig): runs the veil timeline and swaps the world at the moment the card covers everything. */
export function tickRabbit(dt: number, scene: Scene) {
  const k = scale()
  if (rabbit.phase === 'closing') {
    rabbit.t += dt
    if (rabbit.t >= CLOSE_S * k) {
      swap(scene)
      rabbit.phase = 'loading'
      rabbit.t = 0
    }
  } else if (rabbit.phase === 'loading') {
    rabbit.t += dt
    if (rabbit.t >= LOAD_S * k) {
      useRabbit.setState({ veil: false })
      rabbit.phase = 'opening'
      rabbit.t = 0
    }
  } else if (rabbit.phase === 'opening') {
    rabbit.t += dt
    if (rabbit.t >= OPEN_S * k) rabbit.phase = 'steady'
  }
  rabbit.amount = easeTo(rabbit.amount, rabbit.id && rabbit.next !== '' ? 1 : 0, Math.min(1, dt * 4))
  if (rabbit.amount < 0.002) rabbit.amount = 0

  // the person you follow walked out of the room: let go (the rest of the world is hidden)
  if (rabbit.id) {
    const w = useWorld.getState()
    const a = w.watching ? sim.agents.get(w.watching) : undefined
    if (a && !insideFootprint(rabbit.id, a.x, a.z, 0.3)) w.setWatching(null)
  }
}

/** Dev / test hook: is this world point on the floor of the room you are in? */
export const inRoom = (x: number, z: number) => rabbit.id !== '' && insideFootprint(rabbit.id, x, z, 0.3)
