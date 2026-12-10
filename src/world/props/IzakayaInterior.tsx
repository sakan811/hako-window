import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Chochin, Cyl, useDisposable } from './parts'
import type { V3 } from './parts'
import { LocalColliders } from './Enterable'

// Flagship Izakaya local frame (see Izakaya.tsx): footprint 7.6 x 4.4 (x +-3.8, z +-2.2), door in +z wall at x = 0.
// Tall furniture sits against the -z and -x back walls (<= 2.2 m); camera-side (+x / +z) stays open.
const IZAKAYA_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // hinoki counter along x -2.7..1.3 at z = -0.85
  ...[-2.5, -1.9, -1.3, -0.7, -0.1, 0.5, 1.1].map((lx) => [lx, -0.85, 0.35] as const),
  // three wooden counter stools
  [-2.1, -0.15, 0.2],
  [-0.9, -0.15, 0.2],
  [0.5, -0.15, 0.2],
  // sake barrel in the back-right corner
  [2.9, -1.5, 0.38],
]

const BOTTLE_COLORS = [P.pine, P.indigo, P.cream, P.redDeep, P.gold, P.teal] as const
const BOTTLES = [0.65, 1.25].flatMap((sy, row) =>
  Array.from({ length: 8 }, (_, i) => ({
    x: -2.6 + i * 0.52 + (row % 2) * 0.1,
    y: sy,
    c: BOTTLE_COLORS[(i * 2 + row) % BOTTLE_COLORS.length] ?? P.pine,
  })),
)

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

function CoatRack({ pos, rotY = 0 }: { pos: V3; rotY?: number }) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Box size={[0.88, 0.11, 0.05]} pos={[0, 1.56, 0]} color={P.woodDark} />
      {[-0.28, 0, 0.28].map((px) => (
        <Cyl key={px} r={0.02} h={0.08} pos={[px, 1.56, 0.055]} rot={[Math.PI / 2, 0, 0]} color={P.wood} seg={6} />
      ))}
      <group position={[-0.28, 1.5, 0.075]}>
        <Box size={[0.23, 0.52, 0.085]} pos={[0, -0.28, 0]} color={P.clay} />
        <Box size={[0.15, 0.09, 0.095]} pos={[0, -0.04, 0.01]} color={P.clayDeep} />
      </group>
      <group position={[0, 1.5, 0.075]}>
        <Box size={[0.1, 0.42, 0.045]} pos={[-0.03, -0.21, 0]} rot={[0, 0, 0.06]} color={P.tangerine} />
        <Box size={[0.09, 0.32, 0.045]} pos={[0.04, -0.17, 0.02]} rot={[0, 0, -0.08]} color={P.tangerine} />
      </group>
      <group position={[0.28, 1.5, 0.075]}>
        <Box size={[0.22, 0.48, 0.085]} pos={[0, -0.26, 0]} color={P.sageMist} />
        <Box size={[0.14, 0.08, 0.095]} pos={[0, -0.04, 0.01]} color={P.beige} />
      </group>
    </group>
  )
}

