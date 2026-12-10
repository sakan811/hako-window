import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Cyl, Dots, useDisposable } from './parts'
import type { V3 } from './parts'
import { LocalColliders } from './Enterable'

// Pub-local frame (see Pub.tsx): footprint 8 x 6 (x +-4, z +-3), door in the +z wall at x = 0.
// Standing walls are -z (back, with the bar shelves) and +x (the fireplace wall).
const PUB_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // bar counter along x -3.2..0.6 at z = -0.7
  ...[-3.1, -2.6, -2.1, -1.6, -1.1, -0.6, -0.1, 0.4].map((lx) => [lx, -0.4, 0.38] as const),
  // fireplace + armchair
  [3.4, -0.9, 0.45],
  [3.4, -0.3, 0.45],
  [2.6, 0.2, 0.4],
  // two round tables and a corner barrel
  [-2.7, 1.9, 0.55],
  [2.5, 1.6, 0.55],
  [-3.3, -2.2, 0.4],
  // three stools around each round table (match Table below)
  ...[[-2.7, 1.9], [2.5, 1.6]].flatMap(([tx = 0, tz = 0]) =>
    [0.7, 2.4, 4.0].map((a) => [tx + Math.cos(a) * 0.9, tz + Math.sin(a) * 0.9, 0.22] as const),
  ),
]

const FAIRY: V3[] = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12
  return [-3.7 + t * 7.4, 2.4 - Math.sin(t * Math.PI) * 0.22, -2.78] as V3
})
const BOTTLE_COLORS = [P.pine, P.redDeep, P.gold, P.teal, P.cocoa, P.plum] as const
const BOTTLES = [0.4, 0.95, 1.5].flatMap((sy, row) =>
  Array.from({ length: 9 }, (_, i) => ({ x: -3.2 + i * 0.5 + (row % 2) * 0.12, y: sy, c: BOTTLE_COLORS[(i * 2 + row) % BOTTLE_COLORS.length] ?? P.pine })),
)
const HEARTH_LIGHT: V3[] = [[3.45, 0.32, -0.6]]

const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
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

function PintMug({ pos, color = P.tangerine }: { pos: V3; color?: string }) {
  return (
    <group position={pos}>
      <Cyl r={0.048} h={0.13} pos={[0, 0.065, 0]} color={color} seg={8} />
      <Cyl r={0.046} h={0.028} pos={[0, 0.142, 0]} color={P.beige} seg={8} />
      <Box size={[0.025, 0.075, 0.018]} pos={[0.055, 0.07, 0]} color={P.cream} />
    </group>
  )
}

function CoatRack({ pos, rotY = 0 }: { pos: V3; rotY?: number }) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* wooden mounting rail + brass pegs */}
      <Box size={[0.92, 0.12, 0.05]} pos={[0, 1.62, 0]} color={P.woodDark} />
      {[-0.3, 0, 0.3].map((px) => (
        <Cyl key={px} r={0.022} h={0.09} pos={[px, 1.62, 0.06]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={6} />
      ))}
      {/* hanging clay winter coat */}
      <group position={[-0.3, 1.56, 0.08]}>
        <Box size={[0.24, 0.56, 0.09]} pos={[0, -0.3, 0]} color={P.clay} />
        <Box size={[0.16, 0.1, 0.1]} pos={[0, -0.04, 0.01]} color={P.clayDeep} />
      </group>
      {/* draped tangerine scarf */}
      <group position={[0, 1.56, 0.08]}>
        <Box size={[0.11, 0.44, 0.05]} pos={[-0.03, -0.22, 0]} rot={[0, 0, 0.06]} color={P.tangerine} />
        <Box size={[0.1, 0.34, 0.05]} pos={[0.04, -0.18, 0.02]} rot={[0, 0, -0.08]} color={P.tangerine} />
      </group>
      {/* hanging sage-mist wool coat */}
      <group position={[0.3, 1.56, 0.08]}>
        <Box size={[0.23, 0.52, 0.09]} pos={[0, -0.28, 0]} color={P.sageMist} />
        <Box size={[0.15, 0.09, 0.1]} pos={[0, -0.04, 0.01]} color={P.beige} />
      </group>
    </group>
  )
}

function Table({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.1} h={0.78} pos={[0, 0.45, 0]} color={P.woodDark} seg={8} />
      <Cyl r={0.55} h={0.06} pos={[0, 0.84, 0]} color={P.wood} seg={16} />
      <Cyl r={0.12} h={0.16} pos={[0.1, 0.95, 0.05]} color={P.cream} seg={8} />
      <Cyl r={0.14} h={0.03} pos={[-0.18, 0.89, -0.15]} color={P.cream} seg={8} />
      <Box size={[0.06, 0.1, 0.06]} pos={[-0.18, 0.96, -0.15]} color={P.warmLight} lit={2.4} />
      {/* pint mugs and small dish of pub snacks */}
      <PintMug pos={[0.24, 0.87, -0.14]} color={P.carrot} />
      <PintMug pos={[-0.24, 0.87, 0.18]} color={P.tangerine} />
      <Cyl r={0.1} h={0.04} pos={[0.06, 0.89, 0.28]} color={P.clayLight} seg={10} />
      {[0.7, 2.4, 4.0].map((a) => (
        <group key={a} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
          <Cyl r={0.2} h={0.05} pos={[0, 0.5, 0]} color={P.red} seg={10} />
          <Cyl r={0.05} h={0.44} pos={[0, 0.25, 0]} color={P.woodDark} seg={6} />
        </group>
      ))}
    </group>
  )
}

