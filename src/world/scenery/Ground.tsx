import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { pencil } from '../core/materials'
import { Collider } from './Collider'
import { instanced, rng, xf } from './util'

interface Seg {
  ax: number
  az: number
  bx: number
  bz: number
  w: number
}

const PLAZA = { x: LAYOUT.bigTree.x, z: LAYOUT.bigTree.z, r: LAYOUT.plazaRadius }

const PATHS: Seg[] = [
  { ax: -4, az: -2.5, bx: -11.5, bz: -1.5, w: 1.6 }, // market row (west)
  { ax: 4, az: -2.5, bx: 14.5, bz: -1, w: 1.6 }, // fair (east)
  { ax: 3, az: 0.5, bx: 10, bz: 4.5, w: 1.2 }, // carousel spur
  { ax: 0, az: -1, bx: 0, bz: 10.5, w: 1.8 }, // market hall (south)
  { ax: 0, az: -6.5, bx: 0, bz: -10.5, w: 1.6 }, // up to riverside walk
  { ax: -28, az: -10.5, bx: 28, bz: -10.5, w: 1.4 }, // riverside walkway (full width)
  { ax: 0, az: 10.5, bx: 10, bz: 10.5, w: 1.8 }, // round the hall's north side (hall is x ±7, z 10.5..16.5)
  { ax: 10, az: 10.5, bx: 10, bz: 23, w: 1.8 }, // down to the market street entrance
  { ax: 10, az: 23, bx: 25, bz: 23, w: 1.6 }, // market aisle between the two chalet rows
  { ax: 10, az: 23, bx: 2, bz: 24, w: 1.6 }, // south plaza, towards the light tree
  { ax: -8, az: 2, bx: -18, bz: 15, w: 1.6 }, // west to the ice rink (clear of stalls at x=-13)
  { ax: 14.5, az: -1, bx: 22, bz: 3, w: 1.6 }, // east to the star flyer
]

const FLOWERBEDS = [
  { x: -4.5, z: 7.5 },
  { x: 4.5, z: 7.5 },
  { x: -16, z: 2 },
  { x: 7.5, z: -7.5 },
  { x: -21, z: -6 },
  { x: 17, z: 9 },
  { x: -15, z: 27 },
]

// Walkable bounds and grass: the grass plane covers the whole map plus a margin.
const GRASS = { minX: -30, maxX: 30, minZ: -12, maxZ: 31 }
const FAR_BANK_WIDTH = 80

const FLOWER_COLS = [P.pink, P.red, P.cream, P.gold, P.purple]

function distToSeg(px: number, pz: number, s: Seg): number {
  const dx = s.bx - s.ax
  const dz = s.bz - s.az
  const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - (s.ax + dx * t), pz - (s.az + dz * t))
}

const RINK = LAYOUT.iceRink
/** Cobble border sits this far outside the rink's fence. */
const RINK_BORDER = 0.7

/** Round props (star flyer, light tree, statue, igloo) that snow should stay off. */
const SOLID_DISCS = [
  { x: LAYOUT.starFlyer.x, z: LAYOUT.starFlyer.z, r: 2.9 },
  { x: LAYOUT.lightTree.x, z: LAYOUT.lightTree.z, r: 1.6 },
  { x: LAYOUT.statue.x, z: LAYOUT.statue.z, r: 1.4 },
  { x: LAYOUT.igloo.x, z: LAYOUT.igloo.z, r: LAYOUT.igloo.r + 0.4 },
  ...LAYOUT.pavilions.map((p) => ({ x: p.x, z: p.z, r: 2.2 })),
]

