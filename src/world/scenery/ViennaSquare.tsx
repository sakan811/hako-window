import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, rng, xf } from './util'

const VN = LAYOUT.vienna
const SQ = VN.square
const TR = VN.trail

// flat layers, each >= 10 mm above the one it overlaps: lane 18 mm, square / forecourt / apron 30 mm, lawn 45 mm, ice border 57 mm,
// ice 68 mm, pale mid-line 79 mm (the light pools sit at 90 mm), scratches 108 mm; the cobble flecks (35 mm) and setts (60 mm) are kept off the lawn
const Y_LANE = 0.018
const Y_SQUARE = 0.03
const Y_LAWN = 0.045
const Y_BORDER = 0.057
const Y_ICE = 0.068
const Y_SHEEN = 0.079
const Y_SCRATCH = 0.108
const LAWN_RX = 9.9
const LAWN_RZ = 9.0
const HALF = TR.width / 2

const inLawn = (x: number, z: number, pad = 0) => ((x - TR.x) / (LAWN_RX + pad)) ** 2 + ((z - TR.z) / (LAWN_RZ + pad)) ** 2 < 1

/** True where snow scatter should stay off: the square, the lane, the Rathaus, the houses, the huts' ground and the lamps. */
function blocked(x: number, z: number): boolean {
  if (x > SQ.minX - 0.6 && x < SQ.maxX + 0.6 && z > SQ.minZ - 0.6 && z < SQ.maxZ + 0.6) return true
  if (x > 23.4 && x < 40 && z > 54.4 && z < 63.1) return true // the forecourt and the apron beside the huts
  if (Math.abs(x - VN.lane.x) < VN.lane.width / 2 + 1.2 && z < SQ.minZ + 1) return true
  if (Math.abs(x - 5.3) < 1.4 || x < 6.5) return true
  const h = VN.rathaus
  if (Math.abs(x - h.x) < h.width / 2 + 2 && Math.abs(z - h.z) < h.depth / 2 + 4.5) return true
  if (VN.houses.some((b) => Math.hypot(x - b.x, z - b.z) < 4.4)) return true
  if (Math.hypot(x - VN.riesenrad.x, z - VN.riesenrad.z) < 7.5) return true
  return VN.lamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.8)
}

/** A closed ribbon of constant half-width `hw` along a closed polyline: the trail's ice (and its slightly wider snowy border). */
function ribbon(points: ReadonlyArray<{ x: number; z: number }>, hw: number): THREE.BufferGeometry {
  const n = points.length
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n]!
    const b = points[(i + 1) % n]!
    const tx = b.x - a.x
    const tz = b.z - a.z
    const len = Math.hypot(tx, tz) || 1
    const nx = -tz / len
    const nz = tx / len
    pos.push(p.x + nx * hw, 0, p.z + nz * hw, p.x - nx * hw, 0, p.z - nz * hw)
    uv.push(i / 3, 0, i / 3, 1)
  })
  for (let i = 0; i < n; i++) {
    const a = i * 2
    const b = ((i + 1) % n) * 2
    idx.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  // the winding above faces down for a loop run clockwise from above; make sure the normals point up
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute
  if (nrm.getY(0) < 0) {
    g.setIndex(idx.map((_, k, arr) => arr[k - (k % 3) + [0, 2, 1][k % 3]!]!))
    g.computeVertexNormals()
  }
  return g
}

/**
 * The ground of Vienna: the cobbled Rathausplatz (with a forecourt in front of the Rathaus and an apron beside it), the lane from
 * the boulevard, the Rathauspark lawn and its winding ice trail (snowy border, glossy sheen, skate scratches), scattered cobbles and
 * setts, and snow over the grass round the edges. Buildings, huts and the tree are props.
 */
