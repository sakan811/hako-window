import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'

export type HatStyle = 'beanie' | 'bobble' | 'none' | 'santa'

export type Outfit = {
  coat: string
  hat: string
  scarf: string
  skin: string
  hair: string
  hatStyle: HatStyle
}

export type CharacterProps = Outfit & {
  walking: boolean
  scale?: number
  emote?: 'wave' | 'dance' | 'sit' | null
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
  const amp = useRef(0)
  const phase = useRef(0)
  const wv = useRef(0)
  const dn = useRef(0)
  const st = useRef(0)
  const clock = useRef(0)

  useFrame((_, delta) => {
    if (paused) return
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const k = 1 - Math.exp(-8 * dt)
    wv.current += ((emote === 'wave' ? 1 : 0) - wv.current) * k
    dn.current += ((emote === 'dance' ? 1 : 0) - dn.current) * k
    st.current += ((emote === 'sit' ? 1 : 0) - st.current) * k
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

    const dz = Math.sin(t * 6)
    const dx = Math.sin(t * 3)
    if (legL.current) {
      legL.current.rotation.x = s * 0.6 * a * (1 - es) - 1.4 * es
      legL.current.rotation.z = -0.1 * es
    }
    if (legR.current) {
      legR.current.rotation.x = -s * 0.6 * a * (1 - es) - 1.4 * es
      legR.current.rotation.z = 0.1 * es
    }
    if (armL.current) {
      armL.current.rotation.x = -s * 0.7 * a + Math.sin(t * 1.4) * 0.05 * idle + dz * 0.5 * ed
      armL.current.rotation.z = -(1.3 + dx * 0.5) * ed - 0.2 * es
    }
    if (armR.current) {
      armR.current.rotation.x = s * 0.7 * a * (1 - ew) - Math.sin(t * 1.4) * 0.05 * idle * (1 - ew) - dz * 0.5 * ed
      armR.current.rotation.z = (2.5 + Math.sin(t * 10) * 0.35) * ew + (1.3 - dx * 0.5) * ed + 0.2 * es
    }
    if (bob.current) {
      bob.current.position.y = Math.abs(s) * 0.03 * a + Math.abs(dz) * 0.08 * ed - 0.28 * es
      bob.current.rotation.z = s * 0.025 * a + dx * 0.12 * ed
      bob.current.rotation.y = dx * 0.25 * ed
    }
    if (head.current) head.current.rotation.y += ((lookRef?.current ?? 0) - head.current.rotation.y) * k
    if (torso.current) {
      const breath = Math.sin(t * 2.2) * 0.012 * idle
      torso.current.scale.set(1 + breath * 0.5, 1 + breath, 1 + breath * 0.5)
    }
  })

  const showBeanie = hatStyle === 'beanie' || hatStyle === 'bobble'

  return (
    <group scale={scale}>
      <group ref={bob}>
        {/* torso (coat) */}
        <mesh ref={torso} castShadow position={[0, 0.66, 0]} material={pencil(coat)}>
          <capsuleGeometry args={[0.28, 0.16, 6, 12]} />
        </mesh>

        {/* scarf wrapped at the neck, with a dangling tail */}
        <mesh castShadow position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]} material={pencil(scarf)}>
          <torusGeometry args={[0.25, 0.075, 10, 22]} />
        </mesh>
        <mesh castShadow position={[0.07, 0.66, 0.27]} rotation={[-0.12, 0, 0]} material={pencil(scarf)}>
          <capsuleGeometry args={[0.07, 0.26, 4, 8]} />
        </mesh>
        <mesh castShadow position={[-0.03, 0.7, 0.28]} rotation={[-0.2, 0, 0.12]} material={pencil(scarf)}>
          <capsuleGeometry args={[0.06, 0.18, 4, 8]} />
        </mesh>

        {/* legs: hip pivots, stubby boots */}
        <group ref={legL} position={[-0.13, 0.33, 0]}>
          <mesh castShadow position={[0, -0.15, 0]} material={pencil(P.iron)}>
            <capsuleGeometry args={[0.11, 0.06, 4, 10]} />
          </mesh>
          <mesh castShadow position={[0, -0.25, 0.03]} scale={[1, 0.6, 1.3]} material={pencil(P.woodDark)}>
            <sphereGeometry args={[0.12, 12, 8]} />
          </mesh>
        </group>
        <group ref={legR} position={[0.13, 0.33, 0]}>
          <mesh castShadow position={[0, -0.15, 0]} material={pencil(P.iron)}>
            <capsuleGeometry args={[0.11, 0.06, 4, 10]} />
          </mesh>
          <mesh castShadow position={[0, -0.25, 0.03]} scale={[1, 0.6, 1.3]} material={pencil(P.woodDark)}>
            <sphereGeometry args={[0.12, 12, 8]} />
          </mesh>
        </group>

        {/* arms: shoulder pivots, mitten hands */}
        <group ref={armL} position={[-0.34, 0.9, 0]}>
          <mesh castShadow position={[0, -0.135, 0]} material={pencil(coat)}>
            <capsuleGeometry args={[0.085, 0.1, 4, 8]} />
          </mesh>
          <mesh castShadow position={[0, -0.29, 0]} material={pencil(hat)}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
        </group>
        <group ref={armR} position={[0.34, 0.9, 0]}>
          <mesh castShadow position={[0, -0.135, 0]} material={pencil(coat)}>
            <capsuleGeometry args={[0.085, 0.1, 4, 8]} />
          </mesh>
          <mesh castShadow position={[0, -0.29, 0]} material={pencil(hat)}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
        </group>

        {/* head */}
        <group ref={head} position={[0, 1.08, 0]}>
          <mesh castShadow material={pencil(skin)}>
            <sphereGeometry args={[0.28, 20, 14]} />
          </mesh>
          <mesh position={[0, 0.01, 0]} material={pencil(hair)}>
            <sphereGeometry args={[0.292, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          </mesh>
          <mesh position={[-0.1, 0.02, 0.255]} material={pencil(P.iron)}>
            <sphereGeometry args={[0.038, 8, 6]} />
          </mesh>
          <mesh position={[0.1, 0.02, 0.255]} material={pencil(P.iron)}>
            <sphereGeometry args={[0.038, 8, 6]} />
          </mesh>
          <mesh position={[-0.16, -0.05, 0.215]} scale={[1, 0.7, 0.5]} material={pencil(P.pink)}>
            <sphereGeometry args={[0.055, 8, 6]} />
          </mesh>
          <mesh position={[0.16, -0.05, 0.215]} scale={[1, 0.7, 0.5]} material={pencil(P.pink)}>
            <sphereGeometry args={[0.055, 8, 6]} />
          </mesh>

          {/* hats */}
          {showBeanie && (
            <group>
              <mesh castShadow position={[0, 0.14, 0]} material={pencil(hat)}>
                <cylinderGeometry args={[0.3, 0.31, 0.14, 16]} />
              </mesh>
              <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} material={pencil(P.cream)}>
                <torusGeometry args={[0.305, 0.022, 6, 20]} />
              </mesh>
              <mesh castShadow position={[0, 0.2, 0]} scale={[1, 0.85, 1]} material={pencil(hat)}>
                <sphereGeometry args={[0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
            </group>
          )}
          {hatStyle === 'bobble' && (
            <mesh castShadow position={[0, 0.5, 0]} material={pencil(P.snow)}>
              <sphereGeometry args={[0.1, 10, 8]} />
            </mesh>
          )}
          {hatStyle === 'santa' && (
            <group>
              <mesh castShadow position={[0, 0.12, 0]} material={pencil(P.snow)}>
                <cylinderGeometry args={[0.31, 0.31, 0.12, 16]} />
              </mesh>
              <mesh castShadow position={[0, 0.34, 0]} rotation={[0, 0, 0.4]} material={pencil(hat)}>
                <coneGeometry args={[0.29, 0.5, 14]} />
              </mesh>
              <mesh castShadow position={[-0.097, 0.58, 0]} material={pencil(P.snow)}>
                <sphereGeometry args={[0.09, 10, 8]} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  )
}
