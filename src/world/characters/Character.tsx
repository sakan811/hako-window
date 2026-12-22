import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, CircleGeometry, MeshBasicMaterial } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { gust } from '../core/wind'
import { motion } from '../core/motion'
import type { Build, Emote, Mood, Wear } from '../sim/types'
import { Cane, Face, GEO, HeadWear, UpperWear } from './CharacterParts'
import type { HatStyle } from './CharacterParts'
import { GRIP, HeldItemModel, TWO_HANDED, type HeldKind } from './HeldItem'
import { BATCH_OFF } from '../core/batches'
import { lerp } from '../core/math'
import { LOOSE, mergeBody, MOVES } from './mergeBody'

export type { HatStyle } from './CharacterParts'

// Soft contact shadow under every figure: one flat disc geometry + one material shared by all characters.
// y 0.105 clears every ground decal it can sit on (light pools 0.09, plaza stones 0.08, interior floors 0.06) by >= 10 mm.
const BLOB_Y = 0.105
let _blob: { geo: CircleGeometry; mat: MeshBasicMaterial } | null = null
function contactBlob() {
  if (_blob) return _blob
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.75)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  const geo = new CircleGeometry(0.46, 20)
  geo.rotateX(-Math.PI / 2)
  const mat = new MeshBasicMaterial({ color: P.nightDeep, map: new CanvasTexture(canvas), transparent: true, opacity: 0.5, depthWrite: false })
  _blob = { geo, mat }
  return _blob
}
const noRaycast = () => {}

export type Outfit = {
  coat: string
  hat: string
  scarf: string
  skin: string
  hair: string
  hatStyle: HatStyle
  /** Silhouette (default adult). */
  build?: Build
  /** Extra modelled pieces (apron, glasses, cane...). */
  wear?: readonly Wear[]
}

export type CharacterEmote = Emote

export type CharacterProps = Outfit & {
  walking: boolean
  scale?: number
  emote?: CharacterEmote | null
  /** Freeze all animation (photo mode). */
  paused?: boolean
  /** Head turn relative to the body, radians; written by the parent each frame (read in useFrame, no re-render). */
  lookRef?: { current: number }
  /** What the right hand (or both, for the crate and guitar) carries. */
  held?: HeldKind | null
  /** Facial expression. */
  mood?: Mood
}

// ---------------------------------------------------------------------------------------------------------------------
// Rig. Units are model units at build scale 1. The body pivots at the hips (y 0.4): `upper` holds torso, head and arms.
// Angles: rotation.x of a hanging limb is NEGATIVE swinging forward, POSITIVE back. Arms use order YXZ: roll out (z),
// then pitch (x), then yaw (y, brings a forward-pointing arm in across the chest). Knees bend with POSITIVE x.
// ---------------------------------------------------------------------------------------------------------------------
const HIP_Y = 0.33
const THIGH = 0.13
const SHIN = 0.128
const FOOT = 0.072 // boot half height below the shin end

type BuildSpec = { sx: number; sy: number; sz: number; head: number; stoop: number; stride: number; freq: number; bounce: number; arm: number }
const BUILD: Record<Build, BuildSpec> = {
  adult: { sx: 1, sy: 1, sz: 1, head: 1, stoop: 0, stride: 1, freq: 1, bounce: 0, arm: 1 },
  kid: { sx: 0.52, sy: 0.52, sz: 0.52, head: 1.38, stoop: 0, stride: 1.15, freq: 1.4, bounce: 1, arm: 1.3 },
  elder: { sx: 0.94, sy: 0.92, sz: 0.94, head: 1, stoop: 0.3, stride: 0.7, freq: 0.72, bounce: 0, arm: 0.55 },
  stout: { sx: 1.26, sy: 0.95, sz: 1.2, head: 1.14, stoop: 0, stride: 0.82, freq: 0.9, bounce: 0.2, arm: 0.8 },
  tall: { sx: 0.92, sy: 1.14, sz: 0.92, head: 0.95, stoop: 0, stride: 1.08, freq: 0.92, bounce: 0, arm: 1 },
}

/** Everything the active poses add up to this frame (one shared record, zeroed per frame: no allocations). */
const O: Record<string, number> = {}
const FIELDS = [
  'lsx', 'lsz', 'lsy', 'lex', 'rsx', 'rsz', 'rsy', 'rex', 'lean', 'twist', 'roll', 'hx', 'hy', 'hz', 'mouth', 'squint',
  'y', 'z', 'lh', 'lk', 'rh', 'rk', 'ownL', 'ownR', 'ownLeg',
]
const resetO = () => {
  for (const f of FIELDS) O[f] = 0
}
resetO()

