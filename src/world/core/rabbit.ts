import { create } from 'zustand'
import type { Object3D, Scene } from 'three'
import { camInput } from './camInput'
import { doorFront, footprintOf, insideFootprint, interiorAt, interiorDef, nearestInterior, roomFocus, type InteriorDef } from './interiors'
import { LAYOUT } from './layout'
import { easeTo } from './math'
import { motion } from './motion'
import { SECTIONS, sectionAt, sectionDef, sectionForInterior, showsIn, type SectionId } from './sections'
import { freeStranded, sim, type Agent } from '../sim/core'
import { cat } from '../sim/cat'
import { dog } from '../sim/dog'
import { useWorld, type GlideTarget, type ViewSpot } from './store'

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
export const overviewFit = { zoom: OVERVIEW_ZOOM, /** Turned on tall screens, so that the long case stands upright in them. */ yaw: 0 }
/** Size of the canvas in CSS px (CameraRig keeps it current). */
export const viewSize = { w: 1280, h: 800 }
/** Metres of a room that should fit across and up the screen: small screens step back from its own zoom until they do. */
const ROOM_FIT_W = 13
/** On a phone held upright the height is free anyway: step back until the annex fits as well. */
const ROOM_FIT_W_PHONE = 15.5
const roomAcross = (): number => viewSize.w / (viewSize.w < 600 && viewSize.h > viewSize.w ? ROOM_FIT_W_PHONE : ROOM_FIT_W)
const ROOM_FIT_H = 8.5

/** Inside, the camera cannot zoom out past this: the room is the whole picture. Lower on a phone, where it would not fit across otherwise. */
export const roomMinZoom = (): number => Math.min(36, Math.max(20, roomAcross()))

/** The zoom a room opens at on this screen. */
export const roomZoom = (id: string): number =>
  Math.max(roomMinZoom(), Math.min(interiorDef(id)?.roomZoom ?? ROOM_ZOOM, roomAcross(), viewSize.h / ROOM_FIT_H))

/** Zoom a district opens at when it opens to follow someone: close enough to see who is saying what. */
export const FOLLOW_ZOOM = 48

/** Seconds: the veil closing, holding on the loading card, and opening again (halved when motion is calmed). */
const CLOSE_S = 0.5
const LOAD_S = 0.55
const OPEN_S = 0.5
/** The card waits this long at most for a district or room that is still loading. */
const LOAD_MAX_S = 15
/** Someone you follow has to be through a door or over a border this long before the camera goes along. */
const GO_ALONG_S = 0.6
/** Frames between a district mounting and its buildings having registered (their effects run after the commit). */
const SETTLE_FRAMES = 8

type Phase = 'steady' | 'closing' | 'loading' | 'opening'
/** `follow`: the person to follow on arrival, at `zoom` (0: you go along with them and keep yours). `view`: what the camera looks at on arrival; `pitch`: only its tilt. */
type TargetLayer = { section: SectionId | ''; id: string; follow?: string; zoom?: number; view?: GlideTarget; pitch?: number }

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
  /** seconds the followed person has been off the layer on screen */
  away: 0,
  /** frames the district has been mounted since it was opened */
  mounted: 0,
  /** its walls have only just gone up: whoever they caught has yet to be put outside */
  unsettled: false,
  /** go back outside as soon as the layer now opening is there (goOutside) */
  leaving: false,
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

/** Out of the building you are in, or are just going into: that one opens first, then you step out. */
export function goOutside(): void {
  if (!leaveInterior() && busy()) rabbit.leaving = true
}

/** The district to open to see this person: the one that owns the ground, else (at the south boulevard) one that draws it. */
function districtOf(a: Agent): SectionId | undefined {
  const owner = sectionAt(a.x, a.z)
  return showsIn(owner, a.x, a.z) ? owner : SECTIONS.find((d) => showsIn(d.id, a.x, a.z))?.id
}

/** The closed building this person is in, or ''. Known only in the open district: buildings register their floor on mounting. */
function roomOf(a: Agent): string {
  const id = interiorAt(a.x, a.z, 0, true)
  return id && interiorDef(id)?.enterable ? id : ''
}

/** Where to look to see this person; undefined when nowhere draws them. The room in another district is found on arrival. */
function layerOf(a: Agent): TargetLayer | undefined {
  if (rabbit.id && inRoom(a.x, a.z)) return { section: rabbit.section, id: rabbit.id }
  if (rabbit.section && showsIn(rabbit.section, a.x, a.z)) return { section: rabbit.section, id: roomOf(a) }
  const section = districtOf(a)
  return section && { section, id: '' }
}

const onScreen = (l: TargetLayer) => l.section === rabbit.section && l.id === rabbit.id

