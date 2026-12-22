import { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { CylinderGeometry, MeshBasicMaterial, PlaneGeometry, Quaternion, RingGeometry, SphereGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { insideFootprint, interiorAt } from '../core/interiors'
import { inRoom, rabbit, ROOM_EDGE } from '../core/rabbit'
import { inSection, showsIn } from '../core/sections'
import { useCollider } from '../core/useCollider'
import { CrateCart } from '../props/CrateCart'
import { rideSeatPose } from '../props/rideState'
import { moodOf, sim, type Agent } from '../sim/core'
import { cat } from '../sim/cat'
import { Dog } from './DogModel'
import { tickSim } from '../sim/director'
import type { Emote, Mood } from '../sim/types'
import { footbridgeY } from '../core/footbridge'
import { bubbleMaterial } from './Bubble'
import { CatModel, type CatPose } from './CatModel'
import { Character } from './Character'
import { HeldItemModel, type HeldKind } from './HeldItem'
import type { NpcDef } from './npcData'

/** Draws the people simulation (sim/): everyone's body, the cat, dropped things and snowballs. No behaviour lives here. */

/** Bubbles show only within this distance of the camera focus. */
const BARK_DIST = 22
/** A press that moved more than this (px) was a camera drag, not a click on a person. */
const CLICK_PX = 6

// shared by every NPC: an invisible pick capsule (clicks and hover hit this, not the whole character)
// and the gold ring shown under the person the camera follows (dimmer, under the one the mouse is over)
const HIT_GEO = new CylinderGeometry(0.42, 0.42, 1.8, 8)
const HIT_MAT = new MeshBasicMaterial({ visible: false })
const RING_GEO = new RingGeometry(0.42, 0.52, 32).rotateX(-Math.PI / 2)
const RING_MAT = glow(P.goldLight, 1.2)
const RING_HOVER_MAT = glow(P.goldLight, 0.6)
const BALL_GEO = new SphereGeometry(0.11, 8, 6)
const BUBBLE_GEO = new PlaneGeometry(0.4, 0.4)
const _billboardQ = new Quaternion()

/**
 * Everyone lives in the simulation, but a body (one mesh on about 20 moving joints, characters/mergeBody.ts) is mounted only near the active district or room:
 * built when its person comes within MOUNT_PAD metres of it, dropped again past UNMOUNT_PAD, looked at every MOUNT_SECS.
 * The gap between the two pads keeps someone strolling along the border from being rebuilt over and over.
 */
const MOUNT_PAD = 3
const UNMOUNT_PAD = 5
const MOUNT_SECS = 0.5

/** Is (x, z) in the layer on screen (grown by `pad` metres): the room you are in, or else the active district? Nobody shows on the hub. */
const inLayer = (x: number, z: number, pad = 0): boolean =>
  rabbit.id
    ? insideFootprint(rabbit.id, x, z, ROOM_EDGE + pad, true)
    : rabbit.section !== '' && showsIn(rabbit.section, x, z, pad)

/** Inside a room only its own people can be picked; inside a district only people in it (outside walled buildings). */
function pickable(id: string): boolean {
  const a = sim.agents.get(id)
  if (!a || a.gone) return false
  if (rabbit.id) return inRoom(a.x, a.z)
  if (!inLayer(a.x, a.z)) return false
  return interiorAt(a.x, a.z, 0.2, true) === null
}

/** Whose body turned the mouse cursor into a pointer. */
let cursorOwner = ''

function onPick(id: string) {
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      // touch taps are picked in screen space by CameraRig (fingers need a bigger target than the capsule)
      if ((e.nativeEvent as PointerEvent).pointerType === 'touch') return
      if (e.delta > CLICK_PX || !pickable(id)) return
      e.stopPropagation()
      useWorld.getState().setWatching(id)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      // no hover on touch screens: the name label would stick after the finger lifts
      if (e.nativeEvent.pointerType === 'touch' || !pickable(id)) return
      e.stopPropagation()
      useWorld.getState().setHovered(id)
      cursorOwner = id
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      const w = useWorld.getState()
      if (w.hovered === id) w.setHovered(null)
      cursorOwner = ''
      document.body.style.cursor = ''
    },
  }
}

