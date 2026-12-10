import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'
import type { Mesh } from 'three'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import type { HeldItem } from '../sim/types'

/** All held-prop kinds rendered here (widened so new kinds compile cleanly before/after sim/types updates). */
export type HeldKind = HeldItem | 'cup' | 'snack' | 'omikuji' | 'lantern'

// Shared geometries (unit sized, scaled per mesh). Origin of every model is its base, standing on y = 0.
const box = new BoxGeometry(1, 1, 1)
const ball = new SphereGeometry(1, 12, 9)
const tube = new CylinderGeometry(1, 1, 1, 12)
const cup = new CylinderGeometry(1, 0.78, 1, 12)
const pouch = new CylinderGeometry(1, 0.48, 1, 10)
const bowl = new SphereGeometry(1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) // open dome facing up

/** Distance from a model's base up to where the hand closes around it (the Character offsets the model by this). */
// oxlint-disable-next-line react/only-export-components
export const GRIP: Record<string, number> = {
  cup: 0.07, skewer: 0.14, bun: 0.05, bag: 0.1, letter: 0, mitten: 0.05, gift: 0.1, snowball: 0.1,
  crate: 0.12, guitar: 0.3, broom: 0.55, ladle: 0.3, songbook: 0.1,
  snack: 0.08, omikuji: 0.04, lantern: 0.27,
}

/** Items that sit on the torso and are carried with both arms (the Character poses the arms for them). */
// oxlint-disable-next-line react/only-export-components
export const TWO_HANDED: readonly string[] = ['crate', 'guitar']

/** Half thickness of an item lying flat on the ground (so it rests on y = 0 when `lying`). */
const LIE: Record<string, number> = {
  cup: 0.075, skewer: 0.06, bun: 0.085, bag: 0.07, letter: 0.01, mitten: 0.03, gift: 0.11, snowball: 0.12,
  crate: 0.15, guitar: 0.05, broom: 0.09, ladle: 0.08, songbook: 0.025,
  snack: 0.07, omikuji: 0.01, lantern: 0.08,
}

type Props = { item: HeldKind | (string & {}); lying?: boolean; paused?: boolean }

/** Tiny rising steam wisps over a hot drink cup; calms down under prefers-reduced-motion. */
function CupSteam({ paused = false }: { paused?: boolean }) {
  const a = useRef<Mesh>(null)
  const b = useRef<Mesh>(null)
  const t = useRef(-1)

  useFrame((_, delta) => {
    if (paused) return
    if (t.current < 0) t.current = Math.random() * 10
    if (motion.reduced) {
      if (a.current) {
        a.current.position.set(0, 0.225, 0)
        a.current.scale.set(0.028, 0.034, 0.028)
      }
      if (b.current) {
        b.current.position.set(0.01, 0.27, 0)
        b.current.scale.set(0.02, 0.024, 0.02)
      }
      return
    }
    t.current += Math.min(delta, 0.05) * 0.65
    const pa = t.current % 1
    const pb = (t.current + 0.5) % 1
    if (a.current) {
      const sa = Math.sin(pa * Math.PI) * 0.034
      a.current.position.set(Math.sin(pa * Math.PI * 2) * 0.015, 0.19 + pa * 0.135, Math.cos(pa * Math.PI * 2) * 0.01)
      a.current.scale.set(sa, sa * 1.25, sa)
    }
    if (b.current) {
      const sb = Math.sin(pb * Math.PI) * 0.03
      b.current.position.set(-Math.sin(pb * Math.PI * 2) * 0.014, 0.19 + pb * 0.135, -Math.cos(pb * Math.PI * 2) * 0.01)
      b.current.scale.set(sb, sb * 1.25, sb)
    }
  })

  return (
    <>
      <mesh ref={a} position={[0, 0.225, 0]} scale={[0.028, 0.034, 0.028]} material={pencil(P.beige)} geometry={ball} />
      <mesh ref={b} position={[0.01, 0.27, 0]} scale={[0.02, 0.024, 0.02]} material={pencil(P.beige)} geometry={ball} />
    </>
  )
}