/** True where decorative ground (snow, grass tufts) should be kept off. */
function blocked(x: number, z: number): boolean {
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.4) return true
  if (PATHS.some((s) => distToSeg(x, z, s) < s.w / 2 + 0.4)) return true
  if (FLOWERBEDS.some((b) => Math.hypot(x - b.x, z - b.z) < 1.4)) return true
  if (Math.abs(x - RINK.x) < RINK.width / 2 + 0.6 && Math.abs(z - RINK.z) < RINK.depth / 2 + 0.6) return true
  return SOLID_DISCS.some((d) => Math.hypot(x - d.x, z - d.z) < d.r)
}

function PathStrip({ seg }: { seg: Seg }) {
  const dx = seg.bx - seg.ax
  const dz = seg.bz - seg.az
  const len = Math.hypot(dx, dz)
  const yaw = Math.atan2(-dz, dx)
  const geo = useMemo(() => new THREE.PlaneGeometry(len, seg.w), [len, seg.w])
  return (
    <group position={[(seg.ax + seg.bx) / 2, 0.012, (seg.az + seg.bz) / 2]} rotation={[0, yaw, 0]}>
      <mesh geometry={geo} material={pencil(P.path)} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    </group>
  )
}

/** Small cobbles scattered over the paths and plaza. */
function Pebbles() {
  const { paths, plaza } = useMemo(() => {
    const r = rng(7)
    const pathMs: THREE.Matrix4[] = []
    for (const s of PATHS) {
      const dx = s.bx - s.ax
      const dz = s.bz - s.az
      const len = Math.hypot(dx, dz)
      const nx = -dz / len
      const nz = dx / len
      const n = Math.round(len * 4)
      for (let k = 0; k < n; k++) {
        const t = r()
        const off = (r() - 0.5) * s.w * 0.9
        const x = s.ax + dx * t + nx * off
        const z = s.az + dz * t + nz * off
        pathMs.push(xf(x, 0.03, z, { ry: r() * Math.PI, sx: 0.7 + r() * 0.6, sz: 0.7 + r() * 0.5 }))
      }
    }
    const plazaMs: THREE.Matrix4[] = []
    // Ring of larger setts around the plaza edge.
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2
      plazaMs.push(
        xf(PLAZA.x + Math.cos(a) * (PLAZA.r - 0.55), 0.05, PLAZA.z + Math.sin(a) * (PLAZA.r - 0.55), {
          ry: Math.atan2(-Math.cos(a), -Math.sin(a)),
        }),
      )
    }
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * (PLAZA.r - 0.8)
      plazaMs.push(xf(PLAZA.x + Math.cos(a) * d, 0.045, PLAZA.z + Math.sin(a) * d, { ry: r() * Math.PI }))
    }
    // Cobble border running round the outside of the ice rink.
    const rinkMs: THREE.Matrix4[] = []
    const hw = RINK.width / 2 + RINK_BORDER
    const hd = RINK.depth / 2 + RINK_BORDER
    const corners = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ]
    for (let e = 0; e < 4; e++) {
      const [ax, az] = corners[e] ?? [0, 0]
      const [bx, bz] = corners[(e + 1) % 4] ?? [0, 0]
      const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.4)
      for (let k = 0; k < n; k++) {
        const t = k / n
        rinkMs.push(xf(RINK.x + ax + (bx - ax) * t, 0.03, RINK.z + az + (bz - az) * t, { ry: r() * Math.PI }))
      }
    }
    return {
      paths: instanced(new THREE.BoxGeometry(0.2, 0.03, 0.14), pencil(P.pathDark), pathMs),
      plaza: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), [...plazaMs, ...rinkMs]),
    }
  }, [])
  return (
    <>
      <primitive object={paths} />
      <primitive object={plaza} />
    </>
  )
}