function beginFollow(to: TargetLayer, a: Agent, zoom: number) {
  begin({ ...to, follow: a.id, zoom }, `Finding ${a.def.name}`, to.id ? 'loading the room…' : 'loading the district…')
}

/** The camera turn that looks straight at the counter of someone who sells: from any other side a wall of the stall is in the way. */
function frontYaw(a: Agent): number | undefined {
  const { route } = a.def
  if (!a.person.sells || route.kind !== 'idle') return undefined
  // how far they are turned from the usual view, which looks on from the south-east
  const from = (route.rotY ?? 0) - Math.PI / 4
  return Math.atan2(Math.sin(from), Math.cos(from))
}

/**
 * Follow someone picked by name (the Places guide, the idle tour), wherever they are: opens their district and goes into
 * their room first when that is not the layer on screen. `zoom` 0 keeps the current zoom where no district has to open, `inOnly` never zooms out for it. False when they cannot be shown.
 */
export function followPerson(id: string, zoom = 0, inOnly = false): boolean {
  const a = sim.agents.get(id)
  if (busy() || !a || a.gone) return false
  const to = layerOf(a)
  if (!to) return false
  if (!onScreen(to)) {
    beginFollow(to, a, zoom || FOLLOW_ZOOM)
    return true
  }
  useWorld.getState().setWatching(id)
  if (zoom) {
    camInput.zoomTo = zoom
    camInput.zoomInOnly = inOnly
  }
  if (!rabbit.id) camInput.yawTo = frontYaw(a) ?? null
  return true
}

/**
 * Look at a saved view or a whisper's spot, wherever it is: glides there when it is on the layer on screen, else opens the
 * overview, district or room that shows it. False while another layer is still opening.
 */
export function showSpot(spot: ViewSpot): boolean {
  if (busy()) return false
  const w = useWorld.getState()
  const view: GlideTarget = { x: spot.x, z: spot.z, zoom: spot.zoom, yaw: spot.yaw, pitch: spot.pitch, slow: spot.slow }
  if (spot.overview) {
    if (leaveSection()) {
      rabbit.next.pitch = spot.pitch
      return true
    }
    w.glideTo({ ...view, zoom: overviewFit.zoom, yaw: spot.yaw || overviewFit.yaw })
    return true
  }
  if (spot.room) {
    if (rabbit.id !== spot.room) {
      const ok = enterInterior(spot.room)
      if (ok) rabbit.next.pitch = spot.pitch
      return ok
    }
    w.glideTo({ ...view, ...roomFocus(spot.room), zoom: roomZoom(spot.room) })
    return true
  }
  const section = spot.section ?? (rabbit.section && showsIn(rabbit.section, spot.x, spot.z) ? rabbit.section : sectionAt(spot.x, spot.z))
  if (section === rabbit.section && !rabbit.id) {
    w.glideTo(view)
    return true
  }
  w.setWatching(null)
  begin({ section, id: '', view }, `Entering ${sectionDef(section)?.name}`, 'loading the district…')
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
    camInput.jump = { x: at.x, z: at.z, zoom: roomZoom(nextId), yaw: 0 }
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
    camInput.jump = { x: OVERVIEW_CENTER_X, z: OVERVIEW_CENTER_Z, zoom: overviewFit.zoom, yaw: overviewFit.yaw }
  }

  const { follow, zoom, view, pitch } = rabbit.next
  // another district opens from the usual side, whichever way the last view was turned
  const homeYaw = nextSection !== prevSection ? 0 : undefined
  if (view) camInput.jump = { ...view, yaw: view.yaw ?? homeYaw }
  if (pitch !== undefined && camInput.jump) camInput.jump.pitch = pitch
  const at = follow ? sim.agents.get(follow) : undefined
  // not if they went home meanwhile
  if (at && !at.gone) {
    // a room keeps its own framing, and the street outside opens at the usual zoom
    if (!nextId) {
      camInput.jump = { x: at.x, z: at.z, zoom: prevId ? EXIT_ZOOM : undefined, yaw: frontYaw(at) ?? homeYaw }
      if (zoom) camInput.zoomTo = zoom
    }
    w.setWatching(at.id)
  } else w.setWatching(null)
  if (w.glideTarget) w.clearGlide()
  return true
}

/**
 * Is there still somewhere to go once the veil has closed? Going along with someone (zoom 0), the visitor may have let go of
 * them meanwhile, or turned to someone else: then the card opens again on the same place, or goes to the new person.
 */
function stillGoing(): boolean {
  const { follow, zoom } = rabbit.next
  const { watching } = useWorld.getState()
  if (!follow || zoom || watching === follow) return true
  const a = watching ? sim.agents.get(watching) : undefined
  const to = a && !a.gone ? layerOf(a) : undefined
  if (!a || !to || onScreen(to)) return false
  rabbit.next = { ...to, follow: a.id, zoom: 0 }
  return true
}