const sm = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// pitch: shoulder pitch (negative = forward/up); out: roll away from the body (negative = in); elbow: negative = bends forward;
// yawIn: swings a forward-pointing arm in across the chest.
function armL(w: number, pitch: number, out: number, elbow: number, yawIn = 0) {
  O.lsx += w * pitch
  O.lsz -= w * out
  O.lex += w * elbow
  O.lsy += w * yawIn
  O.ownL += w
}
function armR(w: number, pitch: number, out: number, elbow: number, yawIn = 0) {
  O.rsx += w * pitch
  O.rsz += w * out
  O.rex += w * elbow
  O.rsy -= w * yawIn
  O.ownR += w
}
function both(w: number, pitch: number, out: number, elbow: number, yawIn = 0) {
  armL(w, pitch, out, elbow, yawIn)
  armR(w, pitch, out, elbow, yawIn)
}
const talkMouth = (t: number) => Math.max(0, Math.sin(t * 12) * Math.sin(t * 7.3 + 1) * 0.9 + 0.15)

function glidePose(t: number, w: number, c: number, hold?: 'L' | 'R') {
  const gl = Math.sin(t * 2.2)
  O.ownLeg += w
  O.lh += w * gl * 0.45 * c
  O.rh -= w * gl * 0.45 * c
  O.lk += w * (0.2 + Math.max(0, -gl) * 0.4 * c)
  O.rk += w * (0.2 + Math.max(0, gl) * 0.4 * c)
  O.lean += w * 0.14
  O.roll += w * gl * 0.08 * c
  if (hold === 'L') armL(w, -0.55, 0.45, -0.25, 0.1)
  else armL(w, 0.15 + gl * 0.12 * c, 0.75, -0.25)
  if (hold === 'R') armR(w, -0.55, 0.45, -0.25, 0.1)
  else armR(w, 0.15 - gl * 0.12 * c, 0.75, -0.25)
}

type PoseFn = (t: number, w: number, c: number) => void
type Slot = Emote | 'rub' | 'crate' | 'guitar' | 'carry'

