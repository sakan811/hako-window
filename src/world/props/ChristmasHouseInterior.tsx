import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Collide, Cyl, Dots, starGeometry, useDisposable } from './parts'
import type { V3 } from './parts'

// Local frame: origin = house centre, floor y = 0, +z is the door side (camera side), +x east.
// Footprint is width x depth (10 x 8 -> x +-5, z +-4); inner wall faces sit ~0.15 m inside.

const sphereGeo = new THREE.SphereGeometry(1, 10, 8)
const coneGeo = new THREE.ConeGeometry(1, 1, 10)
const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const WALL_X = 4.78 // wall-hugging things (garlands, wreath) sit this far from the centre

let _poolTex: THREE.CanvasTexture | null = null
function poolTexture(): THREE.CanvasTexture | null {
  if (_poolTex || typeof document === 'undefined') return _poolTex
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.42)')
    g.addColorStop(0.8, 'rgba(255,255,255,0.08)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  _poolTex = new THREE.CanvasTexture(c)
  return _poolTex
}

// ---------- helpers ----------

type Collider = readonly [number, number, number] // local x, local z, radius

function swag(a: V3, b: V3, sag: number, n: number): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as V3
  })
}

// ---------- module constants ----------

const GARLAND_Y = 2.15
const ZS = [-3.7, -2.2, -0.7, 0.8, 2.3, 3.6]
const GARLAND_LINES: V3[][] = [
  [-4.75, -3.2, -1.65, -0.1, 1.45].map((x) => [x, GARLAND_Y, -3.78] as V3), // north, west of the chimney
  [3.55, 4.75].map((x) => [x, GARLAND_Y, -3.78] as V3), // north, east of the chimney
  ZS.map((z) => [-WALL_X, GARLAND_Y, z] as V3), // west wall
  ZS.map((z) => [WALL_X, GARLAND_Y, z] as V3), // east wall
  [-4.75, -3.2, -1.65].map((x) => [x, GARLAND_Y, 3.78] as V3), // south wall, left of the door
  [1.65, 3.2, 4.75].map((x) => [x, GARLAND_Y, 3.78] as V3), // south wall, right of the door
]

const TREE_TIERS = [
  { y: 0.3, h: 0.95, r: 1.0 },
  { y: 0.95, h: 0.9, r: 0.8 },
  { y: 1.55, h: 0.85, r: 0.6 },
  { y: 2.1, h: 0.6, r: 0.38 },
]

const BAUBLE_RED: V3[] = []
const BAUBLE_GOLD: V3[] = []
const BAUBLE_TEAL: V3[] = []
const TREE_LIGHTS: V3[] = []
TREE_TIERS.forEach((t, i) => {
  const n = 5 + (3 - i)
  for (let j = 0; j < n; j++) {
    const a = j * 2.399 + i * 1.3
    const f = 0.2 + ((j * 0.37 + i * 0.11) % 0.5)
    const rad = t.r * (1 - f) + 0.04
    const pt: V3 = [Math.cos(a) * rad, t.y + f * t.h, Math.sin(a) * rad]
    ;[BAUBLE_RED, BAUBLE_GOLD, BAUBLE_TEAL][j % 3].push(pt)
    const b = a + 1.1
    const f2 = 0.12 + ((j * 0.29 + i * 0.17) % 0.55)
    const rad2 = t.r * (1 - f2) + 0.03
    TREE_LIGHTS.push([Math.cos(b) * rad2, t.y + f2 * t.h, Math.sin(b) * rad2])
  }
})

const M_RED = pencil(P.red)
const M_GOLD = glow(P.gold, 1.6)
const M_TEAL = pencil(P.teal)
const M_TREE_LIGHT = glow(P.warmLight, 2.6)
const M_FAIRY_A = glow(P.warmLight, 2.8)
const M_FAIRY_B = glow(P.pink, 2.2)
const M_CANDLE_FLAME = glow(P.flame, 3)
const M_SNOW = pencil(P.snow)
const M_BERRY = pencil(P.red)

// Solid furniture colliders, local x, z, radius. Spots (2.5,-1), (-2.5,1), (0,0.5) stay free.
const COLLIDERS: Collider[] = [
  // fireplace
  [1.8, -3.35, 0.4],
  [2.5, -3.35, 0.4],
  [3.2, -3.35, 0.4],
  // bookshelf
  [-0.85, -3.55, 0.35],
  [-0.4, -3.55, 0.35],
  [0.05, -3.55, 0.35],
  // tree + presents
  [-3.9, -2.9, 0.65],
  [-3.0, -2.3, 0.33],
  [-2.85, -3.0, 0.3],
  [-3.3, -1.9, 0.25],
  // sofa (west wall)
  [-4.3, -1.2, 0.5],
  [-4.3, -0.5, 0.5],
  [-4.3, 0.2, 0.5],
  // armchair + side table
  [3.9, -2.3, 0.5],
  [4.0, -1.2, 0.28],
  // dining table + chairs
  [-3.3, 2.9, 0.5],
  [-2.7, 2.9, 0.5],
  [-2.1, 2.9, 0.5],
  [-4.05, 2.9, 0.25],
  [-1.35, 2.9, 0.25],
  [-3.2, 2.0, 0.25],
  // kitchen counter (east wall)
  [4.45, 1.7, 0.4],
  [4.45, 2.4, 0.4],
  [4.45, 3.1, 0.4],
  // cat bed
  [1.2, -2.7, 0.3],
]

