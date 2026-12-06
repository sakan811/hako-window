import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, xf } from './util'

const { halfWidth, minZ, maxZ, kerbX, gaps } = LAYOUT.hallway
const HEDGE_H = 0.55
const HEDGE_W = 0.7
const PIER_H = 1.0
const COLLIDE_STEP = 1
/** Hedge starts just below the riverside walk and stops where the market hall begins. */
const WALL_START = minZ + 0.7

/** z intervals of solid kerb: everything between the walls' ends except the side-lane gaps. */
function wallSpans(): Array<[number, number]> {
  const spans: Array<[number, number]> = []
  let from = WALL_START
  for (const [g0, g1] of gaps) {
    if (g0 > from) spans.push([from, g0])
    from = g1
  }
  if (maxZ > from) spans.push([from, maxZ])
  return spans
}

const SPANS = wallSpans()
const SIDES = [-1, 1] as const

/**
 * The hallway's walls: low snowy hedges along both sides with stone piers and lanterns where they
 * open onto the side lanes, a darker runner down the middle and tile bands across the floor.
 */
export function Hallway() {
  const parts = useMemo(() => {
    const bulbMs: THREE.Matrix4[] = []
    const pierMs: THREE.Matrix4[] = []
    const pierCapMs: THREE.Matrix4[] = []
    const lanternMs: THREE.Matrix4[] = []
    const colliders: Array<{ x: number; z: number; r: number }> = []

    for (const side of SIDES) {
      const x = side * kerbX
      for (const [z0, z1] of SPANS) {
        const n = Math.round((z1 - z0) / 0.55)
        for (let i = 0; i <= n; i++) bulbMs.push(xf(x - side * 0.05, HEDGE_H + 0.1, z0 + ((z1 - z0) * i) / n))
        const c = Math.max(1, Math.round((z1 - z0) / COLLIDE_STEP))
        for (let i = 0; i <= c; i++) colliders.push({ x, z: z0 + ((z1 - z0) * i) / c, r: 0.5 })
        // a pier at each end of the span, except at the walkway ends of the hallway
        for (const pz of [z0, z1]) {
          if (pz <= WALL_START + 0.01 || pz >= maxZ - 0.01) continue
          pierMs.push(xf(x, PIER_H / 2, pz))
          pierCapMs.push(xf(x, PIER_H + 0.04, pz))
          lanternMs.push(xf(x, PIER_H + 0.25, pz))
        }
      }
    }

    // floor tile bands, every 3 m, skipping the plaza and the statue / light-tree discs
    const bandMs: THREE.Matrix4[] = []
    const plazaZ0 = LAYOUT.bigTree.z - LAYOUT.plazaRadius - 0.3
    const plazaZ1 = LAYOUT.bigTree.z + LAYOUT.plazaRadius + 0.3
    for (let z = minZ + 1; z < maxZ; z += 3) {
      if (z > plazaZ0 && z < plazaZ1) continue
      bandMs.push(xf(0, 0.028, z))
    }

    return {
      bulbs: instanced(new THREE.SphereGeometry(0.05, 6, 4), glow(P.warmLight, 2.4), bulbMs),
      piers: instanced(new THREE.BoxGeometry(0.62, PIER_H, 0.62), pencil(P.stone), pierMs),
      pierCaps: instanced(new THREE.BoxGeometry(0.76, 0.08, 0.76), pencil(P.stoneShade), pierCapMs),
      lanterns: instanced(new THREE.BoxGeometry(0.3, 0.34, 0.3), glow(P.warmLight, 2.2), lanternMs),
      bands: instanced(new THREE.BoxGeometry(halfWidth * 2 - 0.5, 0.02, 0.16), pencil(P.pathDark), bandMs),
      colliders,
    }
  }, [])

  const runnerGeo = useMemo(() => new THREE.PlaneGeometry(2.4, maxZ - minZ), [])
  const hedgeGeos = useMemo(
    () =>
      SPANS.map(([z0, z1]) => ({
        z: (z0 + z1) / 2,
        hedge: new THREE.BoxGeometry(HEDGE_W, HEDGE_H, z1 - z0),
        snow: new THREE.BoxGeometry(HEDGE_W - 0.12, 0.08, z1 - z0 - 0.1),
      })),
    [],
  )

  return (
    <group>
      <mesh
        geometry={runnerGeo}
        material={pencil(P.cobble)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.028, (minZ + maxZ) / 2]}
        receiveShadow
      />
      <primitive object={parts.bands} />

      {SIDES.flatMap((side) =>
        hedgeGeos.map((h, i) => (
          <group key={`${side}${i}`} position={[side * kerbX, 0, h.z]}>
            <mesh geometry={h.hedge} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
            <mesh geometry={h.snow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
          </group>
        )),
      )}
      <primitive object={parts.bulbs} />
      <primitive object={parts.piers} />
      <primitive object={parts.pierCaps} />
      <primitive object={parts.lanterns} />

      {parts.colliders.map((c, i) => (
        <Collide key={i} x={c.x} z={c.z} r={c.r} />
      ))}
    </group>
  )
}
