import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, xf } from './util'

const STREET = LAYOUT.strasbourg.street
const { kerbX, minZ: STREET_MIN, maxZ: STREET_MAX } = STREET
const HEDGE_H = 0.55
const HEDGE_W = 0.7
const PIER_H = 1.0
const COLLIDE_STEP = 1
const STREET_W = kerbX * 2
const STREET_LEN = STREET_MAX - STREET_MIN

// above the lane strips (18 mm) and the snow deck, runner over street; all >= 10 mm apart
const Y_STREET = 0.026
const Y_RUNNER = 0.038

/** z intervals of solid kerb along the main street: every stretch between the side openings (ascending z). */
function kerbSpans(): Array<[number, number]> {
  const gaps = [...STREET.gaps].map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as const).sort((p, q) => p[0] - q[0])
  const out: Array<[number, number]> = []
  let from = STREET_MIN
  for (const [g0, g1] of gaps) {
    if (g0 > from) out.push([from, g0])
    from = g1
  }
  if (STREET_MAX > from) out.push([from, STREET_MAX])
  return out
}
const SPANS = kerbSpans()
const SIDES = [-1, 1] as const

/**
 * The north end of the main street, shared by the Strasbourg and Nuremberg sections (each mounts its own copy): the paved
 * street with its cobble runner, hedge kerbs with side openings, piers, lanterns and the closing hedge.
 */
export function NorthStreet() {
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
        // piers at both ends of each span, except at the promenade end where the promenade's own piers stand
        for (const pz of [z0, z1]) {
          if (pz >= STREET_MAX - 0.01) continue
          pierMs.push(xf(x, PIER_H / 2, pz))
          pierCapMs.push(xf(x, PIER_H + 0.04, pz))
          lanternMs.push(xf(x, PIER_H + 0.25, pz))
        }
      }
    }
    // the closing hedge across the north end of the street
    const capN = Math.round(STREET_W / COLLIDE_STEP)
    for (let i = 1; i < capN; i++) colliders.push({ x: -kerbX + (STREET_W * i) / capN, z: STREET_MIN, r: 0.5 })
    const capBulbN = Math.round(STREET_W / 0.55)
    for (let i = 0; i <= capBulbN; i++) bulbMs.push(xf(-kerbX + (STREET_W * i) / capBulbN, HEDGE_H + 0.1, STREET_MIN + 0.3))

    // floor tile bands across the street runner
    const bandMs: THREE.Matrix4[] = []
    for (let z = STREET_MAX - 1.5; z > STREET_MIN + 0.5; z -= 3) bandMs.push(xf(0, Y_RUNNER, z))

    return {
      bulbs: instanced(new THREE.SphereGeometry(0.05, 6, 4), glow(P.warmLight, 2.4), bulbMs),
      piers: instanced(new THREE.BoxGeometry(0.62, PIER_H, 0.62), pencil(P.stone), pierMs),
      pierCaps: instanced(new THREE.BoxGeometry(0.76, 0.08, 0.76), pencil(P.stoneShade), pierCapMs),
      lanterns: instanced(new THREE.BoxGeometry(0.3, 0.34, 0.3), glow(P.warmLight, 2.2), lanternMs),
      bands: instanced(new THREE.BoxGeometry(STREET_W - 1.1, 0.02, 0.16), pencil(P.pathDark), bandMs),
      colliders,
    }
  }, [])

  const geos = useMemo(
    () => ({
      streetPlane: new THREE.PlaneGeometry(STREET_W, STREET_LEN),
      runner: new THREE.PlaneGeometry(2.4, STREET_LEN),
      hedges: SPANS.map(([z0, z1]) => ({
        z: (z0 + z1) / 2,
        hedge: new THREE.BoxGeometry(HEDGE_W, HEDGE_H, z1 - z0),
        snow: new THREE.BoxGeometry(HEDGE_W - 0.12, 0.08, z1 - z0 - 0.1),
      })),
      cap: new THREE.BoxGeometry(STREET_W, HEDGE_H, HEDGE_W),
      capSnow: new THREE.BoxGeometry(STREET_W - 0.1, 0.08, HEDGE_W - 0.12),
    }),
    [],
  )

  return (
    <group>
      <mesh geometry={geos.streetPlane} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_STREET, (STREET_MIN + STREET_MAX) / 2]} receiveShadow />
      <mesh geometry={geos.runner} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_RUNNER - 0.002, (STREET_MIN + STREET_MAX) / 2]} receiveShadow />
      <primitive object={parts.bands} />

      {/* the main street's hedge kerbs, openings, piers and lanterns */}
      {SIDES.flatMap((side) =>
        geos.hedges.map((h, i) => (
          <group key={`${side}${i}`} position={[side * kerbX, 0, h.z]}>
            <mesh geometry={h.hedge} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
            <mesh geometry={h.snow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
          </group>
        )),
      )}
      <group position={[0, 0, STREET_MIN]}>
        <mesh geometry={geos.cap} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
        <mesh geometry={geos.capSnow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
      </group>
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