// ---------- small pieces ----------

const MANTEL_BERRIES: V3[] = [
  [2.15, 1.4, -3.3],
  [2.5, 1.4, -3.3],
  [2.85, 1.4, -3.3],
]
const KETTLE_STEAM: V3[] = [
  [-0.2, 0.26, 0],
  [-0.23, 0.34, 0.02],
  [-0.19, 0.42, -0.01],
]
const JAR_COLS = [P.red, P.coatMustard, P.sage, P.cream] as const

function Present({ p, s, c, r, rot = 0 }: { p: V3; s: V3; c: string; r: string; rot?: number }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Box size={s} pos={[0, s[1] / 2, 0]} color={c} />
      <Box size={[0.06, s[1] + 0.012, s[2] + 0.012]} pos={[0, s[1] / 2, 0]} color={r} />
      <Box size={[s[0] + 0.012, s[1] + 0.012, 0.06]} pos={[0, s[1] / 2, 0]} color={r} />
      <Box size={[0.12, 0.06, 0.05]} pos={[0.03, s[1] + 0.03, 0]} rot={[0, 0.5, 0.4]} color={r} />
      <Box size={[0.12, 0.06, 0.05]} pos={[-0.03, s[1] + 0.03, 0]} rot={[0, -0.5, -0.4]} color={r} />
    </group>
  )
}

function Chair({ p, rot }: { p: V3; rot: number }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Box size={[0.44, 0.05, 0.44]} pos={[0, 0.45, 0]} color={P.wood} />
      <Box size={[0.44, 0.5, 0.05]} pos={[0, 0.72, -0.2]} color={P.wood} />
      <Box size={[0.36, 0.06, 0.02]} pos={[0, 0.82, -0.2]} color={P.woodDark} />
      <Box size={[0.38, 0.04, 0.38]} pos={[0, 0.5, 0.01]} color={P.red} />
      {([-1, 1] as const).flatMap((sx) =>
        ([-1, 1] as const).map((sz) => (
          <Cyl key={`${sx}${sz}`} r={0.025} h={0.45} pos={[sx * 0.18, 0.225, sz * 0.18]} color={P.woodDark} seg={6} />
        )),
      )}
    </group>
  )
}

function Mug({ p, c }: { p: V3; c: string }) {
  return (
    <group position={p}>
      <Cyl r={0.04} h={0.09} pos={[0, 0.045, 0]} color={c} seg={10} />
      <Cyl r={0.034} h={0.006} pos={[0, 0.09, 0]} color={P.cocoa} seg={10} />
      <Box size={[0.03, 0.05, 0.015]} pos={[0.055, 0.05, 0]} color={c} />
      <Box size={[0.02, 0.02, 0.02]} pos={[0.01, 0.105, 0.01]} color={P.cream} />
    </group>
  )
}

function Candle({ p, h = 0.18, c = P.cream }: { p: V3; h?: number; c?: string }) {
  return (
    <group position={p}>
      <Cyl r={0.035} h={h} pos={[0, h / 2, 0]} color={c} seg={8} />
      <mesh geometry={sphereGeo} material={M_CANDLE_FLAME} position={[0, h + 0.05, 0]} scale={[0.026, 0.05, 0.026]} />
    </group>
  )
}

function Stocking({ p, c }: { p: V3; c: string }) {
  return (
    <group position={p}>
      <Box size={[0.13, 0.3, 0.05]} pos={[0, 0.0, 0]} color={c} />
      <Box size={[0.2, 0.1, 0.05]} pos={[0.04, -0.17, 0]} color={c} />
      <Box size={[0.16, 0.06, 0.06]} pos={[0, 0.14, 0]} color={P.cream} />
    </group>
  )
}

// ---------- big pieces ----------

