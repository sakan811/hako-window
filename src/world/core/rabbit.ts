import { create } from 'zustand'
import type { Object3D, Scene } from 'three'
import { camInput } from './camInput'
import { doorFront, footprintOf, insideFootprint, interiorDef, nearestInterior, roomFocus, type InteriorDef } from './interiors'
import { LAYOUT } from './layout'
import { easeTo } from './math'
import { motion } from './motion'
import { SECTIONS, sectionAt, sectionDef, sectionForInterior, showsIn, type SectionId } from './sections'
import { sim, type Agent } from '../sim/core'
import { useWorld } from './store'

/**
 * Multi-layer rabbit holes:
 * - Layer 0 (Overview Hub): `section === ''` and `id === ''`. Only the lightweight overview plinth is loaded.
 * - Layer 1 (District):     `section !== ''` and `id === ''`. Only that district's lazy-loaded bundle and NPCs mount.
 * - Layer 2 (Building):     `section !== ''` and `id !== ''`. Everything else in the district hides and the camera drops
 *                           into the building's room on its round wooden table (`RoomStage`).
 *
 * Stepping out pops one layer at a time: Building -> District -> Overview Hub.
 * Nothing moves in the simulation: the headless sim keeps ticking globally while only the active layer draws.
 */

/** Zoom the camera drops into a room at. */
export const ROOM_ZOOM = 78
/** Inside, the camera cannot zoom out past this: the room is the whole picture. */
export const ROOM_MIN_ZOOM = 36
/** Zoom when you step back out, in front of the door. */
export const EXIT_ZOOM = 56
/** Inside, the camera focus stays within this many metres of the room's centre. */
export const ROOM_PAN = 9
/** People this far (m) outside a room's floor plan still count as in it. */
export const ROOM_EDGE = 0.3
/** Radius of the round table the room stands on while you are inside (a little past ROOM_PAN, so panning never shows the void). */
export const STAGE_RADIUS = ROOM_PAN + 3.5

/** Layer 0 overview hub framing (fits the full 112 x 189 case on a 720p viewport). */
export const OVERVIEW_CENTER_X = (LAYOUT.diorama.minX + LAYOUT.diorama.maxX) / 2
export const OVERVIEW_CENTER_Z = (LAYOUT.diorama.minZ + LAYOUT.diorama.maxZ) / 2
export const OVERVIEW_ZOOM = 5.0
/** Zoom the hub opens at on this screen: OVERVIEW_ZOOM, or less where the whole case would not fit (CameraRig keeps it current). */
export const overviewFit = { zoom: OVERVIEW_ZOOM }

/** Zoom a district opens at when it opens to follow someone: close enough to see who is saying what. */
export const FOLLOW_ZOOM = 48

/** Seconds: the veil closing, holding on the loading card, and opening again (halved when motion is calmed). */
const CLOSE_S = 0.5
const LOAD_S = 0.55
const OPEN_S = 0.5

type Phase = 'steady' | 'closing' | 'loading' | 'opening'
/** `follow`: the person to follow on arrival, at `zoom` (0: you go along with them and keep yours). */
type TargetLayer = { section: SectionId | ''; id: string; follow?: string; zoom?: number }

export const rabbit = {
  /** Layer 1: active district id ('' = Layer 0 Overview Hub). */
  section: '' as SectionId | '',
  /** Layer 2: building you are inside ('' = outside in the district or overview). */
  id: '',
  phase: 'steady' as Phase,
  /** seconds into the current phase */
  t: 0,
  /** where the transition is heading */
  next: { section: '', id: '' } as TargetLayer,
  /** 0..1 smooth: how much "inside a room" there is (interior lights and room audio ramp with it) */
  amount: 0,
}

/** HUD state: what the loading card says, whether it covers the screen, which target is hovered, and current layer. */
export const useRabbit = create<{
  veil: boolean
  label: string
  sub: string
  hover: string
  hoverKind: 'section' | 'building' | ''
  section: SectionId | ''
  inside: string
}>(() => ({
  veil: false,
  label: '',
  sub: '',
  hover: '',
  hoverKind: '',
  section: '',
  inside: '',
}))

export const setHoverInterior = (id: string) => {
  const s = useRabbit.getState()
  if (!id) {
    if (s.hoverKind === 'building') useRabbit.setState({ hover: '', hoverKind: '' })
    return
  }
  if (s.hover !== id || s.hoverKind !== 'building') useRabbit.setState({ hover: id, hoverKind: 'building' })
}

