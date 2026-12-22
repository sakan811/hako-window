import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const SB = LAYOUT.strasbourg
const { kerbX } = SB.street

// lane strips sit 18 mm above the grass, the square above them, the canal ice on its own; all >= 10 mm apart
const Y_LANE = 0.018
const Y_ICE = 0.034
const Y_CRACK = 0.046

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
 * Everything on the ground of the Strasbourg half: cobbled lanes and square, the frozen canal and snow. The main street it
 * hangs off is scenery/NorthStreet.tsx.
 */
export function StrasbourgStreet() {
  const { square, canal } = SB

  const parts = useMemo(() => {
    const r = rng(41)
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

    // hairline cracks in the canal ice: flat strips (no sides for the ink outline to catch), each a pair of joined strokes
    const crackMs: THREE.Matrix4[] = []
    for (let cz = canal.minZ + 1; cz < canal.maxZ - 1; cz += 1.1 + r() * 1.2) {
      const cx = canal.x + (r() - 0.5) * (canal.width - 1.2)
      const a = r() * Math.PI
      const b = a + 0.5 + r() * 0.5
      crackMs.push(xf(cx + Math.cos(a) * 0.3, Y_CRACK, cz - Math.sin(a) * 0.3, { ry: a, sx: 0.6 }))
      crackMs.push(xf(cx - Math.cos(b) * 0.2, Y_CRACK, cz + Math.sin(b) * 0.2, { ry: b, sx: 0.4 }))
    }
    return {
      cracks: instanced(new THREE.PlaneGeometry(1, 0.035).rotateX(-Math.PI / 2), pencil(P.waterLight), crackMs),
      cobbles: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), cobbleMs),
      setts: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), settMs),
      snow: instanced(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), pencil(P.softSnow, { kind: 'snow' }), snowMs),
    }
  }, [square.x, square.z, square.r, canal.x, canal.width, canal.minZ, canal.maxZ])

  const geos = useMemo(() => {
    const iceLen = canal.maxZ - canal.minZ
    return {
      square: new THREE.CylinderGeometry(square.r, square.r, 0.04, 40),
      inlay: new THREE.RingGeometry(2.9, 3.25, 40).rotateX(-Math.PI / 2),
      ice: new THREE.PlaneGeometry(canal.width, iceLen),
      edge: new THREE.BoxGeometry(0.2, 0.04, iceLen),
    }
  }, [canal.width, canal.maxZ, canal.minZ, square.r])

  return (
    <group>
      {/* lanes, cobbled square with an inlay ring round the tree */}
      {SB.lanes.map((l, i) => (
        <LaneStrip key={i} lane={l} />
      ))}
      <mesh geometry={geos.square} material={pencil(P.cobble)} position={[square.x, 0.03, square.z]} receiveShadow />
      <mesh geometry={geos.inlay} material={pencil(P.stoneShade)} position={[square.x, 0.065, square.z]} receiveShadow />
      <primitive object={parts.cobbles} />
      <primitive object={parts.setts} />
      <primitive object={parts.snow} />

      {/* the frozen canal: pale ice between two stone copings */}
      <mesh geometry={geos.ice} material={pencil(P.coolLight)} rotation={[-Math.PI / 2, 0, 0]} position={[canal.x, Y_ICE, (canal.minZ + canal.maxZ) / 2]} receiveShadow />
      <primitive object={parts.cracks} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={geos.edge} material={pencil(P.stone)} position={[canal.x + s * (canal.width / 2 + 0.1), 0.02, (canal.minZ + canal.maxZ) / 2]} castShadow receiveShadow />
      ))}
    </group>
  )
}
