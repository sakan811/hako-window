import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Cyl, boxGeo, useDisposable } from './parts'
import type { V3 } from './parts'
import { LocalColliders } from './Enterable'

// Konbini-local frame (see Konbini.tsx): footprint 8 x 6 (x +-4, z +-3), door in the +z wall at x = 0.
// Standing walls: -z (drink coolers) and -x (the counter, ATM). Camera-side (+x / +z) furniture stays waist high. The +x wall and the front drop while you're inside.
const STOCK_COLORS = [P.red, P.coatBlue, P.bamboo, P.carrot, P.cream, P.teal, P.gold, P.pink] as const

type Item = { p: V3; s: V3; c: string }

/** Rows of small goods on a gondola shelf run centred at (cx, cz), `len` long along x. */
function gondolaStock(cx: number, cz: number, len: number, seed: number): Item[] {
  const out: Item[] = []
  const n = Math.floor(len / 0.34)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < n; i++) {
        if ((i + row * 2 + seed) % 6 === 0) continue
        const h = 0.18 + ((i + row) % 3) * 0.05
        out.push({
          p: [cx - len / 2 + 0.2 + i * 0.34, 0.32 + row * 0.42 + h / 2, cz + side * 0.2],
          s: [0.24, h, 0.16],
          c: STOCK_COLORS[(i * 3 + row + seed + (side > 0 ? 1 : 0)) % STOCK_COLORS.length] ?? P.cream,
        })
      }
    }
  }
  return out
}

const GONDOLAS = [
  { cx: -1.7, cz: -0.5, len: 2.0 },
  { cx: 1.8, cz: -0.5, len: 2.0 },
] as const
const STOCK = GONDOLAS.flatMap((g, i) => gondolaStock(g.cx, g.cz, g.len, i))
const GROUPS = STOCK_COLORS.map((c) => ({ c, items: STOCK.filter((it) => it.c === c) }))

// drinks in the back-wall coolers
const DRINKS: Item[] = [0, 1, 2].flatMap((row) =>
  Array.from({ length: 19 }, (_, i) => ({
    p: [-3.3 + i * 0.37, 0.42 + row * 0.5, -2.35] as V3,
    s: [0.15, 0.3, 0.15] as V3,
    c: STOCK_COLORS[(i * 5 + row * 3) % STOCK_COLORS.length] ?? P.cream,
  })),
)
const DRINK_GROUPS = STOCK_COLORS.map((c) => ({ c, items: DRINKS.filter((it) => it.c === c) }))

const KONBINI_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // gondola shelves
  ...GONDOLAS.flatMap((g) => [-0.7, 0, 0.7].map((o) => [g.cx + o, g.cz, 0.4] as const)),
  // checkout counter (x -2.2, z 0.2..2.2)
  ...[0.3, 0.75, 1.2, 1.65, 2.1].map((lz) => [-2.2, lz, 0.38] as const),
  // magazine bin (+x side), ATM (back -x wall)
  [3.35, 0.4, 0.4],
  [-3.45, -1.9, 0.4],
]

