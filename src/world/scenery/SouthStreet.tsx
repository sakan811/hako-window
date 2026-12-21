import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, rng, xf } from './util'

const S = LAYOUT.south
const BV = S.boulevard
const ST = S.street
const HEDGE_H = 0.55
const HEDGE_W = 0.7
const PIER_H = 1.0
const COLLIDE_STEP = 1
const STREET_W = ST.kerbX * 2
const STREET_LEN = ST.maxZ - ST.minZ
const FENCE_R = 0.3
const FENCE_STEP = 0.8
/** the old fence stands at x +-40.5; the walkable area ends at +-40 */
const FENCE_HALF = 40

// flat strips sit 50 mm (links), 24 mm (boulevard), 30 mm (street) above the grass; the street and boulevard do not overlap (the coplanar audit checks)
const Y_LINK = 0.05
const Y_BLVD = 0.024
const Y_STREET = 0.03
const Y_RUNNER = 0.042

const SIDES = [-1, 1] as const

/** Openings in the old fence (and so the links across the pine row): the two south gates and the two hall-flank gaps. */
const OPENINGS: readonly number[] = [...LAYOUT.gates.filter((g) => g.id.startsWith('south')).map((g) => g.x), ...S.fenceGaps]

/** x intervals of solid hedge along the boulevard's south side (the Prague / Vienna lanes and the main street are open). */
function boulevardSpans(): Array<[number, number]> {
  const cuts: Array<[number, number]> = [...BV.gaps.map(([a, b]) => [a, b] as [number, number]), [-ST.kerbX, ST.kerbX]]
  cuts.sort((p, q) => p[0] - q[0])
  const out: Array<[number, number]> = []
  let from = BV.minX
  for (const [a, b] of cuts) {
    if (a > from) out.push([from, a])
    from = b
  }
  if (BV.maxX > from) out.push([from, BV.maxX])
  return out
}
/** z intervals of solid kerb along the main street: every stretch between the side openings. */
function kerbSpans(): Array<[number, number]> {
  const gaps = [...ST.gaps].map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as const).sort((p, q) => p[0] - q[0])
  const out: Array<[number, number]> = []
  let from = ST.minZ
  for (const [g0, g1] of gaps) {
    if (g0 > from) out.push([from, g0])
    from = g1
  }
  if (ST.maxZ > from) out.push([from, ST.maxZ])
  return out
}
const B_SPANS = boulevardSpans()
/** x intervals of the boulevard's north hedge: solid everywhere except at the gates and hall-flank openings of the old fence it hides. */
const N_SPANS: Array<[number, number]> = (() => {
  const cuts = [...OPENINGS].sort((a, b) => a - b)
  const out: Array<[number, number]> = []
  let from = BV.minX
  for (const o of cuts) {
    out.push([from, o - 1.6])
    from = o + 1.6
  }
  out.push([from, BV.maxX])
  return out
})()
const NORTH_HEDGE_Z = BV.z - BV.width / 2 - 0.35
const K_SPANS = kerbSpans()

/**
 * The way south: the cobbled boulevard behind the old south fence (joined to the gates and the two hall-flank openings by short
 * links through the pine row), its hedge on the south side with the Prague and Vienna lanes, and the main street along the
 * hallway axis with its kerbs, side openings, piers, lanterns and closing hedge. Also the collider chain that keeps the old
 * south fence a fence (it stopped being the edge of the walkable area when the South sections were added).
 */