function Fireplace() {
  const flames = useRef<(THREE.Mesh | null)[]>([])
  const emberBedRef = useRef<THREE.Mesh>(null)
  const hearthPoolRef = useRef<THREE.Mesh>(null)
  const emberMat = useDisposable(() => glow(P.ember, 2.4).clone(), [])
  const hearthPoolMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: P.tangerine,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )
  const baseEmberCol = useMemo(() => new THREE.Color(P.ember), [])

  useFrame(({ clock }) => {
    if (motion.reduced) return
    const t = clock.elapsedTime
    flames.current.forEach((m, i) => {
      if (!m) return
      const k = 1 + 0.22 * Math.sin(t * 9 + i * 2.1) + 0.12 * Math.sin(t * 17 + i * 4.3)
      m.scale.set(m.userData.sx * (1 - (k - 1) * 0.4), m.userData.sy * k, m.userData.sx * (1 - (k - 1) * 0.4))
    })
    const pulse = 0.85 + 0.15 * Math.sin(t * 5.3) + 0.06 * Math.sin(t * 12.1)
    emberMat.color.copy(baseEmberCol).multiplyScalar(2.4 * pulse)
    if (hearthPoolRef.current) {
      ;(hearthPoolRef.current.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.05 * Math.sin(t * 5.8)
    }
    if (emberBedRef.current) emberBedRef.current.scale.y = 0.92 + 0.16 * pulse
  })
  const flameDefs: { p: V3; sx: number; sy: number; c: string }[] = [
    { p: [2.5, 0.42, -3.5], sx: 0.2, sy: 0.55, c: P.ember },
    { p: [2.32, 0.32, -3.45], sx: 0.14, sy: 0.38, c: P.flame },
    { p: [2.68, 0.3, -3.5], sx: 0.14, sy: 0.34, c: P.flame },
    { p: [2.5, 0.38, -3.48], sx: 0.1, sy: 0.4, c: P.warmLight },
  ]
  return (
    <group>
      {/* soft warm floor glow pool in front of the hearth */}
      <mesh ref={hearthPoolRef} name="animated" geometry={poolGeo} material={hearthPoolMat} position={[2.5, 0.115, -2.3]} scale={[1.9, 1, 1.9]} renderOrder={1} />
      {/* hearth slab and pillars */}
      <Box size={[2.5, 0.1, 0.9]} pos={[2.5, 0.05, -3.35]} color={P.stoneShade} receive />
      <Box size={[0.4, 1.2, 0.6]} pos={[1.7, 0.7, -3.5]} color={P.stone} />
      <Box size={[0.4, 1.2, 0.6]} pos={[3.3, 0.7, -3.5]} color={P.stone} />
      <Box size={[2.0, 0.3, 0.6]} pos={[2.5, 1.1, -3.5]} color={P.stone} />
      {/* stone block lines */}
      {[0.4, 0.8].map((y) => (
        <group key={y}>
          <Box size={[0.42, 0.03, 0.62]} pos={[1.7, y, -3.5]} color={P.stoneShade} />
          <Box size={[0.42, 0.03, 0.62]} pos={[3.3, y + 0.15, -3.5]} color={P.stoneShade} />
        </group>
      ))}
      <Box size={[0.03, 0.4, 0.62]} pos={[1.7, 0.6, -3.5]} color={P.stoneShade} />
      <Box size={[0.03, 0.4, 0.62]} pos={[3.3, 0.9, -3.5]} color={P.stoneShade} />
      {/* firebox back and flickering glowing embers */}
      <Box size={[1.2, 0.9, 0.08]} pos={[2.5, 0.55, -3.76]} color={P.nightDeep} />
      <mesh ref={emberBedRef} name="animated" position={[2.5, 0.12, -3.52]} material={emberMat}>
        <boxGeometry args={[1.1, 0.06, 0.45]} />
      </mesh>
      {[2.18, 2.52, 2.82].map((cx, i) => (
        <mesh key={cx} name="animated" position={[cx, 0.16, -3.44 + (i % 2) * 0.06]} material={emberMat} scale={[0.075, 0.045, 0.065]} geometry={sphereGeo} />
      ))}
      <Cyl r={0.06} h={0.95} pos={[2.5, 0.16, -3.62]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} />
      <Cyl r={0.055} h={0.8} pos={[2.5, 0.19, -3.42]} rot={[0.1, 0.5, Math.PI / 2]} color={P.cocoa} />
      {flameDefs.map((f, i) => (
        <mesh
          key={i}
          ref={(m) => {
            if (m) {
              m.userData.sx = f.sx
              m.userData.sy = f.sy
            }
            flames.current[i] = m
          }}
          name="animated" // flickering flame: scene audits skip it
          geometry={coneGeo}
          material={glow(f.c, i === 3 ? 3.2 : 2.6)}
          position={f.p}
          scale={[f.sx, f.sy, f.sx]}
        />
      ))}
      {/* chimney breast */}
      <Box size={[1.5, 0.87, 0.5]} pos={[2.5, 1.765, -3.6]} color={P.stone} />
      <Box size={[1.56, 0.06, 0.54]} pos={[2.5, 2.17, -3.6]} color={P.stoneShade} />
      {/* mantel */}
      <Box size={[2.5, 0.1, 0.7]} pos={[2.5, 1.28, -3.45]} color={P.woodDark} receive />
      <Box size={[2.4, 0.06, 0.06]} pos={[2.5, 1.2, -3.12]} color={P.wood} />
      {/* mantel decorations */}
      <Candle p={[1.5, 1.33, -3.5]} h={0.22} c={P.cream} />
      <Candle p={[3.5, 1.33, -3.5]} h={0.18} c={P.cream} />
      <Candle p={[3.3, 1.33, -3.4]} h={0.12} c={P.red} />
      <Candle p={[1.7, 1.33, -3.4]} h={0.14} c={P.red} />
      <Box size={[0.9, 0.06, 0.12]} pos={[2.5, 1.36, -3.3]} color={P.pine} />
      <Dots points={MANTEL_BERRIES} material={M_BERRY} radius={0.04} />
      {/* stockings */}
      <Stocking p={[1.9, 1.05, -3.08]} c={P.red} />
      <Stocking p={[2.5, 1.05, -3.08]} c={P.coatGreen} />
      <Stocking p={[3.1, 1.05, -3.08]} c={P.coatBlue} />
    </group>
  )
}

