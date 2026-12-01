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
  { ax: -18, az: -10.5, bx: 18, bz: -10.5, w: 1.4 }, // riverside walkway
]

const FLOWERBEDS = [
  { x: -4.5, z: 7.5 },
  { x: 4.5, z: 7.5 },
  { x: -16, z: 2 },
  { x: 7.5, z: -7.5 },
]

const FLOWER_COLS = [P.pink, P.red, P.cream, P.gold, P.purple]

function distToSeg(px: number, pz: number, s: Seg): number {
  const dx = s.bx - s.ax
  const dz = s.bz - s.az
  const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - (s.ax + dx * t), pz - (s.az + dz * t))
}

/** True where decorative ground (snow, grass tufts) should be kept off. */
function blocked(x: number, z: number): boolean {
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.4) return true
  if (PATHS.some((s) => distToSeg(x, z, s) < s.w / 2 + 0.4)) return true
  return FLOWERBEDS.some((b) => Math.hypot(x - b.x, z - b.z) < 1.4)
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
    return {
      paths: instanced(new THREE.BoxGeometry(0.2, 0.03, 0.14), pencil(P.pathDark), pathMs),
      plaza: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), plazaMs),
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
    for (let i = 0; i < 600 && snowMs.length < 90; i++) {
      const x = -19 + r() * 38
      const z = -11 + r() * 28
      if (blocked(x, z)) continue
      const s = 0.35 + r() * 0.6
      snowMs.push(xf(x, 0.02, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    for (let i = 0; i < 600 && darkMs.length < 40; i++) {
      const x = -19 + r() * 38
      const z = -11 + r() * 28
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
  const grassGeo = useMemo(() => new THREE.PlaneGeometry(40, 30), [])
  const farBankGeo = useMemo(() => new THREE.PlaneGeometry(80, 10), [])
  return (
    <group>
      <mesh geometry={grassGeo} material={pencil(P.grass)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3]} receiveShadow />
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