/** Bar, bottle shelves, hearth, round tables, dartboard and fairy lights for the pub. */
export function PubInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const fairy = useMemo(() => glow(P.warmLight, 2.8), [])
  const fire = useDisposable(() => glow(P.flame, 3.2).clone(), [])
  const ember = useDisposable(() => glow(P.ember, 3.0).clone(), [])
  const hearthPoolMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: P.tangerine,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )
  const lampPoolMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: P.warmLight,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )
  const baseFireCol = useMemo(() => new THREE.Color(P.flame), [])
  const baseEmberCol = useMemo(() => new THREE.Color(P.ember), [])
  const emberBedRef = useRef<THREE.Mesh>(null)
  const emberOrbRef = useRef<THREE.Mesh>(null)
  const flameOrbRef = useRef<THREE.Mesh>(null)
  const hearthPoolRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (motion.reduced) return
    const t = clock.elapsedTime
    const f1 = 0.88 + 0.12 * Math.sin(t * 7.2) + 0.06 * Math.sin(t * 13.7)
    const f2 = 0.86 + 0.14 * Math.sin(t * 5.1 + 1.4) + 0.05 * Math.cos(t * 11.3)
    fire.color.copy(baseFireCol).multiplyScalar(3.2 * f1)
    ember.color.copy(baseEmberCol).multiplyScalar(3.0 * f2)
    if (hearthPoolRef.current) {
      const m = hearthPoolRef.current.material as THREE.MeshBasicMaterial
      m.opacity = 0.24 + 0.02 * Math.sin(t * 1.3)
    }
    if (emberBedRef.current) emberBedRef.current.scale.y = 0.9 + 0.16 * f2
    if (emberOrbRef.current) emberOrbRef.current.scale.setScalar(0.92 + 0.12 * f2)
    if (flameOrbRef.current) flameOrbRef.current.scale.set(1 - (f1 - 1) * 0.4, 0.92 + 0.28 * f1, 1 - (f1 - 1) * 0.4)
  })

  return (
    <group>
      {/* rug under the middle of the room */}
      <Box size={[3.2, 0.015, 2.2]} pos={[0.2, 0.0675, 1.1]} color={P.redDeep} />
      <Box size={[2.9, 0.015, 1.9]} pos={[0.2, 0.0825, 1.1]} color={P.plum} />

      {/* soft warm floor light pools beneath the hearth and pendant lamps */}
      <mesh ref={hearthPoolRef} name="animated" geometry={poolGeo} material={hearthPoolMat} position={[2.65, 0.078, -0.6]} scale={[2.5, 1, 2.5]} renderOrder={1} />
      {[-1.5, 1.5].map((px) => (
        <mesh key={px} name="animated" geometry={poolGeo} material={lampPoolMat} position={[px, 0.105, 1.0]} scale={[2.3, 1, 2.3]} renderOrder={1} />
      ))}

      {/* bar counter with brass rail, taps, pint mugs and glasses */}
      <Box size={[3.9, 1.0, 0.62]} pos={[-1.3, 0.55, -0.4]} color={P.woodDark} />
      <Box size={[4.1, 0.08, 0.8]} pos={[-1.3, 1.08, -0.4]} color={P.wood} />
      <Box size={[3.7, 0.05, 0.05]} pos={[-1.3, 0.28, 0.0]} color={P.gold} />
      {[-2.5, -2.1, -1.7].map((tx) => (
        <group key={tx} position={[tx, 1.12, -0.45]}>
          <Box size={[0.07, 0.3, 0.07]} pos={[0, 0.15, 0]} color={P.gold} />
          <Box size={[0.07, 0.07, 0.2]} pos={[0, 0.3, 0.1]} color={P.gold} />
        </group>
      ))}
      {[-0.9, -0.5, 0.1].map((gx, i) => (
        <Cyl key={gx} r={0.07} h={0.18} pos={[gx, 1.21, -0.25 + (i % 2) * 0.1]} color={i === 1 ? P.cream : P.carrot} seg={8} lit={i === 1 ? undefined : 0.9} />
      ))}
      {/* pint mugs & coasters on the bar */}
      <PintMug pos={[-1.25, 1.12, -0.18]} color={P.tangerine} />
      <PintMug pos={[-0.2, 1.12, -0.2]} color={P.gold} />
      <PintMug pos={[0.48, 1.12, -0.26]} color={P.carrot} />
      <Cyl r={0.08} h={0.015} pos={[-1.25, 1.128, -0.18]} color={P.kraft} seg={8} />
      <Cyl r={0.08} h={0.015} pos={[0.48, 1.128, -0.26]} color={P.kraft} seg={8} />

      {/* back wall: shelves of bottles, a mirror, a chalkboard */}
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 0.34, -2.62]} color={P.woodDark} />
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 0.9, -2.62]} color={P.woodDark} />
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 1.45, -2.62]} color={P.woodDark} />
      <Box size={[7.2, 0.08, 0.3]} pos={[0, 2.0, -2.62]} color={P.woodDark} />
      {BOTTLES.map((b, i) => (
        <Cyl key={i} r={0.07} h={0.38} pos={[b.x, b.y + 0.28, -2.64]} color={b.c} seg={6} />
      ))}
      <Box size={[1.3, 0.9, 0.05]} pos={[2.7, 1.45, -2.82]} color={P.woodDark} />
      <Box size={[1.15, 0.75, 0.06]} pos={[2.7, 1.45, -2.8]} color={P.night} />
      {[0.15, -0.05, -0.25].map((cy, i) => (
        <Box key={cy} size={[0.9 - i * 0.2, 0.04, 0.02]} pos={[2.7, 1.55 + cy, -2.76]} color={P.cream} />
      ))}
      <Dots points={FAIRY} material={fairy} radius={0.05} />

      {/* fireplace on the +x wall with flickering embers */}
      <Box size={[0.9, 2.4, 1.7]} pos={[3.55, 1.2, -0.6]} color={P.brick} />
      <Box size={[0.5, 1.0, 1.0]} pos={[3.4, 0.55, -0.6]} color={P.night} />
      <mesh ref={emberBedRef} name="animated" position={[3.2, 0.28, -0.6]} material={ember}>
        <boxGeometry args={[0.24, 0.22, 0.68]} />
      </mesh>
      <Box size={[1.1, 0.12, 1.9]} pos={[3.5, 1.62, -0.6]} color={P.woodDark} />
      <Box size={[0.12, 0.25, 0.12]} pos={[3.4, 1.8, -1.1]} color={P.warmLight} lit={2.2} />
      <Box size={[0.12, 0.25, 0.12]} pos={[3.4, 1.8, -0.1]} color={P.red} />
      <mesh ref={emberOrbRef} name="animated" position={[3.25, 0.36, -0.65]} material={ember}>
        <sphereGeometry args={[0.13, 8, 6]} />
      </mesh>
      <mesh ref={flameOrbRef} name="animated" position={[3.25, 0.52, -0.48]} material={fire}>
        <sphereGeometry args={[0.11, 8, 6]} />
      </mesh>
      <Dots points={HEARTH_LIGHT} material={fire} radius={0.07} />

      {/* wall coat-rack with winter coats & scarf on the standing +x wall near the entrance */}
      <CoatRack pos={[3.8, 0, 0.95]} rotY={-Math.PI / 2} />

      {/* armchair by the fire */}
      <group position={[2.6, 0, 0.2]}>
        <Box size={[0.8, 0.4, 0.8]} pos={[0, 0.25, 0]} color={P.redDeep} />
        <Box size={[0.8, 0.7, 0.18]} pos={[0.31, 0.6, 0]} color={P.red} rot={[0, 0, 0]} />
        <Box size={[0.14, 0.3, 0.8]} pos={[0, 0.5, 0.0]} color={P.redDeep} />
      </group>

      {/* round tables with stools */}
      <Table x={-2.7} z={1.9} />
      <Table x={2.5} z={1.6} />

      {/* corner barrel and a crate */}
      <Cyl r={0.38} h={0.9} pos={[-3.3, 0.5, -2.2]} color={P.wood} seg={12} />
      <Cyl r={0.4} h={0.05} pos={[-3.3, 0.7, -2.2]} color={P.iron} seg={12} />
      <Cyl r={0.4} h={0.05} pos={[-3.3, 0.32, -2.2]} color={P.iron} seg={12} />

      {/* pendant lamps */}
      {[-1.5, 1.5].map((px) => (
        <group key={px} position={[px, 0, 1.0]}>
          <Box size={[0.02, 0.5, 0.02]} pos={[0, 2.55, 0]} color={P.iron} />
          <Cyl r={0.2} h={0.18} pos={[0, 2.2, 0]} color={P.warmLight} seg={10} lit={2.4} />
        </group>
      ))}

      {/* dartboard on the fireplace wall, south of the hearth */}
      <group position={[3.8, 1.5, 1.9]} rotation={[0, -Math.PI / 2, 0]}>
        <Cyl r={0.28} h={0.05} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.night} seg={16} />
        <Cyl r={0.17} h={0.06} pos={[0, 0, 0.0]} rot={[Math.PI / 2, 0, 0]} color={P.red} seg={16} />
        <Cyl r={0.06} h={0.07} pos={[0, 0, 0.0]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={12} />
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={PUB_COLLIDERS} />
    </group>
  )
}