function ChristmasTree() {
  const starGeo = useMemo(() => starGeometry(0.17, 0.07, 0.05), [])
  return (
    <group position={[-3.9, 0, -2.9]}>
      <Cyl r={0.11} h={0.4} pos={[0, 0.2, 0]} color={P.woodDark} />
      {TREE_TIERS.map((t, i) => (
        <mesh
          key={i}
          geometry={coneGeo}
          material={pencil(i % 2 ? P.pineLight : P.pine)}
          position={[0, t.y + t.h / 2, 0]}
          scale={[t.r, t.h, t.r]}
          castShadow
        />
      ))}
      <mesh geometry={starGeo} material={glow(P.goldLight, 2.4)} position={[0, 2.72, 0]} />
      <Dots points={BAUBLE_RED} material={M_RED} radius={0.065} />
      <Dots points={BAUBLE_GOLD} material={M_GOLD} radius={0.06} />
      <Dots points={BAUBLE_TEAL} material={M_TEAL} radius={0.06} />
      <Dots points={TREE_LIGHTS} material={M_TREE_LIGHT} radius={0.035} />
    </group>
  )
}

function Bookshelf() {
  const books = useMemo(() => {
    const colors = [P.red, P.coatBlue, P.coatGreen, P.coatMustard, P.plum, P.teal, P.cream, P.coatRed]
    const out: { x: number; y: number; w: number; h: number; c: string; lean: number }[] = []
    ;[0.1, 0.57, 1.07, 1.57].forEach((sy, row) => {
      let x = -0.58
      for (let k = 0; k < 9 && x < 0.52; k++) {
        const w = k % 3 === 0 ? 0.09 : 0.06
        const h = 0.26 + ((k * 7 + row * 3) % 4) * 0.05
        if (row === 1 && k === 6) break // leave a gap for a little ornament
        out.push({ x: x + w / 2, y: sy + h / 2, w, h, c: colors[(k + row * 2) % colors.length], lean: k === 8 && row === 2 ? 0.3 : 0 })
        x += w + 0.01
      }
    })
    return out
  }, [])
  return (
    <group position={[-0.4, 0, -3.65]}>
      <Box size={[1.4, 2.0, 0.04]} pos={[0, 1.0, -0.15]} color={P.woodDark} />
      <Box size={[0.05, 2.0, 0.34]} pos={[-0.675, 1.0, 0]} color={P.wood} />
      <Box size={[0.05, 2.0, 0.34]} pos={[0.675, 1.0, 0]} color={P.wood} />
      {[0.07, 0.54, 1.04, 1.54, 1.99].map((y) => (
        <Box key={y} size={[1.4, 0.05, 0.36]} pos={[0, y, 0]} color={P.wood} />
      ))}
      {books.map((b, i) => (
        <Box key={i} size={[b.w, b.h, 0.22]} pos={[b.x, b.y, 0.01]} rot={[0, 0, b.lean]} color={b.c} />
      ))}
      {/* ornaments: a tiny snow globe and a little pine on the shelf */}
      <mesh geometry={sphereGeo} material={pencil(P.coolLight)} position={[0.18, 0.7, 0.02]} scale={0.07} />
      <Cyl r={0.06} h={0.03} pos={[0.18, 0.62, 0.02]} color={P.woodDark} />
      <mesh geometry={coneGeo} material={pencil(P.pine)} position={[0.35, 1.2, 0.02]} scale={[0.07, 0.16, 0.07]} />
    </group>
  )
}

