import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import type { HeldItem } from '../sim/types'

// Shared geometries (unit sized, scaled per mesh). Origin of every model is its base, standing on y = 0.
const box = new BoxGeometry(1, 1, 1)
const ball = new SphereGeometry(1, 12, 9)
const tube = new CylinderGeometry(1, 1, 1, 12)
const cup = new CylinderGeometry(1, 0.78, 1, 12)
const bowl = new SphereGeometry(1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) // open dome facing up

/** Distance from a model's base up to where the hand closes around it (the Character offsets the model by this). */
// oxlint-disable-next-line react/only-export-components
export const GRIP: Record<HeldItem, number> = {
  cup: 0.07, skewer: 0.14, bun: 0.05, bag: 0.1, letter: 0, mitten: 0.05, gift: 0.1, snowball: 0.1,
  crate: 0.12, guitar: 0.3, broom: 0.55, ladle: 0.3, songbook: 0.1,
}

/** Items that sit on the torso and are carried with both arms (the Character poses the arms for them). */
// oxlint-disable-next-line react/only-export-components
export const TWO_HANDED: readonly HeldItem[] = ['crate', 'guitar']

/** Half thickness of an item lying flat on the ground (so it rests on y = 0 when `lying`). */
const LIE: Record<HeldItem, number> = {
  cup: 0.075, skewer: 0.06, bun: 0.085, bag: 0.07, letter: 0.01, mitten: 0.03, gift: 0.11, snowball: 0.12,
  crate: 0.15, guitar: 0.05, broom: 0.09, ladle: 0.08, songbook: 0.025,
}

type Props = { item: HeldItem; lying?: boolean }

function Body({ item }: { item: HeldItem }) {
  switch (item) {
    case 'cup':
      return (
        <>
          <mesh position={[0, 0.085, 0]} scale={[0.075, 0.17, 0.075]} material={pencil(P.cream)} geometry={cup} />
          <mesh position={[0, 0.085, 0]} scale={[0.079, 0.06, 0.079]} material={pencil(P.tangerine)} geometry={cup} />
          {/* the drink: a steam-pale top with a wisp */}
          <mesh position={[0, 0.172, 0]} scale={[0.07, 0.014, 0.07]} material={pencil(P.coolLight)} geometry={tube} />
          <mesh position={[0, 0.235, 0]} scale={[0.04, 0.05, 0.04]} material={pencil(P.coolLight)} geometry={ball} />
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
  }
}

/**
 * One small readable model per item, exaggerated a little so it reads from a distance. Origin at the base, upright;
 * `lying` lays long items flat so the same model can rest on the ground (dropped objects). Held items are offset by
 * `GRIP[item]` by the Character; two-handed ones (`TWO_HANDED`) are placed on the torso.
 */
export function HeldItemModel({ item, lying = false }: Props) {
  if (!lying) return <Body item={item} />
  const long = item === 'skewer' || item === 'guitar' || item === 'broom' || item === 'ladle'
  if (!long) return (
    <group rotation={[0, 0.4, 0]}>
      <Body item={item} />
    </group>
  )
  return (
    <group position={[0, LIE[item], 0]} rotation={[-Math.PI / 2, 0, 0.4]}>
      <Body item={item} />
    </group>
  )
}