function BoxSet({ boxes, color }: { boxes: Item[]; color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3()
    boxes.forEach((b, i) => {
      m.compose(p.set(...b.p), q, s.set(...b.s))
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [boxes])
  return <instancedMesh ref={ref} args={[boxGeo([1, 1, 1]), pencil(color), boxes.length]} />
}

const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const bunGeo = new THREE.SphereGeometry(0.048, 8, 6)
const steamGeo = new THREE.SphereGeometry(0.032, 7, 5)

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
    g.addColorStop(0.45, 'rgba(255,255,255,0.4)')
    g.addColorStop(0.8, 'rgba(255,255,255,0.08)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  _poolTex = new THREE.CanvasTexture(c)
  return _poolTex
}

const BUN_SPOTS: readonly [number, number, number, string | null][] = [
  [-0.07, 0.145, -0.065, null],
  [0.07, 0.145, -0.065, P.tangerine],
  [-0.07, 0.145, 0.065, null],
  [0.07, 0.145, 0.065, P.clay],
  [-0.07, 0.285, -0.065, P.tangerine],
  [0.07, 0.285, -0.065, null],
  [-0.07, 0.285, 0.065, null],
  [0.07, 0.285, 0.065, P.tangerine],
]

/** Counter-top glass nikuman bun steamer with cream buns, warm interior glow and rising steam puffs. */
function NikumanCase({ pos }: { pos: V3 }) {
  const glassMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        color: P.coolLight,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    [],
  )
  const steamMats = useMemo(
    () =>
      Array.from(
        { length: 4 },
        () =>
          new THREE.MeshBasicMaterial({
            color: P.beige,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          }),
      ),
    [],
  )
  const steamRefs = useRef<(THREE.Mesh | null)[]>([])
  useEffect(() => () => steamMats.forEach((m) => m.dispose()), [steamMats])

  useFrame(({ clock }) => {
    if (motion.reduced) return
    const t = clock.elapsedTime
    for (let i = 0; i < 4; i++) {
      const m = steamRefs.current[i]
      if (!m) continue
      const u = (t * 0.38 + i * 0.25) % 1
      m.position.set(Math.sin(t * 1.4 + i * 1.7) * 0.045, 0.44 + u * 0.34, Math.cos(t * 1.1 + i * 2.1) * 0.035)
      const sc = 0.65 + u * 1.05
      m.scale.set(sc, sc * 0.85, sc)
      ;(m.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.48
    }
  })

  return (
    <group position={pos}>
      {/* steamer base + warm tangerine accent band */}
      <Box size={[0.36, 0.08, 0.34]} pos={[0, 0.04, 0]} color={P.cream} />
      <Box size={[0.37, 0.03, 0.35]} pos={[0, 0.055, 0]} color={P.tangerine} />
      {/* warm interior glow tray & back strip */}
      <Box size={[0.3, 0.02, 0.28]} pos={[0, 0.09, 0]} color={P.warmLight} lit={1.9} />
      <Box size={[0.02, 0.3, 0.28]} pos={[-0.14, 0.25, 0]} color={P.warmLight} lit={1.4} />
      {/* two wire racks */}
      {[0.115, 0.255].map((ry) => (
        <Box key={ry} size={[0.28, 0.014, 0.26]} pos={[0, ry, 0]} color={P.iron} />
      ))}
      {/* plump cream nikuman buns */}
      {BUN_SPOTS.map(([bx, by, bz, stamp], i) => (
        <group key={i} position={[bx, by, bz]}>
          <mesh geometry={bunGeo} material={pencil(P.beige)} scale={[1.05, 0.78, 1.05]} />
          {stamp && <Box size={[0.026, 0.012, 0.026]} pos={[0, 0.038, 0]} color={stamp} />}
        </group>
      ))}
      {/* corner posts & top cap */}
      {([-0.16, 0.16] as const).flatMap((cx) =>
        ([-0.15, 0.15] as const).map((cz) => <Box key={`${cx}${cz}`} size={[0.024, 0.32, 0.024]} pos={[cx, 0.24, cz]} color={P.iron} />),
      )}
      <Box size={[0.36, 0.03, 0.34]} pos={[0, 0.415, 0]} color={P.cream} />
      <Cyl r={0.045} h={0.02} pos={[0, 0.435, 0]} color={P.iron} seg={8} />
      {/* translucent glass enclosure */}
      <mesh position={[0, 0.24, 0]} material={glassMat} renderOrder={2}>
        <boxGeometry args={[0.33, 0.31, 0.31]} />
      </mesh>
      {/* rising animated steam puffs */}
      {steamMats.map((mat, i) => (
        <mesh
          key={i}
          ref={(m) => {
            steamRefs.current[i] = m
          }}
          name="animated"
          geometry={steamGeo}
          material={mat}
          position={[(i - 1.5) * 0.025, 0.48 + i * 0.075, (i % 2 ? 1 : -1) * 0.02]}
          renderOrder={3}
        />
      ))}
    </group>
  )
}

/** Shelves, drink coolers, checkout counter with oden pot and nikuman steamer, magazine rack and ATM. */
export function KonbiniInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const cool = useMemo(() => glow(P.coolLight, 0.75), [])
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
      {/* floor tiles: a lighter aisle strip */}
      <Box size={[1.4, 0.015, 5.4]} pos={[0.2, 0.0675, 0]} color={P.white} />

      {/* soft warm floor light pools beneath the counter steamer/oden and overhead aisle lights */}
      <mesh name="animated" geometry={poolGeo} material={warmPoolMat} position={[-1.25, 0.088, 1.2]} scale={[2.4, 1, 2.4]} renderOrder={1} />
      <mesh name="animated" geometry={poolGeo} material={warmPoolMat} position={[0.2, 0.088, -1.2]} scale={[2.5, 1, 2.5]} renderOrder={1} />
      <mesh name="animated" geometry={poolGeo} material={warmPoolMat} position={[0.2, 0.088, 0.75]} scale={[2.2, 1, 2.2]} renderOrder={1} />

      {/* drink coolers along the back wall */}
      <Box size={[7.3, 2.0, 0.55]} pos={[0, 1.06, -2.58]} color={P.iron} />
      <mesh position={[0, 1.1, -2.28]} material={cool} castShadow={false}>
        <boxGeometry args={[7.0, 1.7, 0.03]} />
      </mesh>
      {DRINK_GROUPS.map(({ c, items }) => (
        <BoxSet key={c} boxes={items} color={c} />
      ))}
      {[0.67, 1.17].map((sy) => (
        <Box key={sy} size={[7.0, 0.04, 0.2]} pos={[0, sy, -2.3]} color={P.iron} />
      ))}

      {/* gondola shelves */}
      {GONDOLAS.map((g, i) => (
        <group key={i} position={[g.cx, 0, g.cz]}>
          <Box size={[g.len, 0.12, 0.62]} pos={[0, 0.12, 0]} color={P.iron} />
          <Box size={[g.len, 0.05, 0.02]} pos={[0, 1.5, 0]} color={P.iron} />
          {[0.3, 0.72, 1.14].map((sy) => (
            <Box key={sy} size={[g.len, 0.04, 0.5]} pos={[0, sy, 0]} color={P.woodDark} />
          ))}
          <Box size={[0.06, 1.55, 0.6]} pos={[-g.len / 2, 0.78, 0]} color={P.iron} />
          <Box size={[0.06, 1.55, 0.6]} pos={[g.len / 2, 0.78, 0]} color={P.iron} />
          <Box size={[g.len * 0.9, 0.2, 0.05]} pos={[0, 1.6, 0.0]} color={i === 0 ? P.bamboo : i === 1 ? P.carrot : P.coatBlue} lit={1.3} />
        </group>
      ))}
      {GROUPS.map(({ c, items }) => (
        <BoxSet key={c} boxes={items} color={c} />
      ))}

      {/* checkout counter along the left wall: till, oden pot, tray of snacks, a tiny cat */}
      <Box size={[0.7, 1.0, 2.1]} pos={[-2.2, 0.55, 1.2]} color={P.cream} />
      <Box size={[0.85, 0.07, 2.25]} pos={[-2.2, 1.09, 1.2]} color={P.stone} />
      <Box size={[0.35, 0.28, 0.4]} pos={[-2.25, 1.27, 0.6]} color={P.iron} />
      <Box size={[0.3, 0.14, 0.34]} pos={[-2.2, 1.45, 0.6]} color={P.coolLight} lit={1.6} rot={[0, 0, 0.2]} />
      <NikumanCase pos={[-2.18, 1.125, 1.01]} />
      <Cyl r={0.3} h={0.26} pos={[-2.15, 1.26, 1.52]} color={P.stoneShade} seg={14} />
      <Cyl r={0.26} h={0.04} pos={[-2.15, 1.4, 1.52]} color={P.carrot} seg={14} lit={0.8} />
      <Box size={[0.5, 0.05, 0.4]} pos={[-2.2, 1.15, 2.0]} color={P.kraft} />
      <Box size={[0.12, 0.1, 0.08]} pos={[-2.3, 1.22, 2.0]} color={P.carrot} />
      <Box size={[0.12, 0.1, 0.08]} pos={[-2.1, 1.22, 2.0]} color={P.pink} />

      {/* low magazine bin on the +x side: waist height, so the camera sees the shoppers over it when the walls drop */}
      <group position={[3.35, 0, 0.4]}>
        <Box size={[0.5, 0.75, 0.9]} pos={[0, 0.375, 0]} color={P.woodDark} />
        {[0.3, 0.55].map((sy, i) => (
          <Box key={sy} size={[0.06, 0.26, 0.78]} pos={[-0.22, sy + 0.1, 0]} rot={[0, 0, -0.25]} color={STOCK_COLORS[i * 3 + 1] ?? P.cream} />
        ))}
      </group>
      {/* ATM against the back (-x) wall, between the drink coolers and the gondola, screen facing into the shop */}
      <group position={[-3.45, 0, -1.9]}>
        <Box size={[0.6, 1.7, 0.8]} pos={[0, 0.85, 0]} color={P.bamboo} />
        <Box size={[0.06, 0.45, 0.5]} pos={[0.31, 1.3, 0]} color={P.coolLight} lit={1.8} />
        <Box size={[0.2, 0.05, 0.4]} pos={[0.3, 0.98, 0]} color={P.iron} />
      </group>

      {/* welcome mat */}
      <Box size={[1.6, 0.012, 0.8]} pos={[0, 0.09, 2.4]} color={P.cocoa} />

      <LocalColliders x={x} z={z} rotY={rotY} list={KONBINI_COLLIDERS} />
    </group>
  )
}