function Body({ item, lying, paused }: { item: string; lying: boolean; paused: boolean }) {
  switch (item) {
    case 'cup':
      return (
        <>
          <mesh position={[0, 0.085, 0]} scale={[0.075, 0.17, 0.075]} material={pencil(P.beige)} geometry={cup} />
          <mesh position={[0, 0.085, 0]} scale={[0.08, 0.06, 0.08]} material={pencil(P.clay)} geometry={cup} />
          {/* hot drink surface + animated rising steam wisp */}
          <mesh position={[0, 0.172, 0]} scale={[0.068, 0.014, 0.068]} material={pencil(P.cocoa)} geometry={tube} />
          {!lying && <CupSteam paused={paused} />}
        </>
      )
    case 'snack':
      return (
        <>
          {/* kraft paper cone/pouch with pale paper cuff and roasted chestnuts / golden imagawayaki peeking out */}
          <mesh position={[0, 0.095, 0]} scale={[0.08, 0.19, 0.065]} material={pencil(P.kraft, { kind: 'paper' })} geometry={pouch} />
          <mesh position={[0, 0.175, 0]} scale={[0.084, 0.045, 0.068]} material={pencil(P.beige, { kind: 'paper' })} geometry={pouch} />
          <mesh position={[-0.025, 0.21, 0.01]} scale={[0.042, 0.036, 0.042]} material={pencil(P.clay)} geometry={ball} />
          <mesh position={[0.028, 0.215, -0.008]} scale={[0.04, 0.035, 0.04]} material={pencil(P.cocoa)} geometry={ball} />
          <mesh position={[0, 0.23, 0.015]} scale={[0.046, 0.034, 0.038]} material={pencil(P.gold)} geometry={ball} />
        </>
      )
    case 'omikuji':
      return (
        <>
          {/* crisp folded cream fortune slip with vermilion-style clay seal mark */}
          <mesh position={[0, 0.1, 0]} scale={[0.085, 0.19, 0.014]} material={pencil(P.beige, { kind: 'paper' })} geometry={box} />
          <mesh position={[0, 0.185, 0.004]} scale={[0.085, 0.024, 0.016]} material={pencil(P.cream, { kind: 'paper' })} geometry={box} />
          <mesh position={[0, 0.13, 0.009]} scale={[0.028, 0.028, 0.006]} material={pencil(P.clay, { kind: 'paper' })} geometry={box} />
          <mesh position={[0, 0.075, 0.009]} scale={[0.012, 0.055, 0.005]} material={pencil(P.iron, { kind: 'paper' })} geometry={box} />
        </>
      )
    case 'lantern':
      return (
        <>
          {/* small warm glowing paper hand lantern with clay-deep frame and top handle */}
          <mesh position={[0, 0.015, 0]} scale={[0.055, 0.022, 0.055]} material={pencil(P.clayDeep)} geometry={tube} />
          <mesh position={[0, 0.105, 0]} scale={[0.078, 0.095, 0.078]} material={glow(P.tangerine, 2.0)} geometry={ball} />
          <mesh position={[0, 0.075, 0]} scale={[0.081, 0.008, 0.081]} material={pencil(P.clayDeep)} geometry={tube} />
          <mesh position={[0, 0.135, 0]} scale={[0.081, 0.008, 0.081]} material={pencil(P.clayDeep)} geometry={tube} />
          <mesh position={[0, 0.2, 0]} scale={[0.055, 0.022, 0.055]} material={pencil(P.clayDeep)} geometry={tube} />
          <mesh position={[0, 0.245, 0]} scale={[0.01, 0.08, 0.01]} material={pencil(P.clayDeep)} geometry={tube} />
          <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.01, 0.065, 0.01]} material={pencil(P.clayDeep)} geometry={tube} />
        </>
      )
    case 'skewer':
      return (
        <>
          <mesh position={[0, 0.3, 0]} scale={[0.013, 0.3, 0.013]} material={pencil(P.kraft)} geometry={tube} />
          <mesh position={[0, 0.4, 0]} scale={0.06} material={pencil(P.pink)} geometry={ball} />
          <mesh position={[0, 0.49, 0]} scale={0.06} material={pencil(P.cream)} geometry={ball} />
          <mesh position={[0, 0.58, 0]} scale={0.06} material={pencil(P.teaGreen)} geometry={ball} />
        </>
      )
    case 'bun':
      return (
        <>
          <mesh position={[0, 0.02, 0]} scale={[0.075, 0.03, 0.075]} material={pencil(P.kraft)} geometry={cup} />
          <mesh position={[0, 0.095, 0]} scale={[0.115, 0.09, 0.115]} material={pencil(P.cream)} geometry={ball} />
          <mesh position={[0, 0.18, 0]} scale={0.03} material={pencil(P.snow)} geometry={ball} />
        </>
      )
    case 'bag':
      return (
        <>
          <mesh position={[0, 0.14, 0]} scale={[0.19, 0.28, 0.12]} material={pencil(P.kraft)} geometry={box} />
          <mesh position={[0, 0.29, 0]} rotation={[0.3, 0, 0]} scale={[0.19, 0.05, 0.03]} material={pencil(P.clayLight)} geometry={box} />
          <mesh position={[0.04, 0.3, 0]} scale={0.055} material={pencil(P.tangerine)} geometry={ball} />
        </>
      )
    case 'letter':
      return (
        <>
          <mesh position={[0, 0.012, 0]} scale={[0.25, 0.014, 0.18]} material={pencil(P.cream)} geometry={box} />
          <mesh position={[0, 0.025, 0.01]} scale={[0.04, 0.012, 0.04]} material={pencil(P.red)} geometry={tube} />
        </>
      )
    case 'mitten':
      return (
        <>
          <mesh position={[0, 0.03, 0]} scale={[0.07, 0.045, 0.045]} material={pencil(P.cream)} geometry={cup} />
          <mesh position={[0, 0.14, 0]} scale={[0.1, 0.12, 0.05]} material={pencil(P.tangerine)} geometry={ball} />
          <mesh position={[0.095, 0.12, 0]} scale={[0.045, 0.06, 0.04]} material={pencil(P.tangerine)} geometry={ball} />
        </>
      )
    case 'gift':
      return (
        <>
          <mesh position={[0, 0.11, 0]} scale={[0.22, 0.22, 0.22]} material={pencil(P.clay)} geometry={box} />
          <mesh position={[0, 0.11, 0]} scale={[0.04, 0.226, 0.226]} material={pencil(P.goldLight)} geometry={box} />
          <mesh position={[0, 0.11, 0]} scale={[0.226, 0.226, 0.04]} material={pencil(P.goldLight)} geometry={box} />
          <mesh position={[0, 0.25, 0]} scale={[0.09, 0.05, 0.05]} material={pencil(P.goldLight)} geometry={ball} />
        </>
      )
    case 'snowball':
      return <mesh position={[0, 0.12, 0]} scale={0.12} material={pencil(P.snow, { kind: 'snow' })} geometry={ball} />
    case 'crate':
      return (
        <>
          <mesh position={[0, 0.13, 0]} scale={[0.42, 0.26, 0.3]} material={pencil(P.wood)} geometry={box} />
          <mesh position={[0, 0.05, 0]} scale={[0.43, 0.04, 0.31]} material={pencil(P.woodDark)} geometry={box} />
          <mesh position={[0, 0.21, 0]} scale={[0.43, 0.04, 0.31]} material={pencil(P.woodDark)} geometry={box} />
          <mesh position={[-0.11, 0.3, 0.02]} scale={0.075} material={pencil(P.carrot)} geometry={ball} />
          <mesh position={[0.05, 0.31, -0.03]} scale={0.075} material={pencil(P.tangerine)} geometry={ball} />
          <mesh position={[0.13, 0.29, 0.05]} scale={0.07} material={pencil(P.gold)} geometry={ball} />
        </>
      )
    case 'guitar':
      return (
        <>
          <mesh position={[0, 0.16, 0]} scale={[0.16, 0.17, 0.05]} material={pencil(P.wood)} geometry={ball} />
          <mesh position={[0, 0.32, 0]} scale={[0.115, 0.13, 0.05]} material={pencil(P.wood)} geometry={ball} />
          <mesh position={[0, 0.2, 0.04]} scale={[0.055, 0.055, 0.02]} material={pencil(P.nightDeep)} geometry={tube} rotation={[Math.PI / 2, 0, 0]} />
          <mesh position={[0, 0.62, 0]} scale={[0.05, 0.45, 0.032]} material={pencil(P.woodDark)} geometry={box} />
          <mesh position={[0, 0.9, 0]} scale={[0.075, 0.1, 0.035]} material={pencil(P.wood)} geometry={box} />
        </>
      )
    case 'broom':
      return (
        <>
          <mesh position={[0, 0.11, 0]} scale={[0.17, 0.22, 0.1]} material={pencil(P.bamboo)} geometry={box} />
          <mesh position={[0, 0.24, 0]} scale={[0.18, 0.035, 0.11]} material={pencil(P.woodDark)} geometry={box} />
          <mesh position={[0, 0.65, 0]} scale={[0.02, 0.8, 0.02]} material={pencil(P.wood)} geometry={tube} />
        </>
      )
    case 'ladle':
      return (
        <>
          <mesh position={[0, 0.02, 0]} scale={0.085} material={pencil(P.iron)} geometry={bowl} />
          <mesh position={[0, 0.27, 0.0]} scale={[0.017, 0.27, 0.017]} material={pencil(P.woodDark)} geometry={tube} />
        </>
      )
    case 'songbook':
      return (
        <>
          <mesh position={[0, 0.13, 0]} scale={[0.2, 0.26, 0.04]} material={pencil(P.clay)} geometry={box} />
          <mesh position={[0.005, 0.13, 0.002]} scale={[0.19, 0.24, 0.046]} material={pencil(P.cream)} geometry={box} />
          <mesh position={[-0.09, 0.13, 0.0]} scale={[0.025, 0.26, 0.05]} material={pencil(P.clayDeep)} geometry={box} />
          <mesh position={[0.05, 0.02, 0.03]} scale={[0.02, 0.1, 0.01]} material={pencil(P.gold)} geometry={box} />
        </>
      )
    default:
      return null
  }
}

/**
 * One small readable model per item, exaggerated a little so it reads from a distance. Origin at the base, upright;
 * `lying` lays long items flat so the same model can rest on the ground (dropped objects). Held items are offset by
 * `GRIP[item]` by the Character; two-handed ones (`TWO_HANDED`) are placed on the torso.
 */
export function HeldItemModel({ item, lying = false, paused = false }: Props) {
  if (!lying) return <Body item={item} lying={false} paused={paused} />
  const long = item === 'skewer' || item === 'guitar' || item === 'broom' || item === 'ladle'
  if (!long) return (
    <group rotation={[0, 0.4, 0]}>
      <Body item={item} lying paused={paused} />
    </group>
  )
  return (
    <group position={[0, LIE[item] ?? 0.05, 0]} rotation={[-Math.PI / 2, 0, 0.4]}>
      <Body item={item} lying paused={paused} />
    </group>
  )
}
