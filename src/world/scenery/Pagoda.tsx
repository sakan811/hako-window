import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from './util'

const TIERS = 5
const TIER_H = 1.9
const BASE_Y = 0.9 // top of the stone platform
const BASE_SIZE = 4.6
const TAPER = 0.55 // each tier is this much narrower
const EAVE = 1.0 // roof overhang beyond the wall
const ROOF_H = 0.85

const sizeOf = (i: number) => BASE_SIZE - i * TAPER
const tierY = (i: number) => BASE_Y + i * (TIER_H + ROOF_H * 0.45)

/** Five-storey pagoda on a stone platform: a lit, distant backdrop on the far bank. No colliders. */
export function Pagoda() {
  const { x, z } = LAYOUT.pagoda
  const roofGeos = useMemo(
    () => Array.from({ length: TIERS }, (_, i) => new THREE.ConeGeometry(((sizeOf(i) + EAVE * 2) / 2) * Math.SQRT2, ROOF_H, 4)),
    [],
  )
  const snowGeos = useMemo(
    () => Array.from({ length: TIERS }, (_, i) => new THREE.ConeGeometry(((sizeOf(i) + EAVE * 2) / 2) * Math.SQRT2 * 0.6, ROOF_H * 0.5, 4)),
    [],
  )
  const windows = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    for (let i = 0; i < TIERS; i++) {
      const half = sizeOf(i) / 2
      for (const [dx, dz, ry] of [
        [half + 0.02, 0, 0],
        [-half - 0.02, 0, 0],
        [0, half + 0.02, Math.PI / 2],
        [0, -half - 0.02, Math.PI / 2],
      ] as const) {
        ms.push(xf(dx, tierY(i) + TIER_H / 2, dz, { ry }))
      }
    }
    return instanced(new THREE.BoxGeometry(0.06, 0.95, 0.9), glow(P.warmLight, 2.2), ms)
  }, [])

  const cornerPosts = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    for (let i = 0; i < TIERS; i++) {
      const hs = sizeOf(i) * 0.5
      const y = tierY(i) + TIER_H / 2
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          ms.push(xf(sx * hs, y, sz * hs))
        }
      }
    }
    return instanced(new THREE.BoxGeometry(0.2, TIER_H, 0.2), pencil(P.vermilion), ms)
  }, [])

  const topY = tierY(TIERS - 1) + TIER_H + ROOF_H * 0.45

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.45, 0]} material={pencil(P.stoneShade)} receiveShadow>
        <boxGeometry args={[7.4, 0.9, 7.4]} />
      </mesh>
      {Array.from({ length: TIERS }, (_, i) => {
        const s = sizeOf(i)
        return (
          <group key={i}>
            <mesh material={pencil(P.cream)} position={[0, tierY(i) + TIER_H / 2, 0]} castShadow>
              <boxGeometry args={[s, TIER_H, s]} />
            </mesh>
            <mesh geometry={roofGeos[i]} material={pencil(P.roof)} position={[0, tierY(i) + TIER_H + ROOF_H / 2 - 0.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
            <mesh geometry={snowGeos[i]} material={pencil(P.snow, { kind: 'snow' })} position={[0, tierY(i) + TIER_H + ROOF_H * 0.62, 0]} rotation={[0, Math.PI / 4, 0]} />
          </group>
        )
      })}
      <primitive object={cornerPosts} />
      <primitive object={windows} />
      {/* sōrin: the spire with its stacked golden rings */}
      <mesh material={pencil(P.iron)} position={[0, topY + 1.2, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 2.4, 6]} />
      </mesh>
      {[0.5, 0.95, 1.4, 1.85].map((dy) => (
        <mesh key={dy} material={pencil(P.gold)} position={[0, topY + dy, 0]}>
          <cylinderGeometry args={[0.3 - dy * 0.08, 0.3 - dy * 0.08, 0.07, 10]} />
        </mesh>
      ))}
      <mesh material={glow(P.goldLight, 2)} position={[0, topY + 2.5, 0]}>
        <sphereGeometry args={[0.14, 8, 6]} />
      </mesh>
    </group>
  )
}
