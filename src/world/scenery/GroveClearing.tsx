import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, rng, xf } from './util'
import { useWindUniforms, withWindSway } from './windSway'

const GV = LAYOUT.grove
const YARD = LAYOUT.tallinn.yard
// flat layers, all >= 10 mm apart: lane, plaza, inlaid rings and setts
const Y_LANE = 0.018
const Y_PLAZA = 0.03
const Y_RING = 0.045
const LANE_Z1 = GV.z - GV.plazaR + 1

/** Where the wood may stand: outside the fence of the clearing, clear of the lane. */
function wood(x: number, z: number): boolean {
  if (z < GV.minZ + 1.4) return Math.abs(x) > GV.lane.halfWidth + 1.8
  return Math.abs(x) > GV.halfX + 1 || z > GV.maxZ + 1.4
}

/** The ground of the Christmas Grove: the lane, the round cobbled plaza and its rings of setts. */
export function GroveGround() {
  const geos = useMemo(
    () => ({
      lane: new THREE.PlaneGeometry(GV.lane.halfWidth * 2, LANE_Z1 - 90.5).rotateX(-Math.PI / 2),
      plaza: new THREE.CircleGeometry(GV.plazaR, 64).rotateX(-Math.PI / 2),
      rings: [8.1, 14.5].map((r) => new THREE.RingGeometry(r, r + 0.3, 64).rotateX(-Math.PI / 2)),
    }),
    [],
  )
  const setts = useMemo(() => {
    const r = rng(1224)
    const sm: THREE.Matrix4[] = []
    for (let d = 8.9; d < 14.3; d += 0.9) {
      const n = Math.round((Math.PI * 2 * d) / 0.62)
      for (let i = 0; i < n; i++) {
        if (r() < 0.25) continue // worn away, so it does not read as a grid
        const a = ((i + (Math.round(d / 0.9) % 2) * 0.5) / n) * Math.PI * 2
        sm.push(xf(GV.x + Math.cos(a) * d, Y_RING + 0.01, GV.z + Math.sin(a) * d, { ry: -a + Math.PI / 2 + (r() - 0.5) * 0.12 }))
      }
    }
    return instanced(new THREE.BoxGeometry(0.3, 0.02, 0.18), pencil(P.stoneShade), sm)
  }, [])
  return (
    <group>
      <mesh geometry={geos.lane} material={pencil(P.path)} position={[0, Y_LANE, (90.5 + LANE_Z1) / 2]} receiveShadow />
      <mesh geometry={geos.plaza} material={pencil(P.cobble)} position={[GV.x, Y_PLAZA, GV.z]} receiveShadow />
      {geos.rings.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(P.stone)} position={[GV.x, Y_RING, GV.z]} receiveShadow />
      ))}
      <primitive object={setts} />
    </group>
  )
}

/** The pine wood round the clearing: tall behind it (north and west), low where the camera looks in from (south and east). */
export function GroveWood() {
  useWindUniforms()
  const { trees, caps, trunks, mats } = useMemo(() => {
    const r = rng(2025)
    const tm: THREE.Matrix4[] = []
    const cm: THREE.Matrix4[] = []
    const colors: string[] = []
    const lm: THREE.Matrix4[] = []
    const placed: [number, number][] = []
    for (let i = 0; i < 6000 && placed.length < 150; i++) {
      const x = (r() * 2 - 1) * 28.6
      const z = 91.4 + r() * 33.4
      if (!wood(x, z) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 1.55)) continue
      placed.push([x, z])
      if (x < -GV.halfX && x > YARD.minX - 3 && z > YARD.minZ + 1.5 && z < YARD.maxZ + 0.5) continue // room behind the Tallinn pharmacy
      const near = x > GV.halfX || z > GV.maxZ
      const north = z < GV.minZ + 1.6 && !near
      const s = near ? 0.38 + r() * 0.3 : north ? 0.7 + r() * 0.35 : 0.85 + r() * 0.65
      const ry = r() * Math.PI
      const c = r() < 0.55 ? P.pine : r() < 0.6 ? P.pineLight : P.coatGreen
      lm.push(xf(x, 0.25 * s, z, { s }))
      for (const [k, [y, w]] of ([[0.35, 1], [1.45, 0.78], [2.45, 0.54]] as const).entries()) {
        const m = xf(x, y * s, z, { s: w * s, ry: ry + k })
        tm.push(m)
        colors.push(c)
        cm.push(m)
      }
    }
    const sway = { heightScale: 3.6, freq: 1.7, amp: 0.7 }
    const mat = withWindSway(pencil(P.white, { kind: 'foliage' }), sway)
    const capMat = withWindSway(pencil(P.snow, { kind: 'snow' }), sway) // moves with the needles under it
    return {
      trees: instanced(new THREE.ConeGeometry(1.2, 2.0, 8).translate(0, 1, 0), mat, tm, colors, true),
      // snow on the upper part of each tier
      caps: instanced(new THREE.ConeGeometry(0.62, 0.98, 8).translate(0, 1.56, 0), capMat, cm),
      trunks: instanced(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6), pencil(P.woodDark), lm),
      mats: [mat, capMat],
    }
  }, [])
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats])
  return (
    <>
      <primitive object={trees} />
      <primitive object={caps} />
      <primitive object={trunks} />
    </>
  )
}
