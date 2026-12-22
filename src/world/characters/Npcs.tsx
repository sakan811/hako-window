import { useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { CylinderGeometry, MeshBasicMaterial, PlaneGeometry, Quaternion, RingGeometry, SphereGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { interiorAt } from '../core/interiors'
import { inRoom, rabbit } from '../core/rabbit'
import { inSection } from '../core/sections'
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

/** Inside a room only its own people can be picked; inside a district only people in it (outside walled buildings). */
function pickable(id: string): boolean {
  const a = sim.agents.get(id)
  if (!a || a.gone) return false
  if (rabbit.id) return inRoom(a.x, a.z)
  if (!rabbit.section || !inSection(rabbit.section, a.x, a.z)) return false
  return interiorAt(a.x, a.z, 0.2, true) === null
}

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
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      const w = useWorld.getState()
      if (w.hovered === id) w.setHovered(null)
      document.body.style.cursor = ''
    },
  }
}

function IdleCollider({ x, z }: { x: number; z: number }) {
  useCollider(x, z, 0.4)
  return null
}

/** Second half of a couple: stands facing the main NPC and talks with them. */
function Companion({ x, z, faceX, faceZ, outfit, emote }: { x: number; z: number; faceX: number; faceZ: number; outfit: NpcDef['outfit']; emote: Emote | null }) {
  useCollider(x, z, 0.4)
  const root = useRef<Group>(null)
  const photoPaused = useWorld((s) => s.photoPaused)
  useFrame(() => {
    const g = root.current
    if (!g) return
    g.visible = rabbit.id ? inRoom(x, z) : rabbit.section !== '' && inSection(rabbit.section, x, z)
  })
  return (
    <group ref={root} position={[x, 0, z]} rotation={[0, Math.atan2(faceX - x, faceZ - z), 0]}>
      <Character {...outfit} walking={false} emote={emote} paused={photoPaused} />
    </group>
  )
}

/** The parts of an agent the model needs through React; everything else is read per frame. */
type Look = { walking: boolean; emote: Emote | null; held: HeldKind | null; mood: Mood; companion: Emote | null }

function Person({ agent }: { agent: Agent }) {
  const { def } = agent
  const root = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const bark = useRef<Mesh>(null)
  const glyph = useRef('♪')
  const photoPaused = useWorld((s) => s.photoPaused)
  const [look, setLook] = useState<Look>({ walking: false, emote: null, held: agent.held, mood: 'calm', companion: null })
  const shown = useRef(look)
  const cart = useRef({ load: agent.cart?.load ?? 0, speed: 0 })
  const pick = useMemo(() => onPick(def.id), [def.id])

  useFrame(({ camera }) => {
    const w = useWorld.getState()
    if (w.photoPaused) return
    const g = root.current
    // Layer 2: only people inside the room; Layer 1: only people inside the active district; Layer 0: hidden
    const visibleInLayer =
      !agent.gone &&
      (rabbit.id ? inRoom(agent.x, agent.z) : rabbit.section !== '' && inSection(rabbit.section, agent.x, agent.z))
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
    if (agent.cart) {
      cart.current.load = agent.cart.load
      cart.current.speed = agent.cart.speed
    }
    const emote = agent.ride ? (agent.emote ?? 'sit') : (agent.flash?.emote ?? agent.emote)
    const mood = moodOf(agent)
    const s = shown.current
    if (s.walking !== agent.moving || s.emote !== emote || s.held !== agent.held || s.mood !== mood || s.companion !== agent.companionEmote) {
      shown.current = { walking: agent.moving, emote, held: agent.held, mood, companion: agent.companionEmote }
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

  // people who may leave their spot (including vendors at closing time) have no collider: walkers steer round them, and the nav grid stays put
  const fixed = def.route.kind === 'idle' && !def.schedule && !agent.person.roams && !agent.person.sells
  return (
    <>
      <group ref={root} position={[agent.x, 0, agent.z]}>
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
      {fixed && def.route.kind === 'idle' && <IdleCollider x={def.route.x} z={def.route.z} />}
      {def.companion && def.route.kind === 'idle' && (
        <Companion x={def.companion.x} z={def.companion.z} faceX={def.route.x} faceZ={def.route.z} outfit={def.companion.outfit} emote={look.companion} />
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
      g.visible = !rabbit.id && rabbit.section !== '' && inSection(rabbit.section, cat.x, cat.z)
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
      if (grp) grp.visible = rabbit.id ? inRoom(g.x, g.z) : rabbit.section !== '' && inSection(rabbit.section, g.x, g.z)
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
      {[...sim.agents.values()].map((a) => (
        <Person key={a.id} agent={a} />
      ))}
      <Cat />
      <Dog />
      <Dropped />
      <Snowballs />
    </>
  )
}