function IdleCollider({ x, z, owner }: { x: number; z: number; owner?: string }) {
  useCollider(x, z, 0.4, owner)
  return null
}

/** Second half of a couple: stands facing the main NPC and talks with them. */
const Companion = memo(function Companion({ agent, x, z, faceX, faceZ, outfit }: { agent: Agent; x: number; z: number; faceX: number; faceZ: number; outfit: NpcDef['outfit'] }) {
  const root = useRef<Group>(null)
  const photoPaused = useWorld((s) => s.photoPaused)
  const [emote, setEmote] = useState(agent.companionEmote)
  const shown = useRef(emote)
  useFrame(() => {
    if (root.current) root.current.visible = inLayer(x, z)
    if (!photoPaused && shown.current !== agent.companionEmote) {
      shown.current = agent.companionEmote
      setEmote(shown.current)
    }
  })
  return (
    <group ref={root} position={[x, 0, z]} rotation={[0, Math.atan2(faceX - x, faceZ - z), 0]} visible={false}>
      <Character {...outfit} walking={false} emote={emote} paused={photoPaused} />
    </group>
  )
})

/** The parts of an agent the model needs through React; everything else is read per frame. */
type Look = { walking: boolean; emote: Emote | null; held: HeldKind | null; mood: Mood }

const Person = memo(function Person({ agent }: { agent: Agent }) {
  const { def } = agent
  const root = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const bark = useRef<Mesh>(null)
  const glyph = useRef('♪')
  const photoPaused = useWorld((s) => s.photoPaused)
  const [look, setLook] = useState<Look>({ walking: false, emote: null, held: agent.held, mood: 'calm' })
  const shown = useRef(look)
  const cart = useRef({ load: agent.cart?.load ?? 0, speed: 0 })
  const pick = useMemo(() => onPick(def.id), [def.id])
  // a body dropped from under the mouse gets no pointer-out event
  useEffect(
    () => () => {
      if (cursorOwner === def.id) pick.onPointerOut()
    },
    [def.id, pick],
  )

  useFrame(({ camera }) => {
    const w = useWorld.getState()
    const g = root.current
    // place and visibility also hold while photo mode is paused: you can still change districts then
    // Layer 2: only people inside the room; Layer 1: only people inside the active district; Layer 0: hidden
    const visibleInLayer = !agent.gone && inLayer(agent.x, agent.z)
    if (g) g.visible = visibleInLayer
    if (!visibleInLayer) {
      if (ring.current) ring.current.visible = false
      if (bark.current) bark.current.visible = false
      return
    }
    if (g) {
      if (agent.ride) {
        const pose = rideSeatPose(agent.ride.kind, agent.ride.slot)
        g.position.set(pose.x, pose.y, pose.z)
        g.rotation.y = pose.yaw
      } else {
        const rink = LAYOUT.iceRink
        const onIce = Math.abs(agent.x - rink.x) < rink.width / 2 && Math.abs(agent.z - rink.z) < rink.depth / 2
        g.position.set(agent.x, agent.y || (onIce ? 0.1 : footbridgeY(agent.x, agent.z)), agent.z)
        g.rotation.y = agent.yaw
      }
    }
    if (w.photoPaused) return
    if (agent.cart) {
      cart.current.load = agent.cart.load
      cart.current.speed = agent.cart.speed
    }
    const emote = agent.ride ? (agent.emote ?? 'sit') : (agent.flash?.emote ?? agent.emote)
    const mood = moodOf(agent)
    const s = shown.current
    if (s.walking !== agent.moving || s.emote !== emote || s.held !== agent.held || s.mood !== mood) {
      shown.current = { walking: agent.moving, emote, held: agent.held, mood }
      setLook(shown.current)
    }
    const watched = w.watching === def.id
    if (ring.current) {
      ring.current.visible = watched || (!w.photo && w.hovered === def.id)
      ring.current.material = watched ? RING_MAT : RING_HOVER_MAT
    }
    if (bark.current) {
      const near = (w.focus.x - agent.x) ** 2 + (w.focus.z - agent.z) ** 2 < BARK_DIST * BARK_DIST
      bark.current.visible = !watched && near && sim.t < agent.bark.until
      if (bark.current.visible) {
        if (g) {
          _billboardQ.copy(g.quaternion).invert().multiply(camera.quaternion)
          bark.current.quaternion.copy(_billboardQ)
        } else {
          bark.current.quaternion.copy(camera.quaternion)
        }
        if (glyph.current !== agent.bark.glyph) {
          glyph.current = agent.bark.glyph
          bark.current.material = bubbleMaterial(agent.bark.glyph)
        }
      }
    }
  })

  return (
    // hidden until the first frame has checked its layer
    <group ref={root} position={[agent.x, 0, agent.z]} visible={false}>
      <Character {...def.outfit} walking={look.walking} emote={look.emote} held={look.held} mood={look.mood} paused={photoPaused} lookRef={agent.look} />
      <mesh geometry={HIT_GEO} material={HIT_MAT} position={[0, 0.9, 0]} userData={{ pickNpc: true }} {...pick} />
      {/* follow / hover ring: above the walk-in floors (top 0.06) and >= 10 mm clear of ground decals (~0.03), so it never hides or flickers */}
      <mesh ref={ring} geometry={RING_GEO} material={RING_MAT} position={[0, 0.075, 0]} visible={false} />
      <mesh ref={bark} geometry={BUBBLE_GEO} material={bubbleMaterial('♪')} position={[0, 1.85, 0]} visible={false} userData={{ noNormalPass: true }} />
      {agent.cart && (
        <group name="animated" position={[0, 0, 0.9]}>
          <CrateCart anim={cart} />
        </group>
      )}
    </group>
  )
})

