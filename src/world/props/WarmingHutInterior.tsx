import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Cyl, useDisposable } from './parts'
import type { V3 } from './parts'
import { LocalColliders } from './Enterable'

// WarmingHut-local frame (see WarmingHut.tsx): footprint 4.8 x 4.0 (x +-2.4, z +-2.0), door in +z wall at x = 0.
// Tall furniture sits against the -z and -x back walls (<= 2.25 m); camera-side (+x / +z) stays open.
const HUT_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // potbelly stove + firewood stack against -z wall
  [0.9, -1.45, 0.45],
  [1.85, -1.55, 0.3],
  // cocoa & mug table against -z wall
  [-1.35, -1.55, 0.38],
  // indoor bench along the -x side
  [-1.45, 0.45, 0.35],
]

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
      <Box size={[0.82, 0.11, 0.05]} pos={[0, 1.52, 0]} color={P.woodDark} />
      {[-0.26, 0, 0.26].map((px) => (
        <Cyl key={px} r={0.02} h={0.08} pos={[px, 1.52, 0.055]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={6} />
      ))}
      <group position={[-0.26, 1.46, 0.075]}>
        <Box size={[0.22, 0.5, 0.08]} pos={[0, -0.27, 0]} color={P.clay} />
        <Box size={[0.14, 0.08, 0.09]} pos={[0, -0.04, 0.01]} color={P.clayDeep} />
      </group>
      <group position={[0, 1.46, 0.075]}>
        <Box size={[0.1, 0.4, 0.045]} pos={[-0.03, -0.2, 0]} rot={[0, 0, 0.06]} color={P.tangerine} />
        <Box size={[0.09, 0.3, 0.045]} pos={[0.04, -0.16, 0.02]} rot={[0, 0, -0.08]} color={P.tangerine} />
      </group>
      <group position={[0.26, 1.46, 0.075]}>
        <Box size={[0.21, 0.46, 0.08]} pos={[0, -0.25, 0]} color={P.sageMist} />
        <Box size={[0.13, 0.08, 0.09]} pos={[0, -0.04, 0.01]} color={P.beige} />
      </group>
    </group>
  )
}

