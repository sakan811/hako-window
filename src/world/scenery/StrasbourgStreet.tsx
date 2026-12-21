import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, rng, xf } from './util'

const SB = LAYOUT.strasbourg
const { kerbX, minZ: STREET_MIN, maxZ: STREET_MAX } = SB.street
const HEDGE_H = 0.55
const HEDGE_W = 0.7
const PIER_H = 1.0
const COLLIDE_STEP = 1
const STREET_W = kerbX * 2

// lane strips sit 18 mm above the grass, the street and the square above them, the canal ice on its own; all >= 10 mm apart
const Y_LANE = 0.018
const Y_STREET = 0.026
const Y_RUNNER = 0.038
const Y_ICE = 0.034

/** z intervals of solid kerb along the main street: every stretch between the side openings (ascending z). */
function kerbSpans(): Array<[number, number]> {
  const gaps = [...SB.street.gaps].map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as const).sort((p, q) => p[0] - q[0])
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

function distToLane(px: number, pz: number, l: readonly [number, number, number, number, number]): number {
  const [ax, az, bx, bz] = l
  const dx = bx - ax
  const dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t))
}

/** True where snow scatter should stay off: lanes, the square, the street, houses, the cathedral and the stalls. */
function blocked(x: number, z: number): boolean {
  if (Math.abs(x) < kerbX + 1.2) return true
  if (SB.lanes.some((l) => distToLane(x, z, l) < l[4] / 2 + 0.9)) return true
  if (Math.hypot(x - SB.square.x, z - SB.square.z) < SB.square.r + 2.6) return true
  if (Math.abs(x - SB.canal.x) < 2.6 && z > SB.canal.minZ - 1 && z < SB.canal.maxZ + 1) return true
  const c = SB.cathedral
  if (Math.abs(x - c.x) < c.width / 2 + 1.2 && z < c.z + c.depth / 2 + 3.4) return true
  if (SB.houses.some((h) => Math.hypot(x - h.x, z - h.z) < 4.4)) return true
  if (Math.hypot(x - SB.crib.x, z - SB.crib.z) < 2.6) return true
  if (Math.hypot(x - SB.ovenCart.x, z - SB.ovenCart.z) < 2.6) return true
  return SB.lamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.8)
}

function LaneStrip({ lane }: { lane: readonly [number, number, number, number, number] }) {
  const [ax, az, bx, bz, w] = lane
  const len = Math.hypot(bx - ax, bz - az)
  const yaw = Math.atan2(-(bz - az), bx - ax)
  const geo = useMemo(() => new THREE.PlaneGeometry(len, w), [len, w])
  return (
    <group position={[(ax + bx) / 2, Y_LANE, (az + bz) / 2]} rotation={[0, yaw, 0]}>
      <mesh geometry={geo} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    </group>
  )
}

/**
 * Everything on the ground of the Strasbourg half (and the main street it hangs off): cobbled lanes and square, the frozen
 * canal, snow, plus the street's hedge kerbs with their side openings, piers, lanterns and the closing hedge at its north end.
 */