/**
 * Colliders of the people who never leave their spot, companions included: always mounted, because the simulation walks every district.
 * People who may leave (including vendors at closing time) have none: walkers steer round them, and the nav grid stays put.
 */
const StandingColliders = memo(function StandingColliders({ agents }: { agents: readonly Agent[] }) {
  return agents.map(({ id, def, person }) => {
    if (def.route.kind !== 'idle') return null
    const fixed = !def.schedule && !person.roams && !person.sells
    return (
      <Fragment key={id}>
        {fixed && <IdleCollider x={def.route.x} z={def.route.z} owner={id} />}
        {def.companion && <IdleCollider x={def.companion.x} z={def.companion.z} />}
      </Fragment>
    )
  })
})

/** The bodies of everyone in or near the active layer. */
function People() {
  const all = useMemo(() => [...sim.agents.values()], [])
  const mounted = useRef(new Set<string>())
  const [bodies, setBodies] = useState<ReadonlySet<string>>(() => new Set())
  const next = useRef({ at: 0, section: '', room: '' })

  useFrame(({ clock }) => {
    const set = mounted.current
    const moved = rabbit.section !== next.current.section || rabbit.id !== next.current.room
    if (useWorld.getState().photoPaused && !moved) return
    const due = moved || clock.elapsedTime >= next.current.at
    if (due) next.current = { at: clock.elapsedTime + MOUNT_SECS, section: rabbit.section, room: rabbit.id }
    let changed = moved // the companions below follow the layer too
    for (const a of all) {
      const has = set.has(a.id)
      // someone who turns up inside the layer between two looks (a visitor at a gate) is built at once
      const want = !a.gone && inLayer(a.x, a.z, has ? UNMOUNT_PAD : due ? MOUNT_PAD : 0)
      if (want === has || (has && !due)) continue
      if (want) set.add(a.id)
      else set.delete(a.id)
      changed = true
    }
    if (changed) setBodies(new Set(set))
  })

  return (
    <>
      <StandingColliders agents={all} />
      {all.map((a) => bodies.has(a.id) && <Person key={a.id} agent={a} />)}
      {all.map(({ id, def }, i) =>
        def.companion && def.route.kind === 'idle' && inLayer(def.companion.x, def.companion.z, MOUNT_PAD) ? (
          <Companion key={id} agent={all[i]!} x={def.companion.x} z={def.companion.z} faceX={def.route.x} faceZ={def.route.z} outfit={def.companion.outfit} />
        ) : null,
      )}
    </>
  )
}