function Sofa() {
  // origin at floor, front faces local +z
  return (
    <group position={[-4.3, 0, -0.5]} rotation={[0, Math.PI / 2, 0]}>
      <Box size={[2.0, 0.3, 0.85]} pos={[0, 0.25, 0]} color={P.coatGreen} />
      <Box size={[0.9, 0.15, 0.68]} pos={[-0.47, 0.47, 0.06]} color={P.pineLight} />
      <Box size={[0.9, 0.15, 0.68]} pos={[0.47, 0.47, 0.06]} color={P.pineLight} />
      <Box size={[2.0, 0.55, 0.2]} pos={[0, 0.62, -0.33]} color={P.coatGreen} />
      <Box size={[0.2, 0.5, 0.85]} pos={[-0.9, 0.5, 0]} color={P.coatGreen} />
      <Box size={[0.2, 0.5, 0.85]} pos={[0.9, 0.5, 0]} color={P.coatGreen} />
      {([-0.85, 0.85] as const).flatMap((sx) =>
        ([-0.35, 0.35] as const).map((sz) => <Cyl key={`${sx}${sz}`} r={0.04} h={0.1} pos={[sx, 0.05, sz]} color={P.woodDark} seg={6} />),
      )}
      {/* cushions */}
      <Box size={[0.38, 0.36, 0.1]} pos={[-0.65, 0.78, -0.18]} rot={[-0.25, 0.1, 0.12]} color={P.red} />
      <Box size={[0.34, 0.34, 0.1]} pos={[-0.3, 0.76, -0.2]} rot={[-0.25, -0.1, -0.1]} color={P.coatMustard} />
      <Box size={[0.36, 0.34, 0.1]} pos={[0.7, 0.76, -0.18]} rot={[-0.25, 0.15, 0.1]} color={P.pink} />
      {/* blanket draped over the right arm */}
      <Box size={[0.24, 0.05, 0.7]} pos={[0.9, 0.77, 0.05]} color={P.redDeep} />
      <Box size={[0.05, 0.3, 0.7]} pos={[1.03, 0.62, 0.05]} color={P.redDeep} />
    </group>
  )
}

function Armchair() {
  return (
    <group position={[3.9, 0, -2.3]} rotation={[0, -1.1, 0]}>
      <Box size={[0.85, 0.3, 0.85]} pos={[0, 0.25, 0]} color={P.coatMustard} />
      <Box size={[0.55, 0.14, 0.6]} pos={[0, 0.47, 0.07]} color={P.cream} />
      <Box size={[0.85, 0.7, 0.2]} pos={[0, 0.65, -0.33]} color={P.coatMustard} />
      <Box size={[0.17, 0.42, 0.85]} pos={[-0.34, 0.5, 0]} color={P.coatMustard} />
      <Box size={[0.17, 0.42, 0.85]} pos={[0.34, 0.5, 0]} color={P.coatMustard} />
      {([-0.35, 0.35] as const).flatMap((sx) =>
        ([-0.35, 0.35] as const).map((sz) => <Cyl key={`${sx}${sz}`} r={0.04} h={0.1} pos={[sx, 0.05, sz]} color={P.woodDark} seg={6} />),
      )}
      <Box size={[0.3, 0.3, 0.09]} pos={[0.1, 0.72, -0.18]} rot={[-0.25, 0.2, 0.15]} color={P.redDeep} />
    </group>
  )
}

function SideTable() {
  return (
    <group position={[4.0, 0, -1.2]}>
      <Cyl r={0.28} h={0.05} pos={[0, 0.5, 0]} color={P.wood} seg={14} />
      <Cyl r={0.04} h={0.48} pos={[0, 0.25, 0]} color={P.woodDark} seg={8} />
      <Cyl r={0.17} h={0.04} pos={[0, 0.02, 0]} color={P.woodDark} seg={10} />
      <Mug p={[-0.1, 0.525, 0.08]} c={P.cream} />
      <Box size={[0.2, 0.04, 0.15]} pos={[0.07, 0.545, 0.1]} rot={[0, 0.4, 0]} color={P.coatBlue} />
      {/* little lamp */}
      <Cyl r={0.05} h={0.04} pos={[0.08, 0.545, -0.1]} color={P.iron} seg={8} />
      <Cyl r={0.1} h={0.16} pos={[0.08, 0.645, -0.1]} color={P.warmLight} lit={1.6} seg={10} />
    </group>
  )
}