const POSES: Record<Slot, PoseFn> = {
  wave: (t, w, c) => {
    armR(w, 0, 2.5 + Math.sin(t * 10) * 0.3 * c, -0.35)
  },
  dance: (t, w, c) => {
    const dz = Math.sin(t * 6)
    const dx = Math.sin(t * 3)
    armL(w, dz * 0.5 * c, 1.3 + dx * 0.5 * c, -0.45)
    armR(w, -dz * 0.5 * c, 1.3 - dx * 0.5 * c, -0.45)
    O.y += w * Math.abs(dz) * 0.08 * c
    O.twist += w * dx * 0.25 * c
    O.roll += w * dx * 0.12 * c
    O.ownLeg += w
    O.lh += w * dz * 0.35 * c
    O.rh -= w * dz * 0.35 * c
    O.lk += w * (0.25 + Math.max(0, -dz) * 0.6 * c)
    O.rk += w * (0.25 + Math.max(0, dz) * 0.6 * c)
    O.mouth += w * 0.3
  },
  sit: (_t, w) => {
    O.y -= w * 0.28
    O.ownLeg += w
    O.lh -= w * 1.4
    O.rh -= w * 1.4
    O.lk += w * 0.15
    O.rk += w * 0.15
    both(w, -0.55, -0.1, -1.0, 0.35)
  },
  sip: (t, w) => {
    const sp = 0.5 + 0.5 * Math.sin(t * 1.6)
    armR(w, -0.9 - 0.45 * sp, -0.1, -1.0 - 0.7 * sp, 0.7)
    armL(w, -0.7, -0.1, -1.2, 0.8)
    O.hx -= w * 0.14 * sp
    O.lean -= w * 0.04 * sp
  },
  pray: (_t, w) => {
    both(w, -0.9, -0.1, -1.2, 0.8)
    O.hx += w * 0.3
    O.lean += w * 0.12
  },
  warm: (t, w, c) => {
    both(w, -1.2, -0.05, -0.45, 0.35)
    O.rsx += w * Math.sin(t * 9) * 0.03 * c
    O.hx += w * 0.05
  },
  rub: (t, w, c) => {
    both(w, -1.0, -0.1, -1.3, 0.9)
    O.lsx += w * Math.sin(t * 16) * 0.12 * c
    O.rsx -= w * Math.sin(t * 16) * 0.12 * c
    O.lean += w * 0.05
  },
  pet: (t, w, c) => {
    armR(w, -0.9 + Math.sin(t * 5) * 0.2 * c, 0.1, -0.25)
    armL(w, -0.3, -0.05, -0.6, 0.1)
    O.lean += w * 0.22
    O.hx += w * 0.12
    O.hz += w * Math.sin(t * 3) * 0.04 * c
  },
  ring: (t, w, c) => {
    armR(w, Math.sin(t * 4.5) * 0.5 * c - 0.3, 2.4, -0.2)
  },
  talk: (t, w, c) => {
    armR(w, -0.7 + Math.sin(t * 2.7) * 0.35 * c, -0.1, -1.0 + Math.sin(t * 3.6 + 1) * 0.4 * c, 0.3)
    armL(w, -0.4 + Math.sin(t * 1.9 + 2) * 0.25 * c, -0.1, -0.9, 0.2)
    O.hx += w * Math.sin(t * 3.3) * 0.06 * c
    O.hz += w * Math.sin(t * 1.5) * 0.05 * c
    O.mouth += w * talkMouth(t)
  },
  listen: (t, w, c) => {
    both(w, -0.5, -0.05, -1.25, 0.45)
    O.hz += w * 0.22
    O.hx += w * (0.03 + Math.sin(t * 1.2) * 0.09 * c)
  },
  laugh: (t, w, c) => {
    both(w, -0.7, -0.05, -1.4, 0.4)
    O.lean -= w * 0.16
    O.hx -= w * 0.3
    O.roll += w * Math.sin(t * 23) * 0.035 * c
    O.y += w * Math.abs(Math.sin(t * 11)) * 0.03 * c
    O.lsx += w * Math.sin(t * 23) * 0.05 * c
    O.rsx -= w * Math.sin(t * 23) * 0.05 * c
    O.mouth += w
    O.squint += w * 0.7
  },
  clap: (t, w, c) => {
    const ph = 0.5 + 0.5 * Math.sin(t * 14)
    both(w, -1.0, -0.05, -1.2, 0.25 + 0.45 * lerp(1, ph, c))
    O.y += w * Math.abs(Math.sin(t * 7)) * 0.02 * c
    O.mouth += w * 0.3
  },
  cheer: (t, w, c) => {
    const b = Math.abs(Math.sin(t * 7))
    armL(w, Math.sin(t * 12) * 0.15 * c, 2.7, -0.15)
    armR(w, -Math.sin(t * 12) * 0.15 * c, 2.7, -0.15)
    O.y += w * b * 0.16 * c
    O.ownLeg += w
    O.lk += w * (0.35 + (1 - b) * 0.3)
    O.rk += w * (0.35 + (1 - b) * 0.3)
    O.lh -= w * 0.2
    O.rh -= w * 0.2
    O.hx -= w * 0.2
    O.mouth += w * 0.9
  },
  throw: (t, w, c) => {
    const u = (t % 0.8) / 0.8
    let pitch: number
    let elbow: number
    let twist: number
    let lean: number
    if (u < 0.4) {
      const p = sm(0, 1, u / 0.4)
      pitch = lerp(-0.1, 1.15, p)
      elbow = lerp(-0.2, -0.7, p)
      twist = 0.5 * p
      lean = -0.12 * p
    } else if (u < 0.55) {
      const q = sm(0, 1, (u - 0.4) / 0.15)
      pitch = lerp(1.15, -2.7, q)
      elbow = lerp(-0.7, -0.05, q)
      twist = lerp(0.5, -0.3, q)
      lean = lerp(-0.12, 0.35, q)
    } else {
      const q = sm(0, 1, (u - 0.55) / 0.45)
      pitch = lerp(-2.7, -0.2, q)
      elbow = lerp(-0.05, -0.2, q)
      twist = lerp(-0.3, 0, q)
      lean = lerp(0.35, 0, q)
    }
    armR(w, pitch, 0.25, elbow)
    armL(w, -1.0, 0.15, -0.4)
    O.twist += w * twist * lerp(1, 0.5, 1 - c)
    O.lean += w * lean
    O.z += w * 0.1 * sm(0.4, 0.6, u) * (1 - sm(0.7, 1, u))
  },
  give: (t, w, c) => {
    armR(w, -1.45 + Math.sin(t * 2) * 0.04 * c, 0.05, -0.12)
    armL(w, -0.4, -0.05, -1.1, 0.2)
    O.lean += w * 0.2
    O.z += w * 0.12
    O.hx += w * 0.05
  },
  take: (_t, w) => {
    both(w, -1.35, 0, -0.35, 0.15)
    O.lean += w * 0.18
    O.z += w * 0.1
    O.hx += w * 0.1
  },
  eat: (t, w, c) => {
    const u = 0.5 + 0.5 * Math.sin(t * 3)
    armR(w, -0.6 - 0.65 * u, -0.05, -0.5 - 1.2 * u, 0.5)
    armL(w, -0.7, -0.05, -1.2, 0.5)
    O.mouth += w * (0.1 + 0.9 * sm(0.75, 1, u) + (1 - u) * Math.abs(Math.sin(t * 14)) * 0.25 * c)
    O.hx += w * 0.06 * u
  },
  sing: (t, w, c) => {
    armL(w, -0.85, -0.2, -1.8, 0.6)
    armR(w, -0.5, 0.9 + Math.sin(t * 1.8) * 0.15 * c, -0.3)
    O.lean -= w * 0.1
    O.hx -= w * 0.12
    O.hz += w * Math.sin(t * 1.8) * 0.18 * c
    O.roll += w * Math.sin(t * 1.8) * 0.04 * c
    O.mouth += w * (0.35 + 0.55 * Math.abs(Math.sin(t * 5.5)) * (0.6 + 0.4 * Math.sin(t * 2.3)))
  },
  strum: (t, w, c) => {
    armR(w, -0.9, 0.15, -1.1 + Math.sin(t * 9) * 0.28 * c, 0.5)
    armL(w, -1.15, -0.15, -0.9, 0.15)
    O.hx += w * 0.12
    O.hz += w * Math.sin(t * 1.6) * 0.06 * c
    O.lean += w * 0.05
  },
  bow: (_t, w) => {
    both(w, -0.2, 0.1, -0.3)
    O.lean += w * 1.15
    O.hx -= w * 0.45
    O.z -= w * 0.1
  },
  hug: (t, w, c) => {
    both(w, -1.1, -0.05, -0.9, 0.95 + Math.sin(t * 2) * 0.04 * c)
    O.lean += w * 0.22
    O.z += w * 0.18
    O.hz += w * 0.18
  },
  lookup: (t, w, c) => {
    armR(w, -1.2, -0.05, -1.95, 0.45)
    O.hx -= w * 0.6
    O.lean -= w * 0.14
    O.hz += w * Math.sin(t * 0.9) * 0.05 * c
    O.mouth += w * 0.25
  },
  cook: (t, w, c) => {
    const ph = t * 5
    armR(w, -0.95 + Math.sin(ph) * 0.12 * c, -0.05 + Math.cos(ph) * 0.12 * c, -1.0, 0.25)
    armL(w, -0.85, -0.1, -1.1, 0.5)
    O.lean += w * 0.12
    O.hx += w * 0.2
  },
  sweep: (t, w, c) => {
    const sw = Math.sin(t * 3)
    both(w, -0.75, -0.05, -0.35, 0.35)
    O.twist += w * sw * 0.28 * c
    O.lean += w * 0.22
    O.z += w * sw * 0.05 * c
    O.hx += w * 0.1
  },
  push: (_t, w) => {
    both(w, -1.15, -0.12, -0.1, 0.25)
    O.lean += w * 0.38
    O.hx -= w * 0.15
  },
  crouch: (_t, w) => {
    O.ownLeg += w
    O.lh -= w * 1.5
    O.rh -= w * 1.5
    O.lk += w * 2.6
    O.rk += w * 2.6
    armR(w, -0.75, 0.1, -0.2)
    armL(w, -0.3, -0.1, -0.5)
    O.lean += w * 0.5
    O.hx += w * 0.15
  },
  point: (t, w, c) => {
    armR(w, -1.62 + Math.sin(t * 3) * 0.03 * c, -0.05, 0, 0.15)
    armL(w, 0.3, 0.55, -1.3)
    O.lean += w * 0.06
  },
  glide: (t, w, c) => glidePose(t, w, c),
  skateL: (t, w, c) => glidePose(t, w, c, 'L'),
  skateR: (t, w, c) => glidePose(t, w, c, 'R'),
  fall: (_t, w) => {
    O.y -= w * 0.28
    O.ownLeg += w
    O.lh -= w * 1.35
    O.rh -= w * 1.15
    O.lk += w * 0.2
    O.rk += w * 0.55
    O.lean -= w * 0.28
    O.roll += w * 0.14
    O.hx += w * 0.15
    armL(w, 0.35, 0.65, -0.2)
    armR(w, 0.45, 0.75, -0.25)
    O.mouth += w * 0.65
  },
  // held-item poses (weights are scaled by the free arm by the caller; they set arms only)
  crate: (_t, w) => {
    both(w, -0.7, 0, -0.8, 0.3)
    O.lean -= w * 0.08
  },
  guitar: (_t, w) => {
    armR(w, -0.9, 0.15, -1.0, 0.5)
    armL(w, -1.15, -0.15, -0.9, 0.15)
  },
  carry: (_t, w) => {
    armR(w, -0.45, 0.05, -1.15, 0.15)
  },
}
const SLOTS = Object.keys(POSES) as Slot[]
const N = SLOTS.length
const IDX = Object.fromEntries(SLOTS.map((s, i) => [s, i])) as Record<Slot, number>
const POSE_FN: PoseFn[] = SLOTS.map((s) => POSES[s])
const EXTRA = new Set<Slot>(['rub', 'crate', 'guitar', 'carry'])
const IS_EMOTE: boolean[] = SLOTS.map((s) => !EXTRA.has(s))
const I_RUB = IDX.rub
const I_CRATE = IDX.crate
const I_GUITAR = IDX.guitar
const I_CARRY = IDX.carry
const I_SIP = IDX.sip