export function SouthStreet() {
  const parts = useMemo(() => {
    const r = rng(67)
    const bulbMs: THREE.Matrix4[] = []
    const pierMs: THREE.Matrix4[] = []
    const pierCapMs: THREE.Matrix4[] = []
    const lanternMs: THREE.Matrix4[] = []
    const colliders: Array<{ x: number; z: number; r: number }> = []

    // boulevard hedge (runs along x at z = ST.minZ)
    for (const [x0, x1] of B_SPANS) {
      const n = Math.max(1, Math.round((x1 - x0) / 0.55))
      for (let i = 0; i <= n; i++) bulbMs.push(xf(x0 + ((x1 - x0) * i) / n, HEDGE_H + 0.1, ST.minZ - 0.3))
      const c = Math.max(1, Math.round((x1 - x0) / COLLIDE_STEP))
      for (let i = 0; i <= c; i++) {
        const cx = x0 + ((x1 - x0) * i) / c
        if (Math.abs(Math.abs(cx) - ST.kerbX) < 0.01) continue // the street kerb's first circle stands there
        colliders.push({ x: cx, z: ST.minZ, r: 0.5 })
      }
      for (const px of [x0, x1]) {
        if (Math.abs(px) < ST.kerbX + 0.01 || px <= BV.minX + 0.01 || px >= BV.maxX - 0.01) continue
        pierMs.push(xf(px, PIER_H / 2, ST.minZ))
        pierCapMs.push(xf(px, PIER_H + 0.04, ST.minZ))
        lanternMs.push(xf(px, PIER_H + 0.25, ST.minZ))
      }
    }
    // north hedge, in front of the old fence and the pine row
    for (const [x0, x1] of N_SPANS) {
      const c = Math.max(1, Math.round((x1 - x0) / COLLIDE_STEP))
      for (let i = 0; i <= c; i++) colliders.push({ x: x0 + ((x1 - x0) * i) / c, z: NORTH_HEDGE_Z, r: 0.5 })
      for (const px of [x0, x1]) {
        if (px <= BV.minX + 0.01 || px >= BV.maxX - 0.01) continue
        pierMs.push(xf(px, PIER_H / 2, NORTH_HEDGE_Z))
        pierCapMs.push(xf(px, PIER_H + 0.04, NORTH_HEDGE_Z))
        lanternMs.push(xf(px, PIER_H + 0.25, NORTH_HEDGE_Z))
      }
    }
    // main street kerbs (run along z at x = +-kerbX)
    for (const side of SIDES) {
      const x = side * ST.kerbX
      for (const [z0, z1] of K_SPANS) {
        const n = Math.round((z1 - z0) / 0.55)
        for (let i = 0; i <= n; i++) bulbMs.push(xf(x - side * 0.05, HEDGE_H + 0.1, z0 + ((z1 - z0) * i) / n))
        const c = Math.max(1, Math.round((z1 - z0) / COLLIDE_STEP))
        for (let i = 0; i <= c; i++) colliders.push({ x, z: z0 + ((z1 - z0) * i) / c, r: 0.5 })
        for (const pz of [z0, z1]) {
          pierMs.push(xf(x, PIER_H / 2, pz))
          pierCapMs.push(xf(x, PIER_H + 0.04, pz))
          lanternMs.push(xf(x, PIER_H + 0.25, pz))
        }
      }
    }
    // the closing hedge across the south end of the street
    const capN = Math.round(STREET_W / COLLIDE_STEP)
    for (let i = 1; i < capN; i++) colliders.push({ x: -ST.kerbX + (STREET_W * i) / capN, z: ST.maxZ, r: 0.5 })
    const capBulbN = Math.round(STREET_W / 0.55)
    for (let i = 0; i <= capBulbN; i++) bulbMs.push(xf(-ST.kerbX + (STREET_W * i) / capBulbN, HEDGE_H + 0.1, ST.maxZ - 0.3))

    // the old south fence: a chain of small circles, open at the gates and hall flanks
    for (let x = -FENCE_HALF; x <= FENCE_HALF + 0.01; x += FENCE_STEP) {
      if (OPENINGS.some((o) => Math.abs(x - o) < 1.6)) continue
      colliders.push({ x, z: S.oldFenceZ, r: FENCE_R })
    }

    // tile bands across the street runner
    const bandMs: THREE.Matrix4[] = []
    for (let z = ST.minZ + 1.5; z < ST.maxZ - 0.5; z += 3) bandMs.push(xf(0, Y_RUNNER, z))

    // cobbles over the boulevard, the links and the street
    const cobbleMs: THREE.Matrix4[] = []
    const scatter = (x0: number, z0: number, w: number, d: number, n: number) => {
      for (let k = 0; k < n; k++) cobbleMs.push(xf(x0 + (r() - 0.5) * w, 0.03, z0 + (r() - 0.5) * d, { ry: r() * Math.PI, sx: 0.7 + r() * 0.5, sz: 0.7 + r() * 0.4 }))
    }
    scatter((BV.minX + BV.maxX) / 2, BV.z, BV.maxX - BV.minX - 0.4, BV.width - 0.4, Math.round((BV.maxX - BV.minX) * BV.width * 1.5))
    for (const o of OPENINGS) scatter(o, 41.9, 2.4, 3.2, 14)

    return {
      bulbs: instanced(new THREE.SphereGeometry(0.05, 6, 4), glow(P.warmLight, 2.4), bulbMs),
      piers: instanced(new THREE.BoxGeometry(0.62, PIER_H, 0.62), pencil(P.stone), pierMs),
      pierCaps: instanced(new THREE.BoxGeometry(0.76, 0.08, 0.76), pencil(P.stoneShade), pierCapMs),
      lanterns: instanced(new THREE.BoxGeometry(0.3, 0.34, 0.3), glow(P.warmLight, 2.2), lanternMs),
      bands: instanced(new THREE.BoxGeometry(STREET_W - 1.1, 0.02, 0.16), pencil(P.pathDark), bandMs),
      cobbles: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), cobbleMs),
      colliders,
    }
  }, [])

  const geos = useMemo(
    () => ({
      boulevard: new THREE.PlaneGeometry(BV.maxX - BV.minX, BV.width),
      link: new THREE.PlaneGeometry(2.8, 3.3),
      streetPlane: new THREE.PlaneGeometry(STREET_W, STREET_LEN),
      runner: new THREE.PlaneGeometry(2.4, STREET_LEN),
      bHedges: B_SPANS.map(([x0, x1]) => ({
        x: (x0 + x1) / 2,
        hedge: new THREE.BoxGeometry(x1 - x0, HEDGE_H, HEDGE_W),
        snow: new THREE.BoxGeometry(x1 - x0 - 0.1, 0.08, HEDGE_W - 0.12),
      })),
      nHedges: N_SPANS.map(([x0, x1]) => ({
        x: (x0 + x1) / 2,
        hedge: new THREE.BoxGeometry(x1 - x0, HEDGE_H, HEDGE_W),
        snow: new THREE.BoxGeometry(x1 - x0 - 0.1, 0.08, HEDGE_W - 0.12),
      })),
      kHedges: K_SPANS.map(([z0, z1]) => ({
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
      {/* boulevard, the links through the old fence, main street with its cobble runner and tile bands */}
      <mesh geometry={geos.boulevard} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[(BV.minX + BV.maxX) / 2, Y_BLVD, BV.z]} receiveShadow />
      {OPENINGS.map((x) => (
        <mesh key={x} geometry={geos.link} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[x, Y_LINK, 41.9]} receiveShadow />
      ))}
      <mesh geometry={geos.streetPlane} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_STREET, (ST.minZ + ST.maxZ) / 2]} receiveShadow />
      <mesh geometry={geos.runner} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_RUNNER - 0.002, (ST.minZ + ST.maxZ) / 2]} receiveShadow />
      <primitive object={parts.bands} />
      <primitive object={parts.cobbles} />

      {/* hedges: along the boulevard's south side (with the lane openings) and down both street kerbs */}
      {geos.bHedges.map((h, i) => (
        <group key={i} position={[h.x, 0, ST.minZ]}>
          <mesh geometry={h.hedge} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
          <mesh geometry={h.snow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
        </group>
      ))}
      {geos.nHedges.map((h, i) => (
        <group key={`n${i}`} position={[h.x, 0, NORTH_HEDGE_Z]}>
          <mesh geometry={h.hedge} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
          <mesh geometry={h.snow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
        </group>
      ))}
      {SIDES.flatMap((side) =>
        geos.kHedges.map((h, i) => (
          <group key={`${side}${i}`} position={[side * ST.kerbX, 0, h.z]}>
            <mesh geometry={h.hedge} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
            <mesh geometry={h.snow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
          </group>
        )),
      )}
      <group position={[0, 0, ST.maxZ]}>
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