function DiningSet() {
  return (
    <>
      <group position={[-2.7, 0, 2.9]}>
        <Box size={[1.8, 0.07, 0.9]} pos={[0, 0.785, 0]} color={P.wood} receive />
        <Box size={[1.7, 0.1, 0.8]} pos={[0, 0.7, 0]} color={P.woodDark} />
        {([-0.8, 0.8] as const).flatMap((sx) =>
          ([-0.35, 0.35] as const).map((sz) => <Cyl key={`${sx}${sz}`} r={0.04} h={0.75} pos={[sx, 0.375, sz]} color={P.woodDark} seg={6} />),
        )}
        <Box size={[1.6, 0.006, 0.34]} pos={[0, 0.822, 0]} color={P.red} />
        {/* place settings */}
        {([[-0.7, 0], [0.7, 0], [-0.5, -0.28]] as const).map(([px, pz], i) => (
          <group key={i} position={[px, 0.825, pz]}>
            <Cyl r={0.14} h={0.016} pos={[0, 0.008, 0]} color={P.cream} seg={16} />
            <Cyl r={0.08} h={0.008} pos={[0, 0.018, 0]} color={P.pink} seg={12} />
          </group>
        ))}
        <group position={[0, 0.825, 0]}>
          <Mug p={[-0.45, 0, 0.18]} c={P.red} />
          <Mug p={[0.45, 0, 0.18]} c={P.teal} />
          <Mug p={[-0.2, 0, -0.3]} c={P.coatMustard} />
          <Candle p={[0, 0, -0.1]} h={0.15} />
          {/* gingerbread house */}
          <group position={[0.16, 0, 0.22]}>
            <Box size={[0.22, 0.12, 0.16]} pos={[0, 0.06, 0]} color={P.wood} />
            <Box size={[0.14, 0.012, 0.19]} pos={[-0.055, 0.145, 0]} rot={[0, 0, 0.75]} color={P.cocoa} />
            <Box size={[0.14, 0.012, 0.19]} pos={[0.055, 0.145, 0]} rot={[0, 0, -0.75]} color={P.cocoa} />
            <Box size={[0.2, 0.012, 0.01]} pos={[0, 0.125, 0.085]} color={P.snow} />
            <Box size={[0.04, 0.07, 0.01]} pos={[0, 0.035, 0.082]} color={P.redDeep} />
          </group>
          {/* plate of gingerbread men */}
          <group position={[-0.05, 0, 0.18]}>
            <Cyl r={0.1} h={0.012} pos={[0, 0.006, 0]} color={P.cream} seg={14} />
            {([[-0.04, 0], [0.04, 0.02], [0, -0.04]] as const).map(([cx, cz], i) => (
              <group key={i} position={[cx, 0.02, cz]} rotation={[0, i * 1.1, 0]}>
                <Box size={[0.025, 0.01, 0.05]} pos={[0, 0, 0]} color={P.wood} />
                <Box size={[0.05, 0.01, 0.018]} pos={[0, 0, 0.006]} color={P.wood} />
              </group>
            ))}
          </group>
        </group>
      </group>
      <Chair p={[-4.05, 0, 2.9]} rot={Math.PI / 2} />
      <Chair p={[-1.35, 0, 2.9]} rot={-Math.PI / 2} />
      <Chair p={[-3.2, 0, 2.0]} rot={0} />
    </>
  )
}

function KitchenCorner() {
  return (
    <group>
      {/* counter against the east wall (low, so it never hides anything) */}
      <Box size={[0.6, 0.9, 2.0]} pos={[4.45, 0.45, 2.4]} color={P.wood} />
      <Box size={[0.66, 0.06, 2.06]} pos={[4.45, 0.93, 2.4]} color={P.cream} receive />
      {[1.75, 2.4, 3.05].map((cz) => (
        <Box key={cz} size={[0.02, 0.62, 0.55]} pos={[4.145, 0.45, cz]} color={P.woodDark} />
      ))}
      {/* kettle */}
      <group position={[4.45, 0.96, 1.7]}>
        <Cyl r={0.12} h={0.17} pos={[0, 0.085, 0]} color={P.teal} seg={12} />
        <Cyl r={0.06} h={0.03} pos={[0, 0.185, 0]} color={P.teal} seg={10} />
        <Box size={[0.1, 0.03, 0.03]} pos={[-0.15, 0.13, 0]} rot={[0, 0, 0.5]} color={P.teal} />
        <Box size={[0.03, 0.12, 0.03]} pos={[0.12, 0.14, 0]} rot={[0, 0, -0.3]} color={P.goldLight} />
        <Dots points={KETTLE_STEAM} material={M_SNOW} radius={0.025} />
      </group>
      {/* gift-wrapping corner */}
      <group position={[4.45, 0.96, 2.7]}>
        <Cyl r={0.07} h={0.34} pos={[0, 0.07, 0.04]} rot={[Math.PI / 2, 0, 0]} color={P.kraft} seg={10} />
        <Cyl r={0.07} h={0.3} pos={[0.02, 0.07, 0.36]} rot={[Math.PI / 2, 0, 0]} color={P.pink} seg={10} />
        <Cyl r={0.045} h={0.08} pos={[-0.12, 0.04, -0.12]} color={P.red} seg={10} />
        <Box size={[0.3, 0.04, 0.3]} pos={[-0.08, 0.02, 0.62]} rot={[0, 0.3, 0]} color={P.kraft} />
        <Box size={[0.26, 0.16, 0.2]} pos={[0.08, 0.1, -0.2]} rot={[0, 0.2, 0]} color={P.teal} />
        <Box size={[0.04, 0.17, 0.21]} pos={[0.08, 0.1, -0.2]} rot={[0, 0.2, 0]} color={P.goldLight} />
      </group>
      {/* wall shelf with jars */}
      <Box size={[0.25, 0.05, 1.5]} pos={[4.7, 1.55, 2.4]} color={P.woodDark} />
      {[1.8, 2.15, 2.5, 2.85].map((sz, i) => (
        <Cyl key={sz} r={0.07} h={0.2} pos={[4.7, 1.67, sz]} color={JAR_COLS[i] ?? P.red} seg={8} />
      ))}
    </group>
  )
}