export const setHoverSection = (id: SectionId | '') => {
  const s = useRabbit.getState()
  if (!id) {
    if (s.hoverKind === 'section') useRabbit.setState({ hover: '', hoverKind: '' })
    return
  }
  if (s.hover !== id || s.hoverKind !== 'section') useRabbit.setState({ hover: id, hoverKind: 'section' })
}

const busy = () => rabbit.phase !== 'steady'

/** Enter a district rabbit hole (Layer 0 -> Layer 1, or switch districts). */
export function enterSection(sectionId: SectionId): boolean {
  const def = sectionDef(sectionId)
  if (!def || busy()) return false
  if (rabbit.section === sectionId && !rabbit.id) return false
  useWorld.getState().setWatching(null)
  begin({ section: sectionId, id: '' }, `Entering ${def.name}`, 'loading the district…')
  return true
}

/** Step back out from a district to the Layer 0 Overview Hub. */
export function leaveSection(): boolean {
  if (!rabbit.section || busy()) return false
  useWorld.getState().setWatching(null)
  begin({ section: '', id: '' }, 'Returning to the map', 'stepping back out…')
  return true
}

/** Go into an enterable building (Layer 1 -> Layer 2). If called from Layer 0 or another district, opens its parent district too. */
export function enterInterior(id: string): boolean {
  const def = interiorDef(id)
  if (!def?.enterable || busy() || rabbit.id === id) return false
  const ownerSection = sectionForInterior(id)
  // If we are already inside the building's district, require its mounted footprint; otherwise switch section first.
  if (rabbit.section === ownerSection && !footprintOf(id)) return false
  // Entering from inside another building is fine: swap() restores everything the old room hid before isolating the new one.
  useWorld.getState().setWatching(null)
  begin({ section: ownerSection, id }, `Going inside ${def.name}`, 'loading the room…')
  return true
}

/** Climb back out of a building to the front of its door (Layer 2 -> Layer 1). */
export function leaveInterior(): boolean {
  if (!rabbit.id || busy()) return false
  begin({ section: rabbit.section, id: '' }, 'Stepping back outside', 'loading the street…')
  return true
}

/** Is this person on the layer on screen? */
const onLayer = (a: Agent) => (rabbit.id ? inRoom(a.x, a.z) : rabbit.section !== '' && showsIn(rabbit.section, a.x, a.z))

/** The district to open to see this person: the one that owns the ground, else (at the south boulevard) one that draws it. */
function districtOf(a: Agent): SectionId | undefined {
  const owner = sectionAt(a.x, a.z)
  return showsIn(owner, a.x, a.z) ? owner : SECTIONS.find((d) => showsIn(d.id, a.x, a.z))?.id
}

function beginFollow(section: SectionId, a: Agent, zoom: number) {
  begin({ section, id: '', follow: a.id, zoom }, `Finding ${a.def.name}`, 'loading the district…')
}

/**
 * Follow someone picked by name (the Places guide, the idle tour), wherever they are: opens their district first when it is
 * not the layer on screen. `zoom` 0 keeps the current zoom where no district has to open. False when they cannot be shown.
 */
export function followPerson(id: string, zoom = 0): boolean {
  const a = sim.agents.get(id)
  if (busy() || !a || a.gone) return false
  if (!onLayer(a)) {
    const to = districtOf(a)
    if (!to) return false
    beginFollow(to, a, zoom || FOLLOW_ZOOM)
    return true
  }
  useWorld.getState().setWatching(id)
  if (zoom) camInput.zoomTo = zoom
  return true
}

/** Pop one rabbit-hole layer: Building -> District -> Overview Hub. */
export function stepOut(): boolean {
  if (rabbit.id) return leaveInterior()
  if (rabbit.section) return leaveSection()
  return false
}

/** The building `I` and the HUD button go into: the nearest one of the district on screen (a neighbour's are not drawn). */
export function nearestHere(): InteriorDef | null {
  const f = useWorld.getState().focus
  return nearestInterior(f.x, f.z, (id) => sectionForInterior(id) === rabbit.section)
}

/** I key and the HUD button: leave if inside a room, otherwise enter the building nearest the camera focus (in Layer 1). */
export function toggleInterior(): boolean {
  if (rabbit.id) return leaveInterior()
  if (!rabbit.section) return false
  const b = nearestHere()
  return b ? enterInterior(b.id) : false
}

