import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { inBounds, type Bounds } from '../core/sections'
import { Collide } from '../props/parts'
import { useFlicker } from './flicker'
import { bermY, coneRadiusAt, faceted, instanced, rng, spiral, xf } from './util'
import type { Tier } from './util'
import { useWindUniforms, withWindSway } from './windSway'

const BIG_TIERS: Tier[] = [
  { y: 0.8, h: 3.0, r: 2.2 },
  { y: 2.2, h: 2.6, r: 1.85 },
  { y: 3.4, h: 2.2, r: 1.5 },
  { y: 4.5, h: 1.9, r: 1.15 },
  { y: 5.4, h: 1.6, r: 0.8 },
]

const HALL_TIERS: Tier[] = [
  { y: 0.55, h: 1.4, r: 0.95 },
  { y: 1.3, h: 1.2, r: 0.72 },
  { y: 2.0, h: 1.05, r: 0.48 },
]

const UP = new THREE.Vector3(0, 1, 0)

const bigRadius = (y: number) => coneRadiusAt(BIG_TIERS, y) * 0.96
const hallRadius = (y: number) => coneRadiusAt(HALL_TIERS, y) * 0.96

/** Random points on the tiers' surfaces, each with a colour from `colors`. */
function scatter(
  tiers: readonly Tier[],
  count: number,
  seed: number,
  colors: string[],
  radiusAt: (y: number) => number,
): { ms: THREE.Matrix4[]; cols: string[] } {
  const r = rng(seed)
  const ms: THREE.Matrix4[] = []
  const cols: string[] = []
  for (let i = 0; i < count; i++) {
    const t = tiers[Math.floor(r() * tiers.length)]
    if (!t) continue
    const y = t.y + (0.1 + r() * 0.8) * t.h
    const a = r() * Math.PI * 2
    const rad = radiusAt(y) * 0.97 + 0.02
    ms.push(xf(Math.cos(a) * rad, y, Math.sin(a) * rad))
    cols.push(colors[Math.floor(r() * colors.length)] ?? P.gold)
  }
  return { ms, cols }
}

/** The big centre tree on its stone planter: stacked pine tiers, a helix of warm bulbs, baubles and a star. */
function BigTree() {
  const { x, z } = LAYOUT.bigTree

  const tierGeos = useMemo(
    () => BIG_TIERS.map((t, i) => faceted(new THREE.ConeGeometry(t.r, t.h, 7, 1, false), 0.16, 100 + i)),
    [],
  )
  const starGeo = useMemo(() => {
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 0.5 : 0.22
      const a = Math.PI / 2 + (i * Math.PI) / 5
      const px = Math.cos(a) * rad
      const py = Math.sin(a) * rad
      if (i === 0) shape.moveTo(px, py)
      else shape.lineTo(px, py)
    }
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 1,
    })
    return geo.translate(0, 0, -0.06)
  }, [])
  const planterGeo = useMemo(() => new THREE.BoxGeometry(2.4, 0.8, 2.4), [])
  const capGeo = useMemo(() => new THREE.BoxGeometry(2.7, 0.12, 2.7), [])

  const bulbs = useMemo(
    () =>
      instanced(
        new THREE.SphereGeometry(0.075, 6, 4),
        glow(P.warmLight, 3),
        spiral(190, 0.9, 6.7, 15, bigRadius, 0.07, 1),
      ),
    [],
  )

  const baubles = useMemo(() => {
    const { ms, cols } = scatter(BIG_TIERS, 70, 555, [P.gold, P.goldLight, P.purple, P.plum], bigRadius)
    return instanced(new THREE.SphereGeometry(0.13, 8, 6), pencil(P.white), ms, cols)
  }, [])
  useFlicker(useMemo(() => [bulbs], [bulbs]), 0.16, 2.8)

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={planterGeo} material={pencil(P.stone)} position={[0, 0.4, 0]} castShadow receiveShadow />
      <mesh geometry={capGeo} material={pencil(P.stoneShade)} position={[0, 0.86, 0]} receiveShadow />
      {BIG_TIERS.map((t, i) => (
        <mesh
          key={i}
          geometry={tierGeos[i]}
          material={pencil(i % 2 === 0 ? P.pine : P.pineLight)}
          position={[0, t.y + t.h / 2, 0]}
          castShadow
          receiveShadow
        />
      ))}
      <mesh geometry={starGeo} material={pencil(P.gold, { emissive: P.gold, emissiveIntensity: 0.35 })} position={[0, 7.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
      <primitive object={bulbs} />
      <primitive object={baubles} />
      <Collide x={x} z={z} r={1.8} />
    </group>
  )
}