function CatBed() {
  return (
    <group position={[1.2, 0, -2.7]}>
      <Cyl r={0.3} h={0.12} pos={[0, 0.06, 0]} color={P.pink} seg={14} />
      <Cyl r={0.23} h={0.08} pos={[0, 0.1, 0]} color={P.cream} seg={14} />
      {/* sleeping cat */}
      <mesh geometry={sphereGeo} material={pencil(P.fur)} position={[0, 0.2, 0]} scale={[0.17, 0.1, 0.12]} castShadow />
      <mesh geometry={sphereGeo} material={pencil(P.fur)} position={[0.15, 0.2, 0.05]} scale={0.075} castShadow />
      <mesh geometry={coneGeo} material={pencil(P.fur)} position={[0.17, 0.28, 0.01]} scale={[0.025, 0.05, 0.025]} />
      <mesh geometry={coneGeo} material={pencil(P.fur)} position={[0.17, 0.28, 0.09]} scale={[0.025, 0.05, 0.025]} />
      <Box size={[0.2, 0.04, 0.05]} pos={[-0.16, 0.16, 0.12]} rot={[0, 0.5, 0]} color={P.carrot} />
    </group>
  )
}

function Rugs() {
  return (
    <group>
      {/* floor boards: planks plus a few seam lines */}
      <Box size={[9.6, 0.07, 7.6]} pos={[0, 0.035, 0]} color={P.floorWood} receive />
      {[-3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3].map((zz) => (
        <Box key={zz} size={[9.6, 0.004, 0.03]} pos={[0, 0.062, zz]} color={P.wood} />
      ))}
      {/* big living rug */}
      <Box size={[4.0, 0.03, 2.6]} pos={[0.3, 0.065, -0.2]} color={P.redDeep} receive />
      <Box size={[3.6, 0.03, 2.2]} pos={[0.3, 0.08, -0.2]} color={P.cream} receive />
      <Box size={[3.3, 0.03, 1.9]} pos={[0.3, 0.095, -0.2]} color={P.pine} receive />
      <Box size={[1.7, 0.03, 1.7]} pos={[0.3, 0.11, -0.2]} rot={[0, Math.PI / 4, 0]} color={P.red} receive />
      <Box size={[0.9, 0.03, 0.9]} pos={[0.3, 0.125, -0.2]} rot={[0, Math.PI / 4, 0]} color={P.goldLight} receive />
      {[-1.6, -1.3, -1.0, 1.0, 1.3, 1.6].map((dx) => (
        <Box key={dx} size={[0.05, 0.02, 0.18]} pos={[0.3 + dx * 1.3, 0.1, -1.6]} color={P.cream} />
      ))}
      {/* hearth rug */}
      <Box size={[1.6, 0.02, 0.5]} pos={[2.5, 0.07, -2.7]} color={P.cream} receive />
      <Box size={[1.5, 0.02, 0.4]} pos={[2.5, 0.085, -2.7]} color={P.coatBlue} receive />
    </group>
  )
}

function Garlands() {
  const { geos, warm, pink } = useMemo(() => {
    const geos: THREE.TubeGeometry[] = []
    const warm: V3[] = []
    const pink: V3[] = []
    let k = 0
    GARLAND_LINES.forEach((line) => {
      for (let i = 0; i < line.length - 1; i++) {
        const pts = swag(line[i], line[i + 1], 0.18, 8)
        geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 16, 0.045, 5, false))
        // bulbs hang slightly below the rope
        for (let j = 1; j < pts.length - 1; j += 1) {
          const q: V3 = [pts[j][0], pts[j][1] - 0.06, pts[j][2]]
          ;(k++ % 2 ? pink : warm).push(q)
        }
      }
    })
    return { geos, warm, pink }
  }, [])
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(P.pine)} />
      ))}
      <Dots points={warm} material={M_FAIRY_A} radius={0.04} />
      <Dots points={pink} material={M_FAIRY_B} radius={0.04} />
    </group>
  )
}