function Snowdrifts() {
  const { snow, dark } = useMemo(() => {
    const r = rng(21)
    const snowMs: THREE.Matrix4[] = []
    const darkMs: THREE.Matrix4[] = []
    for (let i = 0; i < 1600 && snowMs.length < 150; i++) {
      const x = -26 + r() * 52
      const z = -11 + r() * 40
      if (blocked(x, z)) continue
      const s = 0.35 + r() * 0.6
      snowMs.push(xf(x, 0.02, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    for (let i = 0; i < 1600 && darkMs.length < 70; i++) {
      const x = -26 + r() * 52
      const z = -11 + r() * 40
      if (blocked(x, z)) continue
      const s = 0.8 + r() * 1.4
      darkMs.push(xf(x, 0.006, z, { sx: s, sz: s * (0.6 + r() * 0.6), ry: r() * Math.PI }))
    }
    const disc = new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2)
    const discDark = new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2)
    return {
      snow: instanced(disc, pencil(P.snow), snowMs),
      dark: instanced(discDark, pencil(P.grassDark), darkMs),
    }
  }, [])
  return (
    <>
      <primitive object={snow} />
      <primitive object={dark} />
    </>
  )
}

function FlowerBed({ x, z, seed }: { x: number; z: number; seed: number }) {
  const rimGeo = useMemo(() => new THREE.CylinderGeometry(0.95, 1.0, 0.22, 12), [])
  const soilGeo = useMemo(() => new THREE.CylinderGeometry(0.8, 0.8, 0.04, 12), [])
  const { flowers, bushes } = useMemo(() => {
    const r = rng(seed)
    const fMs: THREE.Matrix4[] = []
    const fCols: string[] = []
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * 0.62
      fMs.push(xf(Math.cos(a) * d, 0.3 + r() * 0.04, Math.sin(a) * d, { s: 0.8 + r() * 0.4 }))
      fCols.push(FLOWER_COLS[Math.floor(r() * FLOWER_COLS.length)] ?? P.pink)
    }
    const bMs: THREE.Matrix4[] = []
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      bMs.push(xf(Math.cos(a) * 1.0, 0.2, Math.sin(a) * 1.0, { sy: 0.8, s: 1 }))
    }
    return {
      flowers: instanced(new THREE.SphereGeometry(0.1, 6, 4), pencil('#ffffff'), fMs, fCols),
      bushes: instanced(new THREE.IcosahedronGeometry(0.3, 0), pencil(P.pine), bMs),
    }
  }, [seed])
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={rimGeo} material={pencil(P.stone)} position={[0, 0.11, 0]} castShadow receiveShadow />
      <mesh geometry={soilGeo} material={pencil(P.woodDark)} position={[0, 0.23, 0]} receiveShadow />
      <primitive object={flowers} />
      <primitive object={bushes} />
      <Collider x={x} z={z} r={1.0} />
    </group>
  )
}

/** Grass ground, paths, plaza, snow dusting, flowerbeds and far bank. */
export function Ground() {
  const plazaGeo = useMemo(() => new THREE.CylinderGeometry(PLAZA.r, PLAZA.r, 0.04, 28), [])
  const gw = GRASS.maxX - GRASS.minX
  const gd = GRASS.maxZ - GRASS.minZ
  const grassGeo = useMemo(() => new THREE.PlaneGeometry(gw, gd), [gw, gd])
  const farBankGeo = useMemo(() => new THREE.PlaneGeometry(FAR_BANK_WIDTH, 10), [])
  return (
    <group>
      <mesh
        geometry={grassGeo}
        material={pencil(P.grass)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(GRASS.minX + GRASS.maxX) / 2, 0, (GRASS.minZ + GRASS.maxZ) / 2]}
        receiveShadow
      />
      <mesh geometry={farBankGeo} material={pencil(P.grassDark)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -25]} receiveShadow />

      {PATHS.map((s, i) => (
        <PathStrip key={i} seg={s} />
      ))}
      <mesh geometry={plazaGeo} material={pencil(P.cobble)} position={[PLAZA.x, 0.02, PLAZA.z]} receiveShadow />
      <Pebbles />
      <Snowdrifts />

      {FLOWERBEDS.map((b, i) => (
        <FlowerBed key={i} x={b.x} z={b.z} seed={100 + i} />
      ))}
    </group>
  )
}