/** Cozy rink-side lodge interior: potbelly stove, firewood, cocoa counter, skate rack, rug and bench. */
export function WarmingHutInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const emberMat = useDisposable(() => glow(P.ember, 2.8).clone(), [])
  const flameMat = useDisposable(() => glow(P.flame, 3.2).clone(), [])
  const stovePoolMat = useDisposable(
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
  const lanternPoolMat = useDisposable(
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
  const baseEmberCol = useMemo(() => new THREE.Color(P.ember), [])
  const baseFlameCol = useMemo(() => new THREE.Color(P.flame), [])
  const flameRef = useRef<THREE.Mesh>(null)
  const stovePoolRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (motion.reduced) return
    const t = clock.elapsedTime
    const f1 = 0.86 + 0.14 * Math.sin(t * 6.4) + 0.06 * Math.sin(t * 14.1)
    const f2 = 0.88 + 0.12 * Math.sin(t * 4.7 + 0.9)
    emberMat.color.copy(baseEmberCol).multiplyScalar(2.8 * f2)
    flameMat.color.copy(baseFlameCol).multiplyScalar(3.2 * f1)
    if (stovePoolRef.current) {
      ;(stovePoolRef.current.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.02 * Math.sin(t * 1.3)
    }
    if (flameRef.current) flameRef.current.scale.set(0.95 + 0.08 * f1, 0.88 + 0.24 * f1, 1)
  })

  return (
    <group>
      {/* woven rug in the centre (layered >= 12 mm above floor top 0.06) */}
      <Box size={[2.2, 0.015, 1.6]} pos={[0.05, 0.072, 0.1]} color={P.redDeep} receive />
      <Box size={[1.85, 0.015, 1.25]} pos={[0.05, 0.086, 0.1]} color={P.cream} receive />

      {/* soft warm floor light pools beneath the stove firebox and cocoa table lantern */}
      <mesh ref={stovePoolRef} name="animated" geometry={poolGeo} material={stovePoolMat} position={[0.75, 0.108, -0.15]} scale={[1.7, 1, 1.7]} renderOrder={1} />
      <mesh name="animated" geometry={poolGeo} material={lanternPoolMat} position={[-0.85, 0.108, -0.95]} scale={[1.6, 1, 1.6]} renderOrder={1} />

      {/* cast-iron potbelly stove on a stone hearth pad against the -z wall */}
      <group position={[0.9, 0, -1.45]}>
        <Box size={[1.1, 0.05, 0.85]} pos={[0, 0.085, 0]} color={P.stoneShade} receive />
        <Cyl r={0.34} h={0.95} pos={[0, 0.62, 0]} color={P.iron} seg={12} />
        <Cyl r={0.38} h={0.07} pos={[0, 1.12, 0]} color={P.iron} seg={12} />
        {/* glowing flickering ember firebox facing +z */}
        <mesh name="animated" position={[0, 0.56, 0.31]} material={emberMat}>
          <boxGeometry args={[0.36, 0.34, 0.08]} />
        </mesh>
        <mesh ref={flameRef} name="animated" position={[0, 0.56, 0.34]} material={flameMat}>
          <boxGeometry args={[0.24, 0.2, 0.06]} />
        </mesh>
        {/* stove flue pipe (kept below 2.25 m) */}
        <Cyl r={0.09} h={1.08} pos={[0, 1.68, -0.05]} color={P.iron} seg={10} />
        {/* copper kettle on top */}
        <Cyl r={0.12} h={0.16} pos={[0.14, 1.23, 0.06]} color={P.carrot} seg={10} />
      </group>

      {/* wall coat-rack with winter coats & scarf on the standing -x wall near the entrance */}
      <CoatRack pos={[-2.22, 0, 1.15]} rotY={Math.PI / 2} />

      {/* firewood stack beside the stove */}
      <group position={[1.85, 0, -1.55]}>
        <Box size={[0.56, 0.06, 0.38]} pos={[0, 0.1, 0]} color={P.iron} />
        {[-0.14, 0, 0.14].map((lx) => (
          <Cyl key={`b${lx}`} r={0.065} h={0.34} pos={[lx, 0.2, 0]} rot={[Math.PI / 2, 0, 0]} color={P.woodDark} seg={8} />
        ))}
        {[-0.07, 0.07].map((lx) => (
          <Cyl key={`t${lx}`} r={0.065} h={0.34} pos={[lx, 0.32, 0]} rot={[Math.PI / 2, 0, 0]} color={P.wood} seg={8} />
        ))}
      </group>

      {/* hot cocoa & thermos table against the back-left (-z) wall */}
      <group position={[-1.35, 0, -1.55]}>
        <Box size={[1.25, 0.78, 0.55]} pos={[0, 0.45, 0]} color={P.woodDark} />
        <Box size={[1.32, 0.06, 0.62]} pos={[0, 0.87, 0]} color={P.wood} receive />
        {/* thermos, mugs and warm lantern */}
        <Cyl r={0.09} h={0.32} pos={[-0.38, 1.06, 0]} color={P.red} seg={10} />
        <Cyl r={0.06} h={0.12} pos={[-0.1, 0.96, 0.08]} color={P.cream} seg={8} />
        <Cyl r={0.06} h={0.12} pos={[0.08, 0.96, -0.04]} color={P.teal} seg={8} />
        <Box size={[0.16, 0.24, 0.16]} pos={[0.42, 1.02, 0]} color={P.warmLight} lit={2.4} />
        <Box size={[0.2, 0.04, 0.2]} pos={[0.42, 1.15, 0]} color={P.iron} />
      </group>

      {/* slim skate-drying rack mounted flat on the -x wall */}
      <group position={[-2.14, 0, -0.35]}>
        <Box size={[0.06, 1.1, 1.1]} pos={[0, 0.85, 0]} color={P.woodDark} />
        {[0.55, 1.0].map((sy) => (
          <group key={sy}>
            <Box size={[0.24, 0.04, 1.0]} pos={[0.12, sy, 0]} color={P.wood} />
            <Box size={[0.14, 0.14, 0.22]} pos={[0.12, sy + 0.09, -0.25]} color={P.cream} />
            <Box size={[0.14, 0.14, 0.22]} pos={[0.12, sy + 0.09, 0.25]} color={P.coatBlue} />
          </group>
        ))}
      </group>

      {/* indoor wooden bench facing +x toward the stove */}
      <group position={[-1.45, 0, 0.45]}>
        <Box size={[0.46, 0.06, 1.25]} pos={[0, 0.45, 0]} color={P.wood} receive />
        <Box size={[0.38, 0.04, 1.1]} pos={[0, 0.5, 0]} color={P.red} />
        {[-0.48, 0.48].map((lz) => (
          <Box key={lz} size={[0.38, 0.42, 0.08]} pos={[0, 0.24, lz]} color={P.woodDark} />
        ))}
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={HUT_COLLIDERS} />
    </group>
  )
}