// Face: eased mood weights -> mouth shape, brows and eyes.
const MOODS: Mood[] = ['calm', 'happy', 'laugh', 'sad', 'surprised', 'sleepy']
//                        open  curve width  browY   browRz  eye
const FACE: Record<Mood, [number, number, number, number, number, number]> = {
  calm: [0, 0.35, 0.8, 0, 0, 1],
  happy: [0, 1, 1, 0.012, -0.12, 0.85],
  laugh: [0.85, 1, 1.2, 0.02, -0.15, 0.25],
  sad: [0, -0.8, 0.7, 0, 0.45, 0.9],
  surprised: [0.55, 0, 0.55, 0.045, 0, 1.3],
  sleepy: [0.14, 0, 0.5, -0.015, 0.1, 0.2],
}

// Where the item sits for the two-handed ones, and per-item hand tilt.
const CRATE_POS: [number, number, number] = [0, 0.17, 0.46]
const GUITAR_POS: [number, number, number] = [0.14, 0.04, 0.34]
const ITEM_TILT: Partial<Record<HeldKind, number>> = {
  broom: 0.0, skewer: -0.25, songbook: 0.0, snack: -0.1, omikuji: 0.15, lantern: 0.0,
}

/**
 * Chunky chibi figure, ~1.4 units tall (kids ~0.75), standing on y = 0 and facing +Z.
 * All animation runs in useFrame from one eased weight per emote, so parents never re-render for animation.
 */