function begin(next: TargetLayer, label: string, sub: string) {
  rabbit.next = next
  rabbit.phase = 'closing'
  rabbit.t = 0
  useRabbit.setState({ veil: true, label, sub, hover: '', hoverKind: '' })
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

function swap(scene: Scene): boolean {
  const w = useWorld.getState()
  const { section: nextSection, id: nextId } = rabbit.next
  const prevSection = rabbit.section
  const prevId = rabbit.id

  // Always restore any previously hidden building siblings before changing layers.
  if (prevId) restore()

  if (nextId) {
    // If switching sections as part of entering a building, mount the section first and let loading wait for its interior group.
    if (nextSection !== prevSection) {
      rabbit.section = nextSection
      rabbit.id = ''
      useRabbit.setState({ section: nextSection, inside: '' })
      return false
    }
    const def = interiorDef(nextId)
    if (!def || !isolate(scene, nextId)) return false
    rabbit.id = nextId
    useRabbit.setState({ section: nextSection, inside: nextId })
    const at = roomFocus(nextId) ?? def
    camInput.jump = { x: at.x, z: at.z, zoom: def.roomZoom ?? ROOM_ZOOM, yaw: 0 }
  } else if (nextSection) {
    rabbit.section = nextSection
    rabbit.id = ''
    useRabbit.setState({ section: nextSection, inside: '' })
    if (prevId && prevSection === nextSection) {
      const door = doorFront(prevId)
      const def = interiorDef(prevId)
      const at = door ?? (def ? { x: def.x, z: def.z } : w.focus)
      camInput.jump = { x: at.x, z: at.z, zoom: EXIT_ZOOM, yaw: 0 }
    } else {
      const sdef = sectionDef(nextSection)
      if (sdef) {
        camInput.jump = { x: sdef.cx, z: sdef.cz, zoom: sdef.defaultZoom, yaw: 0 }
      }
    }
  } else {
    // Returning to Layer 0 Overview Hub.
    rabbit.section = ''
    rabbit.id = ''
    useRabbit.setState({ section: '', inside: '' })
    camInput.jump = { x: OVERVIEW_CENTER_X, z: OVERVIEW_CENTER_Z, zoom: overviewFit.zoom, yaw: 0 }
  }

  const { follow, zoom } = rabbit.next
  const at = follow ? sim.agents.get(follow) : undefined
  // not if they went home meanwhile, or (going along, zoom 0) if the visitor let go of them while the veil closed
  if (at && !at.gone && (zoom || w.watching === at.id)) {
    camInput.jump = { x: at.x, z: at.z }
    if (zoom) camInput.zoomTo = zoom
    w.setWatching(at.id)
  } else w.setWatching(null)
  if (w.glideTarget) w.clearGlide()
  return true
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
    // When jumping directly into a building whose section chunk is still lazy-loading, retry isolate() until mounted (capped at 4 s).
    const needIsolate = rabbit.next.id !== '' && rabbit.id !== rabbit.next.id
    if (needIsolate) {
      const ok = swap(scene)
      if (!ok && rabbit.t < 4.0) return
      if (!ok) {
        // Fallback: stay cleanly at the district level and run swap() so the camera lands on the district framing.
        rabbit.next = { section: rabbit.section, id: '' }
        swap(scene)
      }
    }
    if (rabbit.t >= LOAD_S * k) {
      useRabbit.setState({ veil: false })
      rabbit.phase = 'opening'
      rabbit.t = 0
    }
  } else if (rabbit.phase === 'opening') {
    rabbit.t += dt
    if (rabbit.t >= OPEN_S * k) rabbit.phase = 'steady'
  }
  rabbit.amount = easeTo(rabbit.amount, rabbit.id && rabbit.next.id !== '' ? 1 : 0, Math.min(1, dt * 4))
  if (rabbit.amount < 0.002) rabbit.amount = 0

  // the person you follow walked out of the room: let go (the rest of the world is hidden)
  if (rabbit.id) {
    const w = useWorld.getState()
    const a = w.watching ? sim.agents.get(w.watching) : undefined
    if (a && !inRoom(a.x, a.z)) w.setWatching(null)
  } else if (rabbit.section && rabbit.phase === 'steady') {
    // the person you follow walked into the next district: go with them (not with someone on their way out of the gates)
    const { watching } = useWorld.getState()
    const a = watching ? sim.agents.get(watching) : undefined
    if (a && !a.gone && a.script?.name !== 'leave' && !onLayer(a)) {
      const to = districtOf(a)
      if (to) beginFollow(to, a, 0)
    }
  }
}

/** Is this world point on the floor of the room you are in? */
export const inRoom = (x: number, z: number) => rabbit.id !== '' && insideFootprint(rabbit.id, x, z, ROOM_EDGE, true)
