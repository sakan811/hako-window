import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const PG = LAYOUT.prague
const SQ = PG.square

// the lane sits 18 mm above the grass, the square on its own 30 mm (they overlap by 1.4 m), the setts and rings above that; all >= 10 mm apart
const Y_LANE = 0.018
const Y_SQUARE = 0.03
const Y_RING = 0.065

/** True where snow scatter should stay off: the square, the lane, the houses, the two big buildings, the crib, the pen, the tree and the lamps. */
function blocked(x: number, z: number): boolean {
  if (x > SQ.minX - 0.6 && x < SQ.maxX + 0.6 && z > SQ.minZ - 0.6 && z < SQ.maxZ + 0.6) return true
  if (Math.abs(x - PG.lane.x) < PG.lane.width / 2 + 1.2 && z < SQ.minZ + 1) return true
  if (Math.abs(x + 5.3) < 1.4 || x > -6.5) return true
  const t = PG.tynChurch
  if (Math.abs(x - t.x) < t.width / 2 + 2 && Math.abs(z - t.z) < t.depth / 2 + 3.5) return true
  const h = PG.townHall
  if (Math.abs(x - h.x) < h.width / 2 + 2 && Math.abs(z - h.z) < h.depth / 2 + 3.5) return true
  if (PG.houses.some((b) => Math.hypot(x - b.x, z - b.z) < 4.4)) return true
  if (Math.hypot(x - PG.pen.x, z - PG.pen.z) < 3.2 || Math.hypot(x - PG.crib.x, z - PG.crib.z) < 2.8) return true
  return PG.lamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.8)
}

/**
 * The ground of Prague: the cobbled Old Town Square (ice-less), the lane from the boulevard, inlay rings round the Jan Hus
 * monument and the tree, scattered cobbles and setts, and snow over the grass round the edges. Buildings and stalls are props.
 */
export function PragueSquare() {
  const geos = useMemo(
    () => ({
      square: new THREE.PlaneGeometry(SQ.maxX - SQ.minX, SQ.maxZ - SQ.minZ),
      lane: new THREE.PlaneGeometry(PG.lane.width, PG.lane.maxZ - PG.lane.minZ),
      husRing: new THREE.RingGeometry(3.2, 3.55, 40).rotateX(-Math.PI / 2),
      treeRing: new THREE.RingGeometry(3.0, 3.35, 40).rotateX(-Math.PI / 2),
    }),
    [],
  )

  const parts = useMemo(() => {
    const r = rng(83)
    const cobbleMs: THREE.Matrix4[] = []
    // lane cobbles
    for (let k = 0; k < 90; k++) {
      cobbleMs.push(xf(PG.lane.x + (r() - 0.5) * (PG.lane.width - 0.4), 0.035, PG.lane.minZ + r() * (PG.lane.maxZ - PG.lane.minZ), { ry: r() * Math.PI, sx: 0.7 + r() * 0.5, sz: 0.7 + r() * 0.4 }))
    }
    // setts: a border round the square and a wavy pattern across it (denser than the lanes: it is the main square)
    const settMs: THREE.Matrix4[] = []
    const w = SQ.maxX - SQ.minX
    const d = SQ.maxZ - SQ.minZ
    for (let i = 0; i <= 60; i++) {
      const t = i / 60
      settMs.push(xf(SQ.minX + 0.5 + t * (w - 1), 0.06, SQ.minZ + 0.5))
      settMs.push(xf(SQ.minX + 0.5 + t * (w - 1), 0.06, SQ.maxZ - 0.5))
    }
    for (let i = 1; i < 56; i++) {
      const t = i / 56
      settMs.push(xf(SQ.minX + 0.5, 0.06, SQ.minZ + 0.5 + t * (d - 1), { ry: Math.PI / 2 }))
      settMs.push(xf(SQ.maxX - 0.5, 0.06, SQ.minZ + 0.5 + t * (d - 1), { ry: Math.PI / 2 }))
    }
    for (let i = 0; i < 520; i++) {
      const x = SQ.minX + 1.2 + r() * (w - 2.4)
      const z = SQ.minZ + 1.2 + r() * (d - 2.4)
      settMs.push(xf(x, 0.06, z, { ry: r() * Math.PI }))
    }
    // snow dusting over the grass of the half
    const snowMs: THREE.Matrix4[] = []
    const cover = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.23 + z * 0.15) + 0.25 * Math.sin(z * 0.35 - x * 0.19 + 0.9)
    for (let i = 0; i < 6000 && snowMs.length < 240; i++) {
      const x = -40 + r() * 34.5
      const z = LAYOUT.south.sectionZ + 0.6 + r() * (90 - LAYOUT.south.sectionZ - 0.6)
      if (blocked(x, z) || cover(x, z) < 0.42 + r() * 0.3) continue
      const s = 0.45 + r() * 0.7
      snowMs.push(xf(x, 0.032, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    return {
      cobbles: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), cobbleMs),
      setts: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), settMs),
      snow: instanced(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), pencil('#' + new THREE.Color(P.snow).lerp(new THREE.Color(P.grass), 0.3).getHexString(), { kind: 'snow' }), snowMs),
    }
  }, [])

  const cx = (SQ.minX + SQ.maxX) / 2
  const cz = (SQ.minZ + SQ.maxZ) / 2
  return (
    <group>
      <mesh geometry={geos.lane} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[PG.lane.x, Y_LANE, (PG.lane.minZ + PG.lane.maxZ) / 2]} receiveShadow />
      <mesh geometry={geos.square} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[cx, Y_SQUARE, cz]} receiveShadow />
      <mesh geometry={geos.husRing} material={pencil(P.stoneShade)} position={[PG.hus.x, Y_RING, PG.hus.z]} receiveShadow />
      <mesh geometry={geos.treeRing} material={pencil(P.stoneShade)} position={[PG.tree.x, Y_RING, PG.tree.z]} receiveShadow />
      <primitive object={parts.cobbles} />
      <primitive object={parts.setts} />
      <primitive object={parts.snow} />
    </group>
  )
}
