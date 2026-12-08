import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { gust } from '../core/wind'
import { motion } from '../core/motion'

// Shared geometries: created once, reused by every character (never disposed per instance).
const GEO = {
  torso: new CapsuleGeometry(0.28, 0.16, 6, 12),
  scarf: new TorusGeometry(0.25, 0.075, 10, 22),
  tailA: new CapsuleGeometry(0.07, 0.26, 4, 8),
  tailB: new CapsuleGeometry(0.06, 0.18, 4, 8),
  leg: new CapsuleGeometry(0.11, 0.06, 4, 10),
  boot: new SphereGeometry(0.12, 12, 8),
  arm: new CapsuleGeometry(0.085, 0.1, 4, 8),
  mitten: new SphereGeometry(0.1, 10, 8),
  head: new SphereGeometry(0.28, 20, 14),
  hair: new SphereGeometry(0.292, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  eye: new SphereGeometry(0.038, 8, 6),
  cheek: new SphereGeometry(0.055, 8, 6),
  beanieBand: new CylinderGeometry(0.3, 0.31, 0.14, 16),
  beanieRim: new TorusGeometry(0.305, 0.022, 6, 20),
  beanieDome: new SphereGeometry(0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  santaBrim: new CylinderGeometry(0.31, 0.31, 0.12, 16),
  santaCone: new ConeGeometry(0.29, 0.5, 14),
  santaPom: new SphereGeometry(0.09, 10, 8),
}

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

export type HatStyle = 'beanie' | 'bobble' | 'none' | 'santa'

export type Outfit = {
  coat: string
  hat: string
  scarf: string
  skin: string
  hair: string
  hatStyle: HatStyle
}

export type CharacterEmote = 'wave' | 'dance' | 'sit' | 'sip' | 'pray' | 'warm' | 'pet' | 'ring'

export type CharacterProps = Outfit & {
  walking: boolean
  scale?: number
  emote?: CharacterEmote | null
  /** Freeze all animation (photo mode). */
  paused?: boolean
  /** Head turn relative to the body, radians; written by the parent each frame (read in useFrame, no re-render). */
  lookRef?: { current: number }
}

/**
 * Chunky chibi figure, ~1.4 units tall, standing on y = 0 and facing +Z.
 * Walk cycle and idle breathing run in useFrame, so parents never re-render
 * for animation.
 */
export function Character({ coat, hat, scarf, skin, hair, hatStyle, walking, scale = 1, emote = null, paused = false, lookRef }: CharacterProps) {
  const bob = useRef<Group>(null)
  const torso = useRef<Mesh>(null)
  const head = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const pom = useRef<Mesh>(null)
  const tailA = useRef<Mesh>(null)
  const tailB = useRef<Mesh>(null)
  const eyeL = useRef<Mesh>(null)
  const eyeR = useRef<Mesh>(null)
  const blob = useRef<Mesh>(null)
  const amp = useRef(0)
  const phase = useRef(0)
  const wv = useRef(0)
  const dn = useRef(0)
  const st = useRef(0)
  const clock = useRef(0)
  // weights for the work-pose emotes, eased like the others
  const ex = useRef({ sip: 0, pray: 0, warm: 0, pet: 0, ring: 0, rub: 0, shiver: 0 })
  const blinkAt = useRef(2.5)
  const blinkT = useRef(-1)
  const hopT = useRef(0)
  const prevEmote = useRef<CharacterProps['emote']>(null)
  const idleFor = useRef(0)
  const seed = useRef(0)

  useFrame((_, delta) => {
    if (paused) return
    if (seed.current === 0) {
      seed.current = 1 + Math.random() * 100
      blinkAt.current = 1 + Math.random() * 3
    }
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const k = 1 - Math.exp(-8 * dt)
    const calm = motion.reduced ? 0.3 : 1
    wv.current += ((emote === 'wave' ? 1 : 0) - wv.current) * k
    dn.current += ((emote === 'dance' ? 1 : 0) - dn.current) * k
    st.current += ((emote === 'sit' ? 1 : 0) - st.current) * k
    const x = ex.current
    x.sip += ((emote === 'sip' ? 1 : 0) - x.sip) * k
    x.pray += ((emote === 'pray' ? 1 : 0) - x.pray) * k
    x.warm += ((emote === 'warm' ? 1 : 0) - x.warm) * k
    x.pet += ((emote === 'pet' ? 1 : 0) - x.pet) * k
    x.ring += ((emote === 'ring' ? 1 : 0) - x.ring) * k
    if (emote !== prevEmote.current) {
      if (emote === 'wave' && !motion.reduced) hopT.current = 0.45
      prevEmote.current = emote
    }
    const ew = wv.current
    const ed = dn.current
    const es = st.current
    // Ease the walk amplitude in and out so starting/stopping never snaps.
    amp.current += ((walking ? 1 : 0) - amp.current) * (1 - Math.exp(-10 * dt))
    const a = amp.current
    phase.current += dt * 9 * a
    const s = Math.sin(phase.current)
    const t = clock.current
    const idle = 1 - a
    const pose = Math.min(1, ew + ed + es + x.sip + x.pray + x.warm + x.pet + x.ring)
    const free = idle * (1 - pose)
    const g = gust(t)

    // idle in the cold: shiver in gusts, now and then rub hands together
    idleFor.current = walking || emote ? 0 : idleFor.current + dt
    const rubWant = idleFor.current > 5 && (idleFor.current - 5) % 16 < 3 ? 1 : 0
    x.rub += (rubWant - x.rub) * k
    x.shiver += ((g > 0.35 && free > 0.5 ? 1 : 0) - x.shiver) * k
    const rub = x.rub * free
    const shv = x.shiver * free * calm

    const dz = Math.sin(t * 6)
    const dx = Math.sin(t * 3)
    const hp = x.pray + x.warm + rub
    const sipPhase = Math.sin(t * 1.6) * 0.5 + 0.5
    if (legL.current) {
      legL.current.rotation.x = s * 0.6 * a * (1 - es) - 1.4 * es
      legL.current.rotation.z = -0.1 * es
    }
    if (legR.current) {
      legR.current.rotation.x = -s * 0.6 * a * (1 - es) - 1.4 * es
      legR.current.rotation.z = 0.1 * es
    }
    const rubJig = Math.sin(t * 16) * 0.12 * rub
    if (armL.current) {
      armL.current.rotation.x =
        -s * 0.7 * a + Math.sin(t * 1.4) * 0.05 * idle * (1 - hp) + dz * 0.5 * ed - 1.5 * x.pray - 1.35 * x.warm - 1.3 * rub + rubJig + Math.sin(t * 9) * 0.04 * x.warm
      armL.current.rotation.z = -(1.3 + dx * 0.5) * ed - 0.2 * es + 0.35 * x.pray + 0.18 * x.warm + 0.3 * rub
    }
    if (armR.current) {
      armR.current.rotation.x =
        s * 0.7 * a * (1 - ew) - Math.sin(t * 1.4) * 0.05 * idle * (1 - ew) * (1 - hp) - dz * 0.5 * ed -
        1.5 * x.pray - 1.35 * x.warm - 1.3 * rub - rubJig -
        (2.3 + sipPhase * 0.15) * x.sip -
        (0.9 + Math.sin(t * 5) * 0.25) * x.pet +
        (Math.sin(t * 4.5) * 0.5 - 0.3) * x.ring
      armR.current.rotation.z =
        (2.5 + Math.sin(t * 10) * 0.35) * ew + (1.3 - dx * 0.5) * ed + 0.2 * es - 0.35 * x.pray - 0.18 * x.warm - 0.3 * rub - 0.25 * x.sip + 2.4 * x.ring
    }
    // hop on greeting, squash on landing
    let hop = 0
    let squash = 0
    if (hopT.current > 0) {
      hopT.current = Math.max(0, hopT.current - dt)
      const pr = 1 - hopT.current / 0.45
      hop = Math.sin(Math.PI * pr) * 0.16
      squash = pr > 0.85 ? (pr - 0.85) / 0.15 : 0
    }
    if (bob.current) {
      const step = 1 - Math.abs(s)
      const land = 0.04 * a * step * step * step * step * calm + 0.06 * squash
      bob.current.position.y = Math.abs(s) * 0.03 * a + Math.abs(dz) * 0.08 * ed - 0.28 * es + hop - land * 0.3
      bob.current.scale.set(1 + land * 0.5, 1 - land, 1 + land * 0.5)
      bob.current.rotation.z = s * 0.025 * a + dx * 0.12 * ed + Math.sin(t * 38 + seed.current) * 0.02 * shv
      bob.current.rotation.y = dx * 0.25 * ed
      // lean into the walk (more into a gust), bow to pray, bend to pet
      bob.current.rotation.x = (0.07 + 0.05 * g) * a * calm + 0.22 * x.pet + 0.12 * x.pray + 0.05 * x.sip + 0.05 * rub + Math.sin(t * 30) * 0.015 * shv
      // contact shadow shrinks as the body lifts (walk bob, dance, hop) and spreads a little on landing / sitting
      if (blob.current) {
        const lift = Math.max(0, bob.current.position.y)
        const sk = Math.max(0.55, 1 - lift * 2.2) * (1 + land * 1.5 + 0.12 * es)
        blob.current.scale.set(sk, 1, sk * 0.9)
      }
    }
    if (head.current) {
      head.current.rotation.y += ((lookRef?.current ?? 0) - head.current.rotation.y) * k
      // idle look-around and curious tilt
      const n = seed.current
      head.current.rotation.z = (Math.sin(t * 0.6 + n) * 0.07 + Math.sin(t * 1.3 + n * 2) * 0.03) * free * calm + Math.sin(t * 3) * 0.04 * x.pet
      head.current.rotation.x = (Math.sin(t * 0.45 + n) * 0.04) * free * calm - 0.25 * x.pray - 0.12 * x.pet + 0.12 * x.sip * sipPhase + 0.05 * Math.sin(t * 2) * x.warm
    }
    if (torso.current) {
      const breath = Math.sin(t * 2.2) * 0.012 * idle
      torso.current.scale.set(1 + breath * 0.5, 1 + breath, 1 + breath * 0.5)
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
      eyeL.current.scale.y = ey
      eyeR.current.scale.y = ey
    }
    // bobble and scarf tails swing with walking and wind
    const swing = (a * 0.5 + g * 0.6 + 0.08) * calm
    if (pom.current) {
      pom.current.position.x = Math.sin(t * 5 + seed.current) * 0.03 * swing - 0.03 * a * s
      pom.current.position.z = -0.04 * (a * 0.8 + g) * calm - Math.abs(s) * 0.02 * a
      pom.current.position.y = 0.5 + Math.sin(t * 7) * 0.008 * swing
    }
    if (tailA.current) {
      tailA.current.rotation.x = -0.12 - (0.25 * a + 0.45 * g) * calm - Math.abs(s) * 0.15 * a * calm
      tailA.current.rotation.z = Math.sin(t * 4 + 1) * 0.12 * swing
    }
    if (tailB.current) {
      tailB.current.rotation.x = -0.2 - (0.3 * a + 0.5 * g) * calm - Math.abs(s) * 0.18 * a * calm
      tailB.current.rotation.z = 0.12 + Math.sin(t * 4.6) * 0.15 * swing
    }
  })

  const showBeanie = hatStyle === 'beanie' || hatStyle === 'bobble'

  return (
    // named so scene audits (playtest ground-float check) can skip animated feet
    <group scale={scale} name="character">
      <mesh
        ref={blob}
        position={[0, BLOB_Y, 0.02]}
        geometry={contactBlob().geo}
        material={contactBlob().mat}
        renderOrder={2}
        raycast={noRaycast}
        userData={{ noNormalPass: true }}
      />
      <group ref={bob}>
        {/* torso (coat) */}
        <mesh ref={torso} castShadow position={[0, 0.66, 0]} material={pencil(coat)} geometry={GEO.torso} />

        {/* scarf wrapped at the neck, with a dangling tail */}
        <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]} material={pencil(scarf)} geometry={GEO.scarf} />
        <mesh ref={tailA} position={[0.07, 0.66, 0.27]} rotation={[-0.12, 0, 0]} material={pencil(scarf)} geometry={GEO.tailA} />
        <mesh ref={tailB} position={[-0.03, 0.7, 0.28]} rotation={[-0.2, 0, 0.12]} material={pencil(scarf)} geometry={GEO.tailB} />

        {/* legs: hip pivots, stubby boots */}
        <group ref={legL} position={[-0.13, 0.33, 0]}>
          <mesh position={[0, -0.15, 0]} material={pencil(P.iron)} geometry={GEO.leg} />
          <mesh position={[0, -0.25, 0.03]} scale={[1, 0.6, 1.3]} material={pencil(P.woodDark)} geometry={GEO.boot} />
        </group>
        <group ref={legR} position={[0.13, 0.33, 0]}>
          <mesh position={[0, -0.15, 0]} material={pencil(P.iron)} geometry={GEO.leg} />
          <mesh position={[0, -0.25, 0.03]} scale={[1, 0.6, 1.3]} material={pencil(P.woodDark)} geometry={GEO.boot} />
        </group>

        {/* arms: shoulder pivots, mitten hands */}
        <group ref={armL} position={[-0.34, 0.9, 0]}>
          <mesh position={[0, -0.135, 0]} material={pencil(coat)} geometry={GEO.arm} />
          <mesh position={[0, -0.29, 0]} material={pencil(hat)} geometry={GEO.mitten} />
        </group>
        <group ref={armR} position={[0.34, 0.9, 0]}>
          <mesh position={[0, -0.135, 0]} material={pencil(coat)} geometry={GEO.arm} />
          <mesh position={[0, -0.29, 0]} material={pencil(hat)} geometry={GEO.mitten} />
        </group>

        {/* head */}
        <group ref={head} position={[0, 1.08, 0]}>
          <mesh castShadow material={pencil(skin)} geometry={GEO.head} />
          <mesh position={[0, 0.01, 0]} material={pencil(hair)} geometry={GEO.hair} />
          <mesh ref={eyeL} position={[-0.1, 0.02, 0.255]} material={pencil(P.iron)} geometry={GEO.eye} />
          <mesh ref={eyeR} position={[0.1, 0.02, 0.255]} material={pencil(P.iron)} geometry={GEO.eye} />
          <mesh position={[-0.16, -0.05, 0.215]} scale={[1, 0.7, 0.5]} material={pencil(P.pink)} geometry={GEO.cheek} />
          <mesh position={[0.16, -0.05, 0.215]} scale={[1, 0.7, 0.5]} material={pencil(P.pink)} geometry={GEO.cheek} />

          {/* hats */}
          {showBeanie && (
            <group>
              <mesh position={[0, 0.14, 0]} material={pencil(hat)} geometry={GEO.beanieBand} />
              <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} material={pencil(P.cream)} geometry={GEO.beanieRim} />
              <mesh castShadow position={[0, 0.2, 0]} scale={[1, 0.85, 1]} material={pencil(hat)} geometry={GEO.beanieDome} />
            </group>
          )}
          {hatStyle === 'bobble' && (
            <mesh ref={pom} position={[0, 0.5, 0]} material={pencil(P.snow)} geometry={GEO.mitten} />
          )}
          {hatStyle === 'santa' && (
            <group>
              <mesh position={[0, 0.12, 0]} material={pencil(P.snow)} geometry={GEO.santaBrim} />
              <mesh castShadow position={[0, 0.34, 0]} rotation={[0, 0, 0.4]} material={pencil(hat)} geometry={GEO.santaCone} />
              <mesh position={[-0.097, 0.58, 0]} material={pencil(P.snow)} geometry={GEO.santaPom} />
            </group>
          )}
        </group>
      </group>
    </group>
  )
}