/** Smaller decorated Christmas tree (tangerine, clay and gold baubles, warm lights) for the market hall. `s` scales the whole tree. */
function HallTree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  const tierGeos = useMemo(
    () => HALL_TIERS.map((t, i) => faceted(new THREE.ConeGeometry(t.r, t.h, 7, 1, false), 0.08, 200 + i)),
    [],
  )
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.12, 0.16, 0.7, 6), [])
  const finialGeo = useMemo(() => new THREE.SphereGeometry(0.08, 6, 4), [])
  const { bulbs, baubles } = useMemo(() => {
    const bulbMs = spiral(46, 0.6, 2.95, 6, hallRadius, 0.05, 300 + x * 10 + z)
    const { ms, cols } = scatter(HALL_TIERS, 14, 400 + x * 10 + z, [P.tangerine, P.clay, P.gold], hallRadius)
    return {
      bulbs: instanced(new THREE.SphereGeometry(0.05, 6, 4), glow(P.warmLight, 3), bulbMs),
      baubles: instanced(new THREE.SphereGeometry(0.09, 7, 5), pencil(P.white), ms, cols),
    }
  }, [x, z])

  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh geometry={trunkGeo} material={pencil(P.wood)} position={[0, 0.35, 0]} castShadow />
      {HALL_TIERS.map((t, i) => (
        <mesh
          key={i}
          geometry={tierGeos[i]}
          material={pencil(i % 2 === 0 ? P.pine : P.pineLight)}
          position={[0, t.y + t.h / 2, 0]}
          castShadow
        />
      ))}
      <mesh geometry={finialGeo} material={pencil(P.gold)} position={[0, 3.08, 0]} />
      <primitive object={bulbs} />
      <primitive object={baubles} />
      <Collide x={x} z={z} r={0.55} />
    </group>
  )
}

/** Bare winter tree wrapped in warm fairy lights. */
function BareTree({ x, z, seed }: { x: number; z: number; seed: number }) {
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.09, 0.18, 2.8, 6), [])
  const branchGeo = useMemo(() => new THREE.CylinderGeometry(0.02, 0.07, 1, 5).translate(0, 0.5, 0), [])
  const { branches, lights } = useMemo(() => {
    const r = rng(seed * 97 + 13)
    const q = new THREE.Quaternion()
    const dir = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const branchMs: THREE.Matrix4[] = []
    const lightMs: THREE.Matrix4[] = []
    for (let i = 0; i < 5; i++) {
      const by = 1.2 + r() * 1.4
      const yaw = r() * Math.PI * 2
      const el = 0.45 + r() * 0.5
      const len = 0.9 + r() * 0.6
      const base = new THREE.Vector3(0, by, 0)
      dir.set(Math.cos(yaw) * Math.cos(el), Math.sin(el), Math.sin(yaw) * Math.cos(el)).normalize()
      q.setFromUnitVectors(UP, dir)
      scale.set(1, len, 1)
      branchMs.push(new THREE.Matrix4().compose(base, q, scale))
      for (let k = 1; k <= 4; k++) {
        const t = 0.35 + k * 0.16
        lightMs.push(xf(base.x + dir.x * len * t, base.y + dir.y * len * t + 0.03, base.z + dir.z * len * t))
      }
    }
    lightMs.push(...spiral(8, 0.5, 2.6, 2, () => 0.12, 0.06, seed + 500))
    return {
      branches: instanced(branchGeo, pencil(P.woodDark), branchMs),
      lights: instanced(new THREE.SphereGeometry(0.045, 6, 4), glow(P.warmLight, 3), lightMs),
    }
  }, [seed, branchGeo])

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={trunkGeo} material={pencil(P.wood)} position={[0, 1.4, 0]} castShadow />
      <primitive object={branches} />
      <primitive object={lights} />
      <Collide x={x} z={z} r={0.35} />
    </group>
  )
}

