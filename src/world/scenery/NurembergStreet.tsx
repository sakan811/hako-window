import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const NB = LAYOUT.nuremberg
const KERB_X = NB.street.kerbX

// lane strips sit 18 mm above the grass, the square on its own 30 mm, its inlay ring above that; all >= 10 mm apart
const Y_LANE = 0.018

function distToLane(px: number, pz: number, l: readonly [number, number, number, number, number]): number {
  const [ax, az, bx, bz] = l
  const dx = bx - ax
  const dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t))
}

/** True where snow scatter should stay off: lanes, the square, the stall block, houses, the church, the castle, the grill and lamps. */
function blocked(x: number, z: number): boolean {
  if (NB.lanes.some((l) => distToLane(x, z, l) < l[4] / 2 + 0.9)) return true
  if (Math.hypot(x - NB.square.x, z - NB.square.z) < NB.square.r + 2.6) return true
  if (x > 6.5 && x < 32.5 && z > -52 && z < -42.6) return true
  if (NB.stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 2.8)) return true
  const c = NB.frauenkirche
  if (Math.abs(x - c.x) < c.width / 2 + 1.5 && z < c.z + c.depth / 2 + 3.4) return true
  const k = NB.kaiserburg
  if (Math.abs(x - k.x) < k.width / 2 + 0.8 && z < k.z + k.depth / 2 + 1.8) return true
  if (NB.houses.some((h) => Math.hypot(x - h.x, z - h.z) < 4.4)) return true
  if (Math.hypot(x - NB.grill.x, z - NB.grill.z) < 2.6) return true
  return NB.lamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.8)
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
 * Everything on the ground of the Nuremberg half: the cobbled lanes (the stall aisle, the way into the Hauptmarkt, the church
 * forecourt and the quay), the Hauptmarkt square with its inlay ring, and snow. The main street's kerbs are drawn by StrasbourgStreet.
 */
export function NurembergStreet() {
  const { square } = NB
  const geos = useMemo(
    () => ({
      square: new THREE.CylinderGeometry(square.r, square.r, 0.04, 40),
      inlay: new THREE.RingGeometry(2.6, 2.95, 40).rotateX(-Math.PI / 2),
    }),
    [square.r],
  )

  const parts = useMemo(() => {
    const r = rng(53)
    const cobbleMs: THREE.Matrix4[] = []
    for (const [ax, az, bx, bz, w] of NB.lanes) {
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
      const d = 3.5 + Math.sqrt(r()) * (square.r - 4.5)
      settMs.push(xf(square.x + Math.cos(a) * d, 0.06, square.z + Math.sin(a) * d, { ry: r() * Math.PI }))
    }
    const snowMs: THREE.Matrix4[] = []
    const cover = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.19 + z * 0.15) + 0.25 * Math.sin(z * 0.33 - x * 0.21 + 0.7)
    for (let i = 0; i < 6000 && snowMs.length < 300; i++) {
      const x = KERB_X + 1.9 + r() * (39.4 - KERB_X - 1.9)
      const z = -86 + r() * 43
      if (blocked(x, z) || cover(x, z) < 0.42 + r() * 0.3) continue
      const s = 0.45 + r() * 0.7
      snowMs.push(xf(x, 0.032, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    return {
      cobbles: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), cobbleMs),
      setts: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), settMs),
      snow: instanced(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), pencil('#' + new THREE.Color(P.snow).lerp(new THREE.Color(P.grass), 0.3).getHexString(), { kind: 'snow' }), snowMs),
    }
  }, [square.x, square.z, square.r])

  return (
    <group>
      {NB.lanes.map((l, i) => (
        <LaneStrip key={i} lane={l} />
      ))}
      <mesh geometry={geos.square} material={pencil(P.cobble)} position={[square.x, 0.03, square.z]} receiveShadow />
      <mesh geometry={geos.inlay} material={pencil(P.stoneShade)} position={[square.x, 0.065, square.z]} receiveShadow />
      <primitive object={parts.cobbles} />
      <primitive object={parts.setts} />
      <primitive object={parts.snow} />
    </group>
  )
}