function Wreath() {
  const geo = useMemo(() => new THREE.TorusGeometry(0.28, 0.07, 6, 18), [])
  const berries: V3[] = useMemo(() => Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.05) * 0.28, Math.sin(i * 1.05) * 0.28, 0.07] as V3), [])
  return (
    // on the west wall above the sofa, face toward +x
    <group position={[-WALL_X, 1.55, -0.5]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={geo} material={pencil(P.pine)} castShadow />
      <Dots points={berries} material={M_BERRY} radius={0.035} />
      <Box size={[0.16, 0.08, 0.04]} pos={[-0.06, -0.28, 0.06]} rot={[0, 0, 0.5]} color={P.red} />
      <Box size={[0.16, 0.08, 0.04]} pos={[0.06, -0.28, 0.06]} rot={[0, 0, -0.5]} color={P.red} />
    </group>
  )
}

function HangingStars() {
  const geo = useMemo(() => starGeometry(0.14, 0.06, 0.04), [])
  const defs: { p: V3; r: number }[] = [
    { p: [-1.4, 1.95, 1.4], r: 0.3 },
    { p: [0.9, 1.9, 1.6], r: -0.4 },
    { p: [2.3, 2.0, 0.2], r: 0.2 },
    { p: [-0.6, 2.0, -1.4], r: -0.2 },
  ]
  return (
    <group>
      {defs.map((d, i) => (
        <group key={i} position={d.p} rotation={[0, d.r, 0]}>
          <mesh geometry={geo} material={glow(i % 2 ? P.goldLight : P.warmLight, 2.2)} />
          <Cyl r={0.004} h={0.7} pos={[0, 0.4, 0]} color={P.cream} seg={4} />
        </group>
      ))}
    </group>
  )
}

function CoatRack() {
  return (
    <group position={[-WALL_X, 0, 1.45]} rotation={[0, Math.PI / 2, 0]}>
      <Box size={[0.92, 0.12, 0.05]} pos={[0, 1.56, 0]} color={P.woodDark} />
      {[-0.3, 0, 0.3].map((px) => (
        <Cyl key={px} r={0.022} h={0.09} pos={[px, 1.56, 0.06]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={6} />
      ))}
      <group position={[-0.3, 1.5, 0.08]}>
        <Box size={[0.24, 0.54, 0.09]} pos={[0, -0.29, 0]} color={P.clay} />
        <Box size={[0.16, 0.09, 0.1]} pos={[0, -0.04, 0.01]} color={P.clayDeep} />
      </group>
      <group position={[0, 1.5, 0.08]}>
        <Box size={[0.11, 0.44, 0.05]} pos={[-0.03, -0.22, 0]} rot={[0, 0, 0.06]} color={P.tangerine} />
        <Box size={[0.1, 0.34, 0.05]} pos={[0.04, -0.18, 0.02]} rot={[0, 0, -0.08]} color={P.tangerine} />
      </group>
      <group position={[0.3, 1.5, 0.08]}>
        <Box size={[0.23, 0.5, 0.09]} pos={[0, -0.27, 0]} color={P.sageMist} />
        <Box size={[0.15, 0.09, 0.1]} pos={[0, -0.04, 0.01]} color={P.beige} />
      </group>
    </group>
  )
}

function InteriorLightPools() {
  const warmPoolMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: P.warmLight,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )
  return (
    <group>
      {/* soft warm pools under the hanging stars (above living rug top 0.14) and side-table lamp */}
      <mesh name="animated" geometry={poolGeo} material={warmPoolMat} position={[0.3, 0.155, -0.2]} scale={[3.0, 1, 3.0]} renderOrder={1} />
      <mesh name="animated" geometry={poolGeo} material={warmPoolMat} position={[3.65, 0.088, -1.1]} scale={[1.6, 1, 1.6]} renderOrder={1} />
    </group>
  )
}

// ---------- the interior ----------

export function ChristmasHouseInterior({ x, z }: { x: number; z: number; width: number; depth: number }) {
  return (
    <group position={[x, 0, z]}>
      <Rugs />
      <InteriorLightPools />
      <Fireplace />
      <ChristmasTree />
      <Present p={[-3.0, 0.06, -2.3]} s={[0.42, 0.3, 0.42]} c={P.coatBlue} r={P.goldLight} rot={0.3} />
      <Present p={[-3.0, 0.36, -2.3]} s={[0.24, 0.2, 0.24]} c={P.pink} r={P.cream} rot={0.8} />
      <Present p={[-2.85, 0.06, -3.0]} s={[0.36, 0.5, 0.36]} c={P.red} r={P.cream} rot={-0.2} />
      <Present p={[-3.3, 0.06, -1.9]} s={[0.3, 0.22, 0.3]} c={P.teal} r={P.goldLight} rot={0.6} />
      <Bookshelf />
      <Sofa />
      <Armchair />
      <SideTable />
      <DiningSet />
      <KitchenCorner />
      <CatBed />
      <Garlands />
      <Wreath />
      <CoatRack />
      <HangingStars />
      {COLLIDERS.map(([lx, lz, r], i) => (
        <Collide key={i} x={x + lx} z={z + lz} r={r} />
      ))}
    </group>
  )
}