/** Omoide-yokocho walk-in izakaya interior: hinoki counter, charcoal yakitori grill, sake shelves, stools and lanterns. */
export function IzakayaInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const emberMat = useDisposable(() => glow(P.ember, 2.8).clone(), [])
  const flameMat = useDisposable(() => glow(P.flame, 3.0).clone(), [])
  const grillPoolMat = useDisposable(
    () =>
      new THREE.MeshBasicMaterial({
        map: poolTexture(),
        color: P.tangerine,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  )
  const lanternPoolMat = useDisposable(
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
  const baseEmberCol = useMemo(() => new THREE.Color(P.ember), [])
  const baseFlameCol = useMemo(() => new THREE.Color(P.flame), [])
  const emberRef = useRef<THREE.Mesh>(null)
  const flameRef = useRef<THREE.Mesh>(null)
  const grillPoolRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (motion.reduced) return
    const t = clock.elapsedTime
    const pulseE = 0.85 + 0.15 * Math.sin(t * 4.8) + 0.06 * Math.sin(t * 11.4)
    const pulseF = 0.84 + 0.16 * Math.sin(t * 7.6 + 1.1) + 0.07 * Math.cos(t * 15.2)
    emberMat.color.copy(baseEmberCol).multiplyScalar(2.8 * pulseE)
    flameMat.color.copy(baseFlameCol).multiplyScalar(3.0 * pulseF)
    if (grillPoolRef.current) {
      ;(grillPoolRef.current.material as THREE.MeshBasicMaterial).opacity = 0.23 + 0.04 * Math.sin(t * 5.2)
    }
    if (emberRef.current) emberRef.current.scale.y = 0.92 + 0.16 * pulseE
    if (flameRef.current) flameRef.current.scale.set(0.95 + 0.08 * pulseF, 0.88 + 0.28 * pulseF, 0.95 + 0.08 * pulseF)
  })

  return (
    <group>
      {/* woven tatami-style runner mat on the open aisle */}
      <Box size={[3.8, 0.015, 1.3]} pos={[0, 0.072, 0.85]} color={P.sage} receive />
      <Box size={[3.6, 0.015, 1.1]} pos={[0, 0.086, 0.85]} color={P.beige} receive />

      {/* soft warm floor light pools beneath the charcoal grill and wall lanterns */}
      <mesh ref={grillPoolRef} name="animated" geometry={poolGeo} material={grillPoolMat} position={[-1.75, 0.108, 0.15]} scale={[2.4, 1, 2.4]} renderOrder={1} />
      <mesh name="animated" geometry={poolGeo} material={lanternPoolMat} position={[0.85, 0.108, 0.35]} scale={[2.5, 1, 2.5]} renderOrder={1} />

      {/* hinoki wood counter with yakitori charcoal grill and sake flasks */}
      <Box size={[4.3, 0.94, 0.52]} pos={[-0.7, 0.53, -0.85]} color={P.woodDark} />
      <Box size={[4.45, 0.07, 0.64]} pos={[-0.7, 1.03, -0.85]} color={P.wood} receive />

      {/* charcoal yakitori grill on the left side of the counter with flickering binchotan embers */}
      <group position={[-1.75, 1.07, -0.85]}>
        <Box size={[1.05, 0.18, 0.42]} pos={[0, 0.09, 0]} color={P.iron} />
        <mesh ref={emberRef} name="animated" position={[0, 0.19, 0]} material={emberMat}>
          <boxGeometry args={[0.88, 0.05, 0.28]} />
        </mesh>
        <mesh ref={flameRef} name="animated" position={[0, 0.22, 0]} material={flameMat}>
          <boxGeometry args={[0.52, 0.04, 0.16]} />
        </mesh>
        {[-0.28, 0.04, 0.28].map((cx, i) => (
          <mesh key={cx} name="animated" position={[cx, 0.215, (i % 2 ? 1 : -1) * 0.04]} material={i === 1 ? flameMat : emberMat}>
            <boxGeometry args={[0.14, 0.04, 0.09]} />
          </mesh>
        ))}
        {[-0.25, 0, 0.25].map((sx) => (
          <Cyl key={sx} r={0.018} h={0.34} pos={[sx, 0.26, 0]} rot={[Math.PI / 2, 0, 0.15]} color={P.carrot} seg={6} />
        ))}
      </group>

      {/* sake flasks (tokkuri), ceramic ochoko cups, beer mug and tabletop clutter on the counter */}
      {[-0.4, 0.55].map((sx, i) => (
        <group key={sx} position={[sx, 1.07, -0.82]}>
          <Cyl r={0.055} h={0.18} pos={[0, 0.09, 0]} color={i === 0 ? P.cream : P.indigo} seg={8} />
          <Cyl r={0.032} h={0.05} pos={[0.14, 0.025, 0.06]} color={P.cream} seg={8} />
          <Cyl r={0.032} h={0.05} pos={[-0.14, 0.025, 0.08]} color={P.cream} seg={8} />
        </group>
      ))}
      {/* extra ceramic sake set + wooden masu cup + chopsticks */}
      <group position={[-0.88, 1.065, -0.74]}>
        <Cyl r={0.048} h={0.16} pos={[0, 0.08, 0]} color={P.sageMist} seg={8} />
        <Cyl r={0.028} h={0.045} pos={[0.11, 0.022, 0.06]} color={P.beige} seg={8} />
        <Box size={[0.07, 0.055, 0.07]} pos={[-0.12, 0.028, 0.05]} color={P.kraft} />
        <Box size={[0.18, 0.012, 0.012]} pos={[0.04, 0.01, 0.14]} rot={[0, 0.12, 0]} color={P.woodDark} />
        <Box size={[0.18, 0.012, 0.012]} pos={[0.04, 0.01, 0.165]} rot={[0, 0.08, 0]} color={P.woodDark} />
      </group>
      {/* frosted beer mug + small dish + soy sauce bottle */}
      <group position={[1.08, 1.065, -0.72]}>
        <Cyl r={0.048} h={0.13} pos={[0, 0.065, 0]} color={P.gold} seg={8} />
        <Cyl r={0.046} h={0.028} pos={[0, 0.142, 0]} color={P.beige} seg={8} />
        <Box size={[0.024, 0.075, 0.018]} pos={[0.054, 0.07, 0]} color={P.cream} />
      </group>
      <Cyl r={0.036} h={0.11} pos={[0.32, 1.12, -0.64]} color={P.clayDeep} seg={8} />
      <Cyl r={0.024} h={0.03} pos={[0.32, 1.19, -0.64]} color={P.clay} seg={8} />
      <Cyl r={0.09} h={0.03} pos={[-0.08, 1.08, -0.62]} color={P.teaGreen} seg={10} />
      <Box size={[0.36, 0.04, 0.26]} pos={[0.08, 1.09, -0.82]} color={P.redDeep} />
      <Box size={[0.22, 0.06, 0.16]} pos={[0.08, 1.13, -0.82]} color={P.beige} />

      {/* wall coat-rack with winter coats & scarf on the standing -x wall near the entrance */}
      <CoatRack pos={[-3.62, 0, 0.95]} rotY={Math.PI / 2} />

      {/* counter stools */}
      {[-2.1, -0.9, 0.5].map((sx) => (
        <group key={sx} position={[sx, 0, -0.15]}>
          <Cyl r={0.21} h={0.06} pos={[0, 0.46, 0]} color={P.wood} seg={10} />
          <Cyl r={0.17} h={0.03} pos={[0, 0.5, 0]} color={P.vermilion} seg={10} />
          <Cyl r={0.045} h={0.42} pos={[0, 0.23, 0]} color={P.woodDark} seg={6} />
        </group>
      ))}

      {/* back (-z) wall: sake bottle shelves, wooden menu plaques (fuda), and glowing wall lanterns */}
      {[0.6, 1.2].map((sy) => (
        <Box key={sy} size={[4.8, 0.06, 0.28]} pos={[-0.7, sy, -1.92]} color={P.woodDark} />
      ))}
      {BOTTLES.map((b, i) => (
        <Cyl key={i} r={0.06} h={0.34} pos={[b.x, b.y + 0.17, -1.92]} color={b.c} seg={6} />
      ))}
      {/* wooden menu plaques on the back-right wall */}
      {[1.65, 2.0, 2.35, 2.7].map((mx, i) => (
        <Box key={mx} size={[0.24, 0.65, 0.04]} pos={[mx, 1.55, -2.0]} color={i % 2 === 0 ? P.cream : P.beige} />
      ))}
      <Chochin pos={[-2.9, 1.85, -1.78]} />
      <Chochin pos={[1.35, 1.85, -1.78]} />

      {/* decorative komodaru sake barrel in the back-right corner */}
      <group position={[2.9, 0, -1.5]}>
        <Cyl r={0.36} h={0.78} pos={[0, 0.45, 0]} color={P.cream} seg={12} />
        <Cyl r={0.37} h={0.08} pos={[0, 0.25, 0]} color={P.indigo} seg={12} />
        <Cyl r={0.37} h={0.08} pos={[0, 0.65, 0]} color={P.vermilion} seg={12} />
        <Cyl r={0.34} h={0.04} pos={[0, 0.85, 0]} color={P.wood} seg={12} />
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={IZAKAYA_COLLIDERS} />
    </group>
  )
}