/** Half-extents of the pine-free clearing round each corner lawn scene (the scenes are drawn at 1.4x, ~3.5 m out from their centre). */
const LAWN_CLEAR_X = 5.2
const LAWN_CLEAR_Z = 4.6

/** Perimeter conifers are about 55% of their full height so the iso camera sees over them. */
const EDGE_PINE_SCALE = 0.55

/**
 * Backdrop ring of pines just outside the walkable bounds (west, east and south).
 * Instanced, no colliders. Spaced out and about 55% of full height so they read as a
 * low tree line, not a wall. The west ring skips the z range of the domed hall.
 * `bounds` keeps the pines of one section; the random draws stay the same, so every pine keeps its place.
 */
export function BackdropPines({ bounds }: { bounds?: Bounds }) {
  useWindUniforms()
  const { dark, light, mats } = useMemo(() => {
    const r = rng(777)
    const darkMs: THREE.Matrix4[] = []
    const lightMs: THREE.Matrix4[] = []
    // the corner lawn scenes (props/LawnScenes.tsx) get a wide clearing so no pine hides them from the default camera
    const lawnClear = (x: number, z: number) =>
      Object.values(LAYOUT.lawnScenes).some((l) => Math.abs(x - l.x) < LAWN_CLEAR_X && Math.abs(z - l.z) < LAWN_CLEAR_Z)
    // the stretches of pine dressing left out so the South openings (gates, hall flanks, the boulevard) read; applied after the draws
    const southGap = (x: number, z: number) => LAYOUT.south.pineGaps.some((g) => Math.abs(x - g.x) < g.hx && Math.abs(z - g.z) < g.hz)
    const add = (x: number, z: number) => {
      const s = 0.5 + r() * 0.4
      const m = xf(x, 0, z, { s, ry: r() * Math.PI })
      const isDark = r() < 0.5
      if (lawnClear(x, z) || southGap(x, z) || !inBounds(bounds, x, z)) return
      ;(isDark ? darkMs : lightMs).push(m)
    }
    for (let z = -12; z <= 44; z += 3) add(41.4 + r() * 1.2, z + (r() - 0.5) * 0.8) // east
    // skip the domed hall's z span plus 1 m each side
    const hallZ0 = LAYOUT.domedHall.z - LAYOUT.domedHall.length / 2 - 1
    const hallZ1 = LAYOUT.domedHall.z + LAYOUT.domedHall.length / 2 + 1
    for (let z = -12; z <= 44; z += 3) {
      if (z > hallZ0 && z < hallZ1) continue // domed hall
      add(-41.6 - r() * 0.8, z + (r() - 0.5) * 0.8) // west
    }
    // south: 30 pines from -43 to +43 inclusive (spacing 86/29 ≈ 2.97 m), so both ends match
    for (let i = 0; i <= 29; i++) add(-43 + (i * 86) / 29 + (r() - 0.5) * 0.8, 42.3 + r() * 0.5)
    // the rest of the display case's base board: clumps of pines on the east/west margins and across the far bank
    const D = LAYOUT.diorama
    const OLD = LAYOUT.fuyuCore // the original map's z extent, so its clumps keep their layout
    const placed: Array<[number, number]> = []
    const keepOut = [
      { x: LAYOUT.domedHall.x, z: LAYOUT.domedHall.z, hx: 5, hz: LAYOUT.domedHall.length / 2 + 1.5 },
      { x: LAYOUT.pagoda.x, z: LAYOUT.pagoda.z, hx: 5, hz: 5 },
      { x: LAYOUT.tokyoTower.x, z: LAYOUT.tokyoTower.z, hx: 8.5, hz: 8.5 },
      ...Object.values(LAYOUT.lawnScenes).map((l) => ({ x: l.x, z: l.z, hx: 3.2, hz: 3.2 })), // corner lawn scenes (the wider LAWN_CLEAR is applied after the draws so the random stream, and the far bank, stay as they were)
    ]
    const clump = (x0: number, x1: number, z0: number, z1: number, want: number) => {
      let n = 0
      for (let i = 0; i < want * 40 && n < want; i++) {
        // clustered: pick a spot, then bias it toward the noise field's dense patches
        const x = x0 + r() * (x1 - x0)
        const z = z0 + r() * (z1 - z0)
        if (Math.sin(x * 0.23 + z * 0.17) + Math.sin(z * 0.31 - x * 0.11) < -0.2 + r() * 0.6) continue
        if (keepOut.some((k) => Math.abs(x - k.x) < k.hx && Math.abs(z - k.z) < k.hz)) continue
        if (placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 2.1)) continue
        placed.push([x, z])
        const s = 0.55 + r() * 0.5
        const isDark = r() < 0.5
        const m = xf(x, bermY(x, z) - 0.15, z, { s, ry: r() * Math.PI }) // sunk a little so slopes never show a gap
        if (!lawnClear(x, z) && !southGap(x, z) && inBounds(bounds, x, z, -1)) (isDark ? darkMs : lightMs).push(m)
        n++
      }
    }
    clump(44.5, D.maxX - 1.5, -10.5, OLD.maxZ - 1.5, 38) // east margin
    clump(D.minX + 1.5, -43.5, -10.5, OLD.maxZ - 1.5, 30) // west margin
    clump(-43, 44, 44.5, OLD.maxZ - 1.2, 10) // south strip
    clump(D.minX + 1.5, D.maxX - 1.5, OLD.minZ + 1.5, -22.5, 70) // far bank
    const geo = new THREE.ConeGeometry(1.2, 3.6, 7).translate(0, 1.8, 0)
    const darkMat = withWindSway(pencil(P.pine, { kind: 'foliage' }), { heightScale: 3.6, freq: 1.7, amp: 1.1 })
    const lightMat = withWindSway(pencil(P.pineLight, { kind: 'foliage' }), { heightScale: 3.6, freq: 1.7, amp: 1.1 })
    return {
      dark: instanced(geo, darkMat, darkMs),
      light: instanced(geo, lightMat, lightMs),
      mats: [darkMat, lightMat],
    }
  }, [bounds])
  useEffect(
    () => () => {
      dark.geometry.dispose()
      mats.forEach((m) => m.dispose())
    },
    [dark, mats],
  )
  return (
    <>
      <primitive object={dark} />
      <primitive object={light} />
    </>
  )
}

/** The big tree on the plaza and the little decorated ones beside the market hall. */
export function PlazaTrees() {
  return (
    <group>
      <BigTree />
      {LAYOUT.hallTrees.map((t, i) => (
        <HallTree key={i} x={t.x} z={t.z} />
      ))}
    </group>
  )
}

/** The bare lit trees, the trees just inside the fence and the backdrop pines of one section. */
export function Trees({ bounds }: { bounds?: Bounds }) {
  return (
    <group>
      {LAYOUT.bareTrees.map((t, i) => inBounds(bounds, t.x, t.z) && <BareTree key={i} x={t.x} z={t.z} seed={i + 1} />)}
      {LAYOUT.perimeterTrees.map((t, i) =>
        !inBounds(bounds, t.x, t.z) ? null : i % 3 === 0 ? (
          <BareTree key={`p${i}`} x={t.x} z={t.z} seed={i + 20} />
        ) : (
          // edge conifers are kept low so they don't wall off the buildings behind them
          <HallTree key={`p${i}`} x={t.x} z={t.z} s={EDGE_PINE_SCALE} />
        ),
      )}
      <BackdropPines bounds={bounds} />
    </group>
  )
}