export function StrasbourgStreet() {
  const { square, canal } = SB
  const streetLen = STREET_MAX - STREET_MIN

  const parts = useMemo(() => {
    const r = rng(41)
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

    // cobbles scattered over the lanes and the square, and a ring of larger setts at the square's rim
    const cobbleMs: THREE.Matrix4[] = []
    for (const [ax, az, bx, bz, w] of SB.lanes) {
      const dx = bx - ax
      const dz = bz - az
      const len = Math.hypot(dx, dz)
      const nx = -dz / len
      const nz = dx / len
      const n = Math.round(len * Math.max(1.5, w * 0.8))
      for (let k = 0; k < n; k++) {
        const t = r()
        const off = (r() - 0.5) * w * 0.9
        cobbleMs.push(xf(ax + dx * t + nx * off, 0.03, az + dz * t + nz * off, { ry: r() * Math.PI, sx: 0.7 + r() * 0.5, sz: 0.7 + r() * 0.4 }))
      }
    }
    const settMs: THREE.Matrix4[] = []
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2
      settMs.push(xf(square.x + Math.cos(a) * (square.r - 0.55), 0.06, square.z + Math.sin(a) * (square.r - 0.55), { ry: Math.atan2(-Math.cos(a), -Math.sin(a)) }))
    }
    for (let i = 0; i < 110; i++) {
      const a = r() * Math.PI * 2
      const d = 3.4 + Math.sqrt(r()) * (square.r - 4.4)
      settMs.push(xf(square.x + Math.cos(a) * d, 0.06, square.z + Math.sin(a) * d, { ry: r() * Math.PI }))
    }

    // snow dusting over the grass of the half
    const snowMs: THREE.Matrix4[] = []
    const cover = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.21 + z * 0.13) + 0.25 * Math.sin(z * 0.37 - x * 0.17 + 1.3)
    for (let i = 0; i < 6000 && snowMs.length < 320; i++) {
      const x = -40 + r() * 34.5
      const z = -86 + r() * 43
      if (blocked(x, z) || cover(x, z) < 0.42 + r() * 0.3) continue
      const s = 0.45 + r() * 0.7
      snowMs.push(xf(x, 0.032, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }

    return {
      bulbs: instanced(new THREE.SphereGeometry(0.05, 6, 4), glow(P.warmLight, 2.4), bulbMs),
      piers: instanced(new THREE.BoxGeometry(0.62, PIER_H, 0.62), pencil(P.stone), pierMs),
      pierCaps: instanced(new THREE.BoxGeometry(0.76, 0.08, 0.76), pencil(P.stoneShade), pierCapMs),
      lanterns: instanced(new THREE.BoxGeometry(0.3, 0.34, 0.3), glow(P.warmLight, 2.2), lanternMs),
      bands: instanced(new THREE.BoxGeometry(STREET_W - 1.1, 0.02, 0.16), pencil(P.pathDark), bandMs),
      cobbles: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), cobbleMs),
      setts: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), settMs),
      snow: instanced(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), pencil('#' + new THREE.Color(P.snow).lerp(new THREE.Color(P.grass), 0.3).getHexString(), { kind: 'snow' }), snowMs),
      colliders,
    }
  }, [square.x, square.z, square.r])

  const geos = useMemo(() => {
    const iceLen = canal.maxZ - canal.minZ
    return {
      streetPlane: new THREE.PlaneGeometry(STREET_W, streetLen),
      runner: new THREE.PlaneGeometry(2.4, streetLen),
      square: new THREE.CylinderGeometry(square.r, square.r, 0.04, 40),
      inlay: new THREE.RingGeometry(2.9, 3.25, 40).rotateX(-Math.PI / 2),
      ice: new THREE.PlaneGeometry(canal.width, iceLen),
      edge: new THREE.BoxGeometry(0.2, 0.04, iceLen),
      hedges: SPANS.map(([z0, z1]) => ({
        z: (z0 + z1) / 2,
        hedge: new THREE.BoxGeometry(HEDGE_W, HEDGE_H, z1 - z0),
        snow: new THREE.BoxGeometry(HEDGE_W - 0.12, 0.08, z1 - z0 - 0.1),
      })),
      cap: new THREE.BoxGeometry(STREET_W, HEDGE_H, HEDGE_W),
      capSnow: new THREE.BoxGeometry(STREET_W - 0.1, 0.08, HEDGE_W - 0.12),
    }
  }, [canal.width, canal.maxZ, canal.minZ, square.r, streetLen])

  return (
    <group>
      {/* lanes, main street (path + cobble runner + tile bands), cobbled square with an inlay ring round the tree */}
      {SB.lanes.map((l, i) => (
        <LaneStrip key={i} lane={l} />
      ))}
      <mesh geometry={geos.streetPlane} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_STREET, (STREET_MIN + STREET_MAX) / 2]} receiveShadow />
      <mesh geometry={geos.runner} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_RUNNER - 0.002, (STREET_MIN + STREET_MAX) / 2]} receiveShadow />
      <primitive object={parts.bands} />
      <mesh geometry={geos.square} material={pencil(P.cobble)} position={[square.x, 0.03, square.z]} receiveShadow />
      <mesh geometry={geos.inlay} material={pencil(P.stoneShade)} position={[square.x, 0.065, square.z]} receiveShadow />
      <primitive object={parts.cobbles} />
      <primitive object={parts.setts} />
      <primitive object={parts.snow} />

      {/* the frozen canal: pale ice between two stone copings */}
      <mesh geometry={geos.ice} material={pencil(P.waterLight)} rotation={[-Math.PI / 2, 0, 0]} position={[canal.x, Y_ICE, (canal.minZ + canal.maxZ) / 2]} receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={geos.edge} material={pencil(P.stone)} position={[canal.x + s * (canal.width / 2 + 0.1), 0.02, (canal.minZ + canal.maxZ) / 2]} castShadow receiveShadow />
      ))}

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