/** Per frame (CameraRig): runs the veil timeline and swaps the world at the moment the card covers everything. */
export function tickRabbit(dt: number, scene: Scene) {
  const k = scale()
  // normally behind the loading card; after it when the district took longer than the card waits
  if (rabbit.unsettled && rabbit.phase !== 'closing') {
    const there = !rabbit.section || scene.getObjectByName(`section-${rabbit.section}`)?.visible === true
    rabbit.mounted = there ? rabbit.mounted + 1 : 0
    if (rabbit.mounted > SETTLE_FRAMES) {
      rabbit.unsettled = false
      freeStranded(cat, dog)
    }
  }
  if (rabbit.phase === 'closing') {
    rabbit.t += dt
    if (rabbit.t >= CLOSE_S * k && !stillGoing()) {
      // staying after all: `next` must say so, or the room's light and sound fade out (rabbit.amount)
      rabbit.next = { section: rabbit.section, id: rabbit.id }
      useRabbit.setState({ veil: false })
      rabbit.phase = 'opening'
      rabbit.t = 0
    } else if (rabbit.t >= CLOSE_S * k) {
      swap(scene)
      rabbit.phase = 'loading'
      rabbit.t = 0
      rabbit.mounted = 0
      rabbit.unsettled = true
    }
  } else if (rabbit.phase === 'loading') {
    rabbit.t += dt
    // When jumping directly into a building whose section chunk is still lazy-loading, retry isolate() until mounted (capped).
    const needIsolate = rabbit.next.id !== '' && rabbit.id !== rabbit.next.id
    if (needIsolate) {
      const ok = swap(scene)
      if (!ok && rabbit.t < LOAD_MAX_S) return
      if (!ok) {
        // Fallback: stay cleanly at the district level and run swap() so the camera lands on the district framing.
        rabbit.next = { section: rabbit.section, id: '' }
        swap(scene)
      }
    }
    // the card stays up until the district is there (Suspense keeps a half-loaded one invisible)
    if (rabbit.t >= LOAD_S * k && (rabbit.mounted > SETTLE_FRAMES || rabbit.t >= LOAD_MAX_S)) {
      const { follow } = rabbit.next
      const a = follow && !rabbit.next.id && useWorld.getState().watching === follow ? sim.agents.get(follow) : undefined
      // someone walking may only be cutting through (a district that is not open has no walls to stop them): goAlong decides
      const room = a && !a.moving ? roomOf(a) : ''
      if (room) {
        // the person you came for is indoors: go straight on into their room
        rabbit.next = { ...rabbit.next, id: room }
        rabbit.t = 0
      } else {
        useRabbit.setState({ veil: false })
        rabbit.phase = 'opening'
        rabbit.t = 0
      }
    }
  } else if (rabbit.phase === 'opening') {
    rabbit.t += dt
    if (rabbit.t >= OPEN_S * k) rabbit.phase = 'steady'
  }
  rabbit.amount = easeTo(rabbit.amount, rabbit.id && rabbit.next.id !== '' ? 1 : 0, Math.min(1, dt * 4))
  if (rabbit.amount < 0.002) rabbit.amount = 0

  if (rabbit.phase === 'steady' && rabbit.leaving) {
    rabbit.leaving = false
    leaveInterior()
  }
  if (rabbit.phase === 'steady') goAlong(dt)
}

/** The person you follow went through a door or over a border: go with them (not with someone on their way out of the gates). */
function goAlong(dt: number) {
  const { watching } = useWorld.getState()
  const a = watching && rabbit.section ? sim.agents.get(watching) : undefined
  const to = a && !a.gone ? layerOf(a) : undefined
  if (!a || !to || onScreen(to) || (to.section !== rabbit.section && a.script?.name === 'leave')) {
    rabbit.away = 0
    return
  }
  rabbit.away += dt
  if (rabbit.away < GO_ALONG_S) return
  rabbit.away = 0
  beginFollow(to, a, 0)
}

/** Is this world point on the floor of the room you are in? */
export const inRoom = (x: number, z: number) => rabbit.id !== '' && insideFootprint(rabbit.id, x, z, ROOM_EDGE, true)

/** Is (x, z) in the layer on screen (grown by `pad` metres): the room you are in, or else the active district? Nobody shows on the hub. */
export const inLayer = (x: number, z: number, pad = 0): boolean =>
  rabbit.id ? insideFootprint(rabbit.id, x, z, ROOM_EDGE + pad, true) : rabbit.section !== '' && showsIn(rabbit.section, x, z, pad)
