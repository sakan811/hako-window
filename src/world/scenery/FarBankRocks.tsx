import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { pencil } from '../core/materials'
import { P } from '../core/palette'
import { spreadOrder } from '../core/quality'
import { useTierCount } from '../core/useTierCount'
import { faceted, instanced, rng, xf } from './util'

const FB = LAYOUT.farBank

/** Jittered low-poly boulders (with a snow cap each) and faceted pines on the far bank. Backdrop only, no colliders (all of it is north of WORLD). */
export function FarBankRocks() {
  const { rocks, caps, pines, snowTops, geos, mats } = useMemo(() => {
    const r = rng(7311)
    const spots: Array<{ x: number; z: number; k: number }> = []
    for (let i = 0; i < (FB.rocks + FB.pines) * 40 && spots.length < FB.rocks + FB.pines; i++) {
      const x = FB.minX + r() * (FB.maxX - FB.minX)
      const z = FB.minZ + r() * (FB.maxZ - FB.minZ)
      if (FB.keepOut.some((k) => Math.abs(x - k.x) < k.hx && Math.abs(z - k.z) < k.hz)) continue
      if (spots.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8)) continue
      spots.push({ x, z, k: r() })
    }
    const ordered = spreadOrder(spots)
    const rockSpots = ordered.slice(0, FB.rocks)
    const pineSpots = ordered.slice(FB.rocks)
    const rockMs: THREE.Matrix4[] = []
    const capMs: THREE.Matrix4[] = []
    const rockCols: string[] = []
    for (const s of rockSpots) {
      const sc = 0.45 + s.k * 0.9
      const ry = r() * Math.PI * 2
      const sy = 0.55 + r() * 0.35
      rockMs.push(xf(s.x, 0.12 * sc, s.z, { sx: sc * (0.9 + r() * 0.4), sy: sc * sy, sz: sc, ry }))
      capMs.push(xf(s.x, 0.12 * sc + sc * sy * 0.62, s.z, { sx: sc * 0.8, sy: sc * 0.45, sz: sc * 0.8, ry }))
      rockCols.push(s.k < 0.4 ? P.stoneShade : s.k < 0.75 ? P.cobble : P.stone)
    }
    const pineMs: THREE.Matrix4[] = []
    const topMs: THREE.Matrix4[] = []
    const pineCols: string[] = []
    for (const s of pineSpots) {
      const sc = 0.7 + s.k * 0.7
      const ry = r() * Math.PI * 2
      pineMs.push(xf(s.x, -0.05, s.z, { s: sc, ry }))
      topMs.push(xf(s.x, 3.45 * sc, s.z, { s: sc, ry }))
      pineCols.push(s.k < 0.5 ? P.pine : P.pineLight)
    }
    const rockGeo = faceted(new THREE.IcosahedronGeometry(1, 1), 0.35, 91)
    const capGeo = faceted(new THREE.IcosahedronGeometry(1, 0), 0.25, 92).scale(1, 0.6, 1)
    // faceted pine: three stacked jittered cones merged into one geometry
    const tiers = [
      { y: 0.0, h: 2.0, r: 1.05 },
      { y: 1.1, h: 1.8, r: 0.8 },
      { y: 2.1, h: 1.6, r: 0.55 },
    ].map((t, i) => faceted(new THREE.ConeGeometry(t.r, t.h, 6, 1).translate(0, t.y + t.h / 2, 0), 0.22, 120 + i))
    const pineGeo = mergeGeos(tiers)
    const topGeo = faceted(new THREE.ConeGeometry(0.34, 0.5, 6), 0.08, 130)
    const rockMat = pencil(P.white)
    const capMat = pencil(P.snow, { kind: 'snow' })
    const pineMat = pencil(P.white, { kind: 'foliage' })
    const rocksMesh = instanced(rockGeo, rockMat, rockMs, rockCols)
    const capsMesh = instanced(capGeo, capMat, capMs)
    const pinesMesh = instanced(pineGeo, pineMat, pineMs, pineCols)
    const topsMesh = instanced(topGeo, capMat, topMs)
    for (const m of [rocksMesh, capsMesh, pinesMesh, topsMesh]) m.frustumCulled = false
    return {
      rocks: rocksMesh,
      caps: capsMesh,
      pines: pinesMesh,
      snowTops: topsMesh,
      geos: [rockGeo, capGeo, pineGeo, topGeo],
      mats: [] as THREE.Material[],
    }
  }, [])

  const full = useMemo(() => [rocks.count, caps.count, pines.count, snowTops.count], [rocks, caps, pines, snowTops])
  useTierCount([rocks, caps, pines, snowTops], full)
  useEffect(
    () => () => {
      for (const g of geos) g.dispose()
      for (const m of mats) m.dispose()
    },
    [geos, mats],
  )

  return (
    <group>
      <primitive object={rocks} />
      <primitive object={caps} />
      <primitive object={pines} />
      <primitive object={snowTops} />
      <BankPathStub />
    </group>
  )
}

/** Merge non-indexed position/normal geometries into one. */
function mergeGeos(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let n = 0
  for (const g of list) n += g.getAttribute('position').count
  const pos = new Float32Array(n * 3)
  const nor = new Float32Array(n * 3)
  let o = 0
  for (const g of list) {
    const p = g.getAttribute('position')
    const q = g.getAttribute('normal')
    pos.set(p.array as Float32Array, o * 3)
    nor.set(q.array as Float32Array, o * 3)
    o += p.count
    g.dispose()
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  return out
}

/** A short gravel path stub with a stone lantern line, NE far bank (backdrop only, no colliders). */
function BankPathStub() {
  const zs = [-24.6, -26.2, -27.8]
  return (
    <group>
      <mesh position={[41, 0.03, -26.2]} rotation={[-Math.PI / 2, 0, 0]} material={pencil(P.path)} receiveShadow>
        <planeGeometry args={[1.6, 5.2]} />
      </mesh>
      {zs.map((z) =>
        [-1.3, 1.3].map((dx) => (
          <group key={`${z}${dx}`} position={[41 + dx, 0, z]}>
            <mesh position={[0, 0.3, 0]} material={pencil(P.stoneShade)}>
              <cylinderGeometry args={[0.1, 0.14, 0.6, 6]} />
            </mesh>
            <mesh position={[0, 0.7, 0]} material={pencil(P.stone)}>
              <boxGeometry args={[0.3, 0.24, 0.3]} />
            </mesh>
            <mesh position={[0, 0.9, 0]} material={pencil(P.snow, { kind: 'snow' })}>
              <coneGeometry args={[0.28, 0.16, 6]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}