function Cat() {
  const root = useRef<Group>(null)
  const anim = useRef<{ pose: CatPose; speed: number }>({ pose: 'sit', speed: 0 })
  useFrame(() => {
    if (useWorld.getState().photoPaused) return
    const g = root.current
    if (g) {
      g.visible = !rabbit.id && inLayer(cat.x, cat.z)
      g.position.set(cat.x, 0, cat.z)
      g.rotation.y = cat.yaw
    }
    anim.current.pose = cat.pose
    anim.current.speed = cat.moving ? cat.speed : 0
  })
  return (
    <group ref={root} name="animated">
      <CatModel anim={anim} />
    </group>
  )
}

/** Story objects lying on the ground. */
function Dropped() {
  const photoPaused = useWorld((s) => s.photoPaused)
  const [items, setItems] = useState<{ key: string; item: HeldKind; x: number; z: number }[]>([])
  const seen = useRef<{ key: string; item: HeldKind; x: number; z: number }[]>([])
  const refs = useRef<Record<string, Group | null>>({})
  useFrame(() => {
    // re-render when the set of dropped things changes: a key added or removed, or a key reused for another item / spot
    const prev = seen.current
    let same = sim.ground.size === prev.length
    if (same) {
      let idx = 0
      for (const [k, g] of sim.ground) {
        const p = prev[idx++]
        if (!p || p.key !== k || p.item !== g.item || p.x !== g.x || p.z !== g.z) {
          same = false
          break
        }
      }
    }
    if (!same) {
      const next = [...sim.ground].map(([key, g]) => ({ key, item: g.item, x: g.x, z: g.z }))
      seen.current = next
      setItems(next)
    }
    for (const [key, g] of sim.ground) {
      const grp = refs.current[key]
      if (grp) grp.visible = inLayer(g.x, g.z)
    }
  })
  return items.map((g) => (
    <group
      key={g.key}
      ref={(el) => {
        refs.current[g.key] = el
      }}
      name="animated"
      position={[g.x, 0.11, g.z]}
      rotation={[0, 0.6, 0]}
    >
      <HeldItemModel item={g.item} lying paused={photoPaused} />
    </group>
  ))
}

const BALLS = 6
function Snowballs() {
  const refs = useRef<(Mesh | null)[]>([])
  useFrame(() => {
    const show = !rabbit.id && rabbit.section !== ''
    for (let i = 0; i < BALLS; i++) {
      const m = refs.current[i]
      if (!m) continue
      const b = show ? sim.balls[i] : undefined
      const inActive = b !== undefined && inSection(rabbit.section, b.x0, b.z0)
      m.visible = inActive
      if (!b || !inActive) continue
      const k = Math.min(1, (sim.t - b.at) / b.secs)
      m.position.set(b.x0 + (b.x1 - b.x0) * k, 1.1 + Math.sin(Math.PI * k) * 0.9 - 0.1 * k, b.z0 + (b.z1 - b.z0) * k)
    }
  })
  return Array.from({ length: BALLS }, (_, i) => (
    <mesh
      key={i}
      ref={(m) => {
        refs.current[i] = m
      }}
      geometry={BALL_GEO}
      material={pencil(P.snow)}
      visible={false}
    />
  ))
}

/** Headless simulation ticker: always mounted in App so NPCs keep living across all districts even when unloaded. */
export function SimTicker() {
  useFrame(({ clock }, delta) => {
    if (!useWorld.getState().photoPaused) tickSim(delta, clock.elapsedTime)
  })
  return null
}

/** All market people. Click one to have the camera follow them (CameraRig) and overhear what they say (HUD). */
export function Npcs() {
  return (
    <>
      <People />
      <Cat />
      <Dog />
      <Dropped />
      <Snowballs />
    </>
  )
}