export function Character({
  coat, hat, scarf, skin, hair, hatStyle, build = 'adult', wear = NO_WEAR, walking, scale = 1, emote = null, paused = false,
  lookRef, held = null, mood = 'calm'
}: CharacterProps) {
  const bd = BUILD[build]
  const item: HeldKind | null = held ?? (emote === 'strum' ? 'guitar' : null)
  const root = useRef<Group>(null)
  const bob = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const torso = useRef<Mesh>(null)
  const head = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const kneeL = useRef<Group>(null)
  const kneeR = useRef<Group>(null)
  const armL_ = useRef<Group>(null)
  const armR_ = useRef<Group>(null)
  const elbowL = useRef<Group>(null)
  const elbowR = useRef<Group>(null)
  const itemR = useRef<Group>(null)
  const caneL = useRef<Group>(null)
  const pom = useRef<Mesh>(null)
  const tailA = useRef<Mesh>(null)
  const tailB = useRef<Mesh>(null)
  const eyeL = useRef<Mesh>(null)
  const eyeR = useRef<Mesh>(null)
  const browL = useRef<Mesh>(null)
  const browR = useRef<Mesh>(null)
  const mouth = useRef<Mesh>(null)
  const blob = useRef<Mesh>(null)
  const amp = useRef(0)
  const phase = useRef(0)
  const clock = useRef(0)
  const weights = useRef<Float32Array>(new Float32Array(N))
  const moodW = useRef<Float32Array>(new Float32Array(6))
  const mouthKind = useRef(0)
  const blinkAt = useRef(2.5)
  const blinkT = useRef(-1)
  const hopT = useRef(0)
  const prevEmote = useRef<CharacterProps['emote']>(null)
  const idleFor = useRef(0)
  const seed = useRef(0)
  const lookS = useRef(0)
  const shiver = useRef(0)
  const hasCane = wear.includes('cane')

  useFrame((_, delta) => {
    if (paused) return
    if (seed.current === 0) {
      seed.current = 1 + Math.random() * 100
      blinkAt.current = 1 + Math.random() * 3
      clock.current = Math.random() * 20
    }
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const t = clock.current
    const k = 1 - Math.exp(-8 * dt)
    const c = motion.reduced ? 0.3 : 1
    const W = weights.current

    // --- weights: one eased value per emote / held pose --------------------------------------------------------------
    idleFor.current = walking || emote ? 0 : idleFor.current + dt
    const rubWant = idleFor.current > 5 && (idleFor.current - 5) % 16 < 3 ? 1 : 0
    const ei = emote ? IDX[emote] : -1
    const carry = item && !TWO_HANDED.includes(item) ? 1 : 0
    let pose = 0
    for (let i = 0; i < N; i++) {
      let tg = i === ei ? 1 : 0
      if (i === I_RUB) tg = rubWant
      else if (i === I_CRATE) tg = item === 'crate' ? 1 : 0
      else if (i === I_GUITAR) tg = item === 'guitar' ? 1 : 0
      else if (i === I_CARRY) tg = carry
      W[i] += (tg - W[i]) * k
      if (IS_EMOTE[i]) pose += W[i]
    }
    pose = Math.min(1, pose)
    if (emote !== prevEmote.current) {
      if ((emote === 'wave' || emote === 'cheer') && !motion.reduced) hopT.current = 0.45
      prevEmote.current = emote
    }

    // --- pose blend ---------------------------------------------------------------------------------------------------
    resetO()
    for (let i = 0; i < N; i++) if (IS_EMOTE[i] && W[i] > 0.004) POSE_FN[i](t, W[i], c)
    const rubW = W[I_RUB] * (1 - pose)
    if (rubW > 0.004) POSES.rub(t, rubW, c)
    const fl0 = 1 - Math.min(1, O.ownL)
    const fr0 = 1 - Math.min(1, O.ownR)
    // held items take whichever arm the emote leaves free
    if (W[I_CRATE] > 0.004) {
      const hl = W[I_CRATE] * fl0
      const hr = W[I_CRATE] * fr0
      armL(hl, -0.7, 0, -0.8, 0.3)
      armR(hr, -0.7, 0, -0.8, 0.3)
      O.lean -= 0.08 * Math.min(hl, hr)
    }
    if (W[I_GUITAR] > 0.004) {
      armR(W[I_GUITAR] * fr0, -0.9, 0.15, -1.0, 0.5)
      armL(W[I_GUITAR] * fl0, -1.15, -0.15, -0.9, 0.15)
    }
    if (W[I_CARRY] > 0.004) {
      const cw = W[I_CARRY] * (1 - Math.min(1, O.ownR))
      armR(cw, -0.45, 0.05, -1.15, 0.15)
      O.ownR -= cw * 0.2 // the swing of a carrying arm is only damped, not frozen
    }
    const fl = 1 - Math.min(1, O.ownL)
    const fr = 1 - Math.min(1, O.ownR)

    // --- walk ---------------------------------------------------------------------------------------------------------
    amp.current += ((walking ? 1 : 0) - amp.current) * (1 - Math.exp(-10 * dt))
    const a = amp.current
    phase.current += dt * 9 * bd.freq * a
    const s = Math.sin(phase.current)
    const cs = Math.cos(phase.current)
    const idle = 1 - a
    const free = idle * (1 - pose)
    const g = gust(t)
    const calm = c

    shiver.current += ((g > 0.35 && free > 0.5 ? 1 : 0) - shiver.current) * k
    const shv = shiver.current * free * calm

    const legFree = 1 - Math.min(1, O.ownLeg)
    const hipL = s * 0.6 * bd.stride * a * legFree + O.lh
    const hipR = -s * 0.6 * bd.stride * a * legFree + O.rh
    const knL = a * (0.1 + 0.95 * Math.max(0, -cs)) * legFree + O.lk
    const knR = a * (0.1 + 0.95 * Math.max(0, cs)) * legFree + O.rk
    if (legL.current) legL.current.rotation.x = hipL
    if (legR.current) legR.current.rotation.x = hipR
    if (kneeL.current) kneeL.current.rotation.x = knL
    if (kneeR.current) kneeR.current.rotation.x = knR
    // lowest boot decides the body height, so the planted foot always touches the ground (and a crouch sinks the hips)
    const footL = HIP_Y - THIGH * Math.cos(hipL) - SHIN * Math.cos(hipL + knL) - FOOT
    const footR = HIP_Y - THIGH * Math.cos(hipR) - SHIN * Math.cos(hipR + knR) - FOOT
    const sitW = Math.min(1, W[IDX.sit] + W[IDX.fall])
    const plant = -Math.min(footL, footR) * (1 - sitW)

    // arms
    const swing = -s * 0.7 * a * bd.arm
    const idleSw = Math.sin(t * 1.4) * 0.05 * idle * calm
    const caneK = hasCane ? 0.25 : 1
    if (armL_.current) {
      armL_.current.rotation.set(
        (swing * caneK + idleSw) * fl + O.lsx,
        O.lsy,
        -0.07 * fl + O.lsz,
      )
    }
    if (armR_.current) {
      armR_.current.rotation.set((-swing - idleSw) * fr + O.rsx, O.rsy, 0.07 * fr + O.rsz)
    }
    const lSwing = Math.max(0, -swing) * 0.8 // arm swinging forward bends the elbow more
    const rSwing = Math.max(0, swing) * 0.8
    const elL = (-0.12 - lSwing * caneK) * fl + O.lex
    const elR = (-0.12 - rSwing) * fr + O.rex
    if (elbowL.current) elbowL.current.rotation.x = elL
    if (elbowR.current) elbowR.current.rotation.x = elR
    // carried things stay upright whatever the arm does
    if (itemR.current && item && !TWO_HANDED.includes(item)) {
      const sp = 0.5 + 0.5 * Math.sin(t * 1.6)
      const sipTilt = W[I_SIP] * sp * 0.55
      itemR.current.rotation.x = -((armR_.current?.rotation.x ?? 0) + elR) - sipTilt + (ITEM_TILT[item] ?? 0)
    }
    if (caneL.current) caneL.current.rotation.x = -((armL_.current?.rotation.x ?? 0) + elL)

    // hop on greeting, squash on landing
    let hop = 0
    let squash = 0
    if (hopT.current > 0) {
      hopT.current = Math.max(0, hopT.current - dt)
      const pr = 1 - hopT.current / 0.45
      hop = Math.sin(Math.PI * pr) * 0.16
      squash = pr > 0.85 ? (pr - 0.85) / 0.15 : 0
    }
    const kidHop = Math.abs(s) * 0.045 * bd.bounce * a
    const lift = hop + Math.max(0, O.y) + kidHop
    if (bob.current) {
      const step = 1 - Math.abs(s)
      const land = 0.04 * a * step * step * step * step * calm + 0.06 * squash
      bob.current.position.y = plant + O.y + hop + kidHop - land * 0.3
      bob.current.position.z = O.z
      bob.current.scale.set(1 + land * 0.5, 1 - land, 1 + land * 0.5)
      bob.current.rotation.z = s * 0.025 * a + O.roll + Math.sin(t * 38 + seed.current) * 0.02 * shv
      bob.current.rotation.y = 0
      if (blob.current) {
        const sk = Math.max(0.55, 1 - lift * 2.2) * (1 + land * 1.5 + 0.12 * sitW) * Math.max(bd.sx, bd.sz) * 1.0
        blob.current.scale.set(sk, 1, sk * 0.9)
      }
    }
    if (upper.current) {
      // lean into the walk (more into a gust); elders stoop; poses add their own lean and twist
      upper.current.rotation.x = (0.07 + 0.05 * g) * a * calm + bd.stoop + O.lean + Math.sin(t * 30) * 0.015 * shv + 0.05 * rubW
      upper.current.rotation.y = O.twist
    }
    if (head.current) {
      lookS.current += ((lookRef?.current ?? 0) - lookS.current) * k
      const n = seed.current
      head.current.rotation.y = lookS.current + O.hy
      head.current.rotation.z = (Math.sin(t * 0.6 + n) * 0.07 + Math.sin(t * 1.3 + n * 2) * 0.03) * free * calm + O.hz
      head.current.rotation.x = Math.sin(t * 0.45 + n) * 0.04 * free * calm + O.hx - bd.stoop * 0.55
    }
    if (torso.current) {
      const breath = Math.sin(t * 2.2) * 0.012 * idle
      torso.current.scale.set(1 + breath * 0.5, 1 + breath, 1 + breath * 0.5)
    }

    // --- face -------------------------------------------------------------------------------------------------------
    const mw = moodW.current
    let mOpen = 0
    let mCurve = 0
    let mWidth = 0
    let mBrowY = 0
    let mBrowRz = 0
    let mEye = 0
    for (let i = 0; i < 6; i++) {
      mw[i] += ((MOODS[i] === mood ? 1 : 0) - mw[i]) * (1 - Math.exp(-6 * dt))
      const f = FACE[MOODS[i]]
      mOpen += mw[i] * f[0]
      mCurve += mw[i] * f[1]
      mWidth += mw[i] * f[2]
      mBrowY += mw[i] * f[3]
      mBrowRz += mw[i] * f[4]
      mEye += mw[i] * f[5]
    }
    const open = Math.min(1, Math.max(mOpen, O.mouth))
    if (mouth.current) {
      const kind = open > 0.1 ? 1 : 0
      if (kind !== mouthKind.current) {
        mouthKind.current = kind
        mouth.current.geometry = kind ? GEO.mouthOpen : GEO.mouthArc
        mouth.current.position.z = kind ? 0.252 : 0.258
      }
      if (kind) mouth.current.scale.set(mWidth * (0.9 + 0.5 * open), 0.25 + open * 0.95, 0.6)
      else mouth.current.scale.set(mWidth, Math.abs(mCurve) < 0.08 ? 0.08 : mCurve, 1)
    }
    if (browL.current && browR.current) {
      const by = 0.085 + mBrowY + (open > 0.5 ? 0.012 : 0)
      browL.current.position.y = by
      browR.current.position.y = by
      browL.current.rotation.z = mBrowRz
      browR.current.rotation.z = -mBrowRz
    }
    // blink
    if (eyeL.current && eyeR.current) {
      let ey = 1
      if (blinkT.current < 0) {
        blinkAt.current -= dt
        if (blinkAt.current <= 0) blinkT.current = 0
      } else {
        blinkT.current += dt
        const b = blinkT.current / 0.16
        ey = b >= 1 ? 1 : Math.max(0.1, Math.abs(b * 2 - 1))
        if (b >= 1) {
          blinkT.current = -1
          blinkAt.current = 2 + Math.random() * 4
        }
      }
      const sq = Math.min(0.85, O.squint)
      const eyeY = ey * mEye * (1 - sq)
      const eyeX = 1 + Math.max(0, mEye - 1) * 0.4
      eyeL.current.scale.set(eyeX, eyeY, 1)
      eyeR.current.scale.set(eyeX, eyeY, 1)
    }

    // bobble and scarf tails swing with walking and wind
    const sw = (a * 0.5 + g * 0.6 + 0.08) * calm
    if (pom.current) {
      pom.current.position.x = Math.sin(t * 5 + seed.current) * 0.03 * sw - 0.03 * a * s
      pom.current.position.z = -0.04 * (a * 0.8 + g) * calm - Math.abs(s) * 0.02 * a
      pom.current.position.y = 0.53 + Math.sin(t * 7) * 0.008 * sw
    }
    if (tailA.current) {
      tailA.current.rotation.x = -0.12 - (0.25 * a + 0.45 * g) * calm - Math.abs(s) * 0.15 * a * calm
      tailA.current.rotation.z = Math.sin(t * 4 + 1) * 0.12 * sw
    }
    if (tailB.current) {
      tailB.current.rotation.x = -0.2 - (0.3 * a + 0.5 * g) * calm - Math.abs(s) * 0.18 * a * calm
      tailB.current.rotation.z = 0.12 + Math.sin(t * 4.6) * 0.15 * sw
    }
  })

  // one mesh per figure; anything that changes which parts there are, or their colours, builds it again
  useLayoutEffect(() => (BATCH_OFF || !root.current ? undefined : mergeBody(root.current)), [coat, hat, scarf, skin, hair, hatStyle, build, wear])

  const bodyMat = pencil(coat)
  const mitt = pencil(hat)
  const pants = pencil(P.iron)
  const bootM = pencil(P.woodDark)

  return (
    // named so scene audits (playtest ground-float check) can skip animated feet
    <group ref={root} scale={scale} name="character">
      <mesh
        ref={blob}
        position={[0, BLOB_Y, 0.02]}
        geometry={contactBlob().geo}
        material={contactBlob().mat}
        renderOrder={2}
        raycast={noRaycast}
        userData={{ noNormalPass: true }}
      />
      <group scale={[bd.sx, bd.sy, bd.sz]}>
        <group ref={bob}>
          {/* legs: hip pivots, knees, stubby boots */}
          <group ref={legL} position={[-0.13, HIP_Y, 0]}>
            <mesh position={[0, -0.065, 0]} material={pants} geometry={GEO.leg} />
            <group ref={kneeL} position={[0, -THIGH, 0]}>
              <mesh position={[0, -0.06, 0]} scale={[0.95, 0.8, 0.95]} material={pants} geometry={GEO.leg} />
              <mesh position={[0, -SHIN, 0.03]} scale={[1, 0.6, 1.3]} material={bootM} geometry={GEO.boot} />
            </group>
          </group>
          <group ref={legR} position={[0.13, HIP_Y, 0]}>
            <mesh position={[0, -0.065, 0]} material={pants} geometry={GEO.leg} />
            <group ref={kneeR} position={[0, -THIGH, 0]}>
              <mesh position={[0, -0.06, 0]} scale={[0.95, 0.8, 0.95]} material={pants} geometry={GEO.leg} />
              <mesh position={[0, -SHIN, 0.03]} scale={[1, 0.6, 1.3]} material={bootM} geometry={GEO.boot} />
            </group>
          </group>

          {/* skirt / long coat hang from the hips */}
          <group position={[0, 0.4, 0]}>
            <group ref={upper}>
              {/* torso (coat) */}
              <mesh ref={torso} userData={MOVES} castShadow position={[0, 0.26, 0]} material={bodyMat} geometry={GEO.torso} />

              {/* scarf wrapped at the neck, with dangling tails */}
              <mesh position={[0, 0.46, 0]} rotation={[Math.PI / 2, 0, 0]} material={pencil(scarf)} geometry={GEO.scarf} />
              <mesh ref={tailA} userData={MOVES} position={[0.07, 0.26, 0.27]} rotation={[-0.12, 0, 0]} material={pencil(scarf)} geometry={GEO.tailA} />
              <mesh ref={tailB} userData={MOVES} position={[-0.03, 0.3, 0.28]} rotation={[-0.2, 0, 0.12]} material={pencil(scarf)} geometry={GEO.tailB} />

              <UpperWear wear={wear} coat={coat} hat={hat} />

              {/* arms: shoulder -> elbow -> mitten */}
              <group ref={armL_} position={[-0.33, 0.5, 0]} rotation-order="YXZ">
                <mesh position={[0, -0.105, 0]} material={bodyMat} geometry={GEO.upperArm} />
                <group ref={elbowL} position={[0, -0.215, 0]}>
                  <mesh position={[0, -0.1, 0]} material={bodyMat} geometry={GEO.foreArm} />
                  <mesh position={[0, -0.225, 0]} material={mitt} geometry={GEO.mitten} />
                  {hasCane && (
                    <group position={[0, -0.225, 0]}>
                      <group ref={caneL}>
                        <Cane />
                      </group>
                    </group>
                  )}
                </group>
              </group>
              <group ref={armR_} position={[0.33, 0.5, 0]} rotation-order="YXZ">
                <mesh position={[0, -0.105, 0]} material={bodyMat} geometry={GEO.upperArm} />
                <group ref={elbowR} position={[0, -0.215, 0]}>
                  <mesh position={[0, -0.1, 0]} material={bodyMat} geometry={GEO.foreArm} />
                  <mesh position={[0, -0.225, 0]} material={mitt} geometry={GEO.mitten} />
                  {item && !TWO_HANDED.includes(item) && (
                    <group position={[0, -0.225, 0]}>
                      <group ref={itemR} userData={LOOSE}>
                        <group position={[0, -(GRIP[item] ?? 0.08), 0]}>
                          <HeldItemModel item={item} paused={paused} />
                        </group>
                      </group>
                    </group>
                  )}
                </group>
              </group>

              {item === 'crate' && (
                <group position={CRATE_POS} userData={LOOSE}>
                  <HeldItemModel item="crate" />
                </group>
              )}
              {item === 'guitar' && (
                <group position={GUITAR_POS} userData={LOOSE} rotation={[0, 0, 0.95]}>
                  <HeldItemModel item="guitar" />
                </group>
              )}

              {/* head */}
              <group ref={head} position={[0, 0.7 + (bd.head - 1) * 0.08, 0]} scale={bd.head}>
                <mesh castShadow material={pencil(skin)} geometry={GEO.head} />
                <mesh position={[0, 0.01, 0]} material={pencil(hair)} geometry={GEO.hair} />
                <Face eyeL={eyeL} eyeR={eyeR} browL={browL} browR={browR} mouth={mouth} />
                <HeadWear hatStyle={hatStyle} hat={hat} hair={hair} wear={wear} pom={pom} />
              </group>
            </group>
          </group>
        </group>
      </group>
          </group>
  )
}

const NO_WEAR: readonly Wear[] = []