export function ViennaSquare() {
  const geos = useMemo(() => {
    const lawn = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 48 }, (_, i) => new THREE.Vector2(Math.cos((i / 48) * Math.PI * 2) * LAWN_RX, Math.sin((i / 48) * Math.PI * 2) * LAWN_RZ)))).rotateX(-Math.PI / 2)
    return {
      square: new THREE.PlaneGeometry(SQ.maxX - SQ.minX, SQ.maxZ - SQ.minZ),
      lane: new THREE.PlaneGeometry(VN.lane.width, VN.lane.maxZ - VN.lane.minZ),
      forecourt: new THREE.PlaneGeometry(SQ.maxX - 24, 1.6),
      apron: new THREE.PlaneGeometry(39.8 - SQ.maxX, 7.5),
      lawn,
      border: ribbon(TR.points, HALF + 0.3),
      ice: ribbon(TR.points, HALF),
      sheen: ribbon(TR.points, HALF - 0.75),
    }
  }, [])

  const parts = useMemo(() => {
    const r = rng(97)
    const cobbleMs: THREE.Matrix4[] = []
    for (let k = 0; k < 90; k++) {
      cobbleMs.push(xf(VN.lane.x + (r() - 0.5) * (VN.lane.width - 0.4), 0.035, VN.lane.minZ + r() * (VN.lane.maxZ - VN.lane.minZ), { ry: r() * Math.PI, sx: 0.7 + r() * 0.5, sz: 0.7 + r() * 0.4 }))
    }
    // setts: a border round the square, and a scatter across it (off the park lawn)
    const settMs: THREE.Matrix4[] = []
    const w = SQ.maxX - SQ.minX
    const d = SQ.maxZ - SQ.minZ
    for (let i = 0; i <= 56; i++) {
      const t = i / 56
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
      if (inLawn(x, z, 0.6)) continue
      settMs.push(xf(x, 0.06, z, { ry: r() * Math.PI }))
    }
    // skate scratches: thin pale strokes along the trail
    const scratchMs: THREE.Matrix4[] = []
    const n = TR.points.length
    for (let k = 0; k < 70; k++) {
      const i = Math.floor(r() * n)
      const a = TR.points[i]!
      const b = TR.points[(i + 1) % n]!
      const u = r()
      const off = (r() - 0.5) * (TR.width - 0.9)
      const ang = Math.atan2(b.z - a.z, b.x - a.x)
      scratchMs.push(xf(a.x + (b.x - a.x) * u - Math.sin(ang) * off, Y_SCRATCH, a.z + (b.z - a.z) * u + Math.cos(ang) * off, { ry: -ang + (r() - 0.5) * 0.5, sx: 0.5 + r() * 0.9 }))
    }
    // snow dusting over the grass round the edges
    const snowMs: THREE.Matrix4[] = []
    const cover = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.23 + z * 0.15) + 0.25 * Math.sin(z * 0.35 - x * 0.19 + 0.9)
    for (let i = 0; i < 6000 && snowMs.length < 240; i++) {
      const x = 6.5 + r() * 34.5
      const z = LAYOUT.south.sectionZ + 0.6 + r() * (90 - LAYOUT.south.sectionZ - 0.6)
      if (blocked(x, z) || cover(x, z) < 0.42 + r() * 0.3) continue
      const s = 0.45 + r() * 0.7
      snowMs.push(xf(x, 0.032, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    return {
      cobbles: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), cobbleMs),
      setts: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), settMs),
      scratches: instanced(new THREE.BoxGeometry(0.9, 0.006, 0.025), pencil(P.snow), scratchMs),
      snow: instanced(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), pencil('#' + new THREE.Color(P.snow).lerp(new THREE.Color(P.grass), 0.3).getHexString(), { kind: 'snow' }), snowMs),
    }
  }, [])

  const lawnMat = useMemo(() => pencil('#' + new THREE.Color(P.snow).lerp(new THREE.Color(P.grass), 0.4).getHexString(), { kind: 'snow' }), [])
  const cx = (SQ.minX + SQ.maxX) / 2
  const cz = (SQ.minZ + SQ.maxZ) / 2
  return (
    <group>
      <mesh geometry={geos.lane} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} position={[VN.lane.x, Y_LANE, (VN.lane.minZ + VN.lane.maxZ) / 2]} receiveShadow />
      <mesh geometry={geos.square} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[cx, Y_SQUARE, cz]} receiveShadow />
      <mesh geometry={geos.forecourt} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[(24 + SQ.maxX) / 2, Y_SQUARE, 55.8]} receiveShadow />
      <mesh geometry={geos.apron} material={pencil(P.cobble)} rotation={[-Math.PI / 2, 0, 0]} position={[(SQ.maxX + 39.8) / 2, Y_SQUARE, 58.75]} receiveShadow />
      <mesh geometry={geos.lawn} material={lawnMat} position={[TR.x, Y_LAWN, TR.z]} receiveShadow />
      <mesh geometry={geos.border} material={pencil(P.snow, { kind: 'snow' })} position={[0, Y_BORDER, 0]} receiveShadow />
      <mesh geometry={geos.ice} material={pencil(P.coolLight)} position={[0, Y_ICE, 0]} receiveShadow />
      <mesh geometry={geos.sheen} material={pencil(P.waterLight)} position={[0, Y_SHEEN, 0]} />
      <primitive object={parts.cobbles} />
      <primitive object={parts.setts} />
      <primitive object={parts.scratches} />
      <primitive object={parts.snow} />
    </group>
  )
}
