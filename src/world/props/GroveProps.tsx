import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { clamp01 } from '../core/math'
import { motion } from '../core/motion'
import { instanced, rng, xf } from '../scenery/util'
import { MarketStall } from './MarketStall'
import { SnowmanFigure } from './Snowman'
import { Box, Collide, Cyl, Dots, localToWorld, ringPoints, starGeometry, useDisposable, type V3 } from './parts'

const GV = LAYOUT.grove

/** Log bench facing the tree: half a trunk on two stumps, a folded blanket and some snow. */
function LogBench({ x, z, rotY, i }: { x: number; z: number; rotY: number; i: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {[-0.7, 0.7].map((lx) => (
        <Cyl key={lx} r={0.2} h={0.36} pos={[lx, 0.18, 0]} color={P.woodDark} seg={8} />
      ))}
      <Box size={[2.0, 0.12, 0.5]} pos={[0, 0.42, 0]} color={P.wood} receive />
      <Box size={[2.0, 0.34, 0.08]} pos={[0, 0.74, -0.24]} rot={[-0.12, 0, 0]} color={P.wood} />
      {[-0.8, 0.8].map((lx) => (
        <Box key={lx} size={[0.09, 0.62, 0.08]} pos={[lx, 0.62, -0.26]} color={P.woodDark} />
      ))}
      <Box size={[1.9, 0.05, 0.12]} pos={[0, 0.93, -0.27]} color={P.snow} />
      <Box size={[0.5, 0.05, 0.52]} pos={[0.66, 0.5, 0]} color={i % 2 ? P.clayLight : P.sage} kind="paper" />
      {[-0.55, 0.55].map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
        return <Collide key={lx} x={cx} z={cz} r={0.45} />
      })}
    </group>
  )
}

const COALS: V3[] = [...ringPoints(7, 0.32, 0.72), ...ringPoints(4, 0.14, 0.77)]
/** Iron fire bowl on three legs, with a flickering flame. */
function FireBowl({ x, z }: { x: number; z: number }) {
  const flame = useRef<THREE.Group>(null)
  const bowl = useDisposable(() => new THREE.CylinderGeometry(0.62, 0.3, 0.34, 12), [])
  const outer = useDisposable(() => new THREE.ConeGeometry(0.28, 0.85, 7), [])
  const inner = useDisposable(() => new THREE.ConeGeometry(0.16, 0.52, 6), [])
  useFrame(({ clock }) => {
    const g = flame.current
    if (!g) return
    const t = clock.elapsedTime + x
    const k = motion.reduced ? 0.3 : 1
    g.scale.set(1 + Math.sin(t * 6.7) * 0.06 * k, 1 + (Math.sin(t * 8.9) * 0.1 + Math.sin(t * 3.4) * 0.07) * k, 1)
    g.rotation.y = t * 0.4
  })
  return (
    <group position={[x, 0, z]}>
      <Cyl r={1.0} h={0.14} pos={[0, 0.05, 0]} color={P.stoneShade} seg={16} receive />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2
        return <Cyl key={i} r={0.04} h={0.6} pos={[Math.cos(a) * 0.36, 0.3, Math.sin(a) * 0.36]} color={P.iron} seg={6} />
      })}
      <mesh geometry={bowl} material={pencil(P.iron)} position={[0, 0.56, 0]} castShadow />
      <Cyl r={0.54} h={0.04} pos={[0, 0.7, 0]} color={P.ember} lit={1.6} seg={12} />
      <Dots points={COALS} material={glow(P.tangerine, 2.2, { always: true })} radius={0.08} />
      <group ref={flame} name="animated" position={[0, 0.72, 0]}>
        <mesh geometry={outer} material={glow(P.tangerine, 1.2, { always: true })} position={[0, 0.42, 0]} />
        <mesh geometry={inner} material={glow(P.flame, 1.6)} position={[0, 0.24, 0]} />
      </group>
      <Collide x={x} z={z} r={0.6} />
    </group>
  )
}

/** Low timber podium with a carved back rail and a string of bulbs; the singers stand in front of it. */
function Podium() {
  const { x, z, rotY, width: W, depth: D } = GV.podium
  const bulbs = useMemo<V3[]>(() => Array.from({ length: 15 }, (_, i) => [-W / 2 + (W * i) / 14, 2.42 - Math.sin((i / 14) * Math.PI) * 0.3, -D / 2 + 0.12]), [W, D])
  const cols = Math.round(W / 0.8)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[W, 0.3, D]} pos={[0, 0.15, 0]} color={P.wood} receive />
      <Box size={[W + 0.1, 0.06, 0.1]} pos={[0, 0.31, D / 2]} color={P.woodDark} />
      <Box size={[W, 1.1, 0.1]} pos={[0, 0.85, -D / 2 + 0.06]} color={P.clay} />
      <Box size={[W + 0.1, 0.08, 0.2]} pos={[0, 1.44, -D / 2 + 0.06]} color={P.snow} />
      {[-1, 0, 1].map((i) => (
        <Box key={i} size={[1.1, 0.6, 0.04]} pos={[i * 1.55, 0.88, -D / 2 + 0.13]} color={P.cream} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box size={[0.14, 2.5, 0.14]} pos={[(s * W) / 2, 1.25, -D / 2 + 0.1]} color={P.woodDark} />
          <Cyl r={0.12} h={0.12} pos={[(s * W) / 2, 2.56, -D / 2 + 0.1]} color={P.snow} seg={8} />
        </group>
      ))}
      <Dots points={bulbs} material={glow(P.warmLight, 2.4)} radius={0.06} />
      {Array.from({ length: cols }, (_, i) => -W / 2 + (W * (i + 0.5)) / cols).flatMap((lx) =>
        [-D / 4, D / 4].map((lz) => {
          const [cx, cz] = localToWorld(x, z, rotY, lx, lz)
          return <Collide key={`${lx}${lz}`} x={cx} z={cz} r={0.5} />
        }),
      )}
    </group>
  )
}

/** Red letterbox for Father Christmas on a post, a roof of snow and a rack of cards beside it. */
function Letterbox() {
  const { x, z } = GV.letterbox
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.09} h={0.9} pos={[0, 0.45, 0]} color={P.woodDark} seg={8} />
      <Box size={[0.8, 0.7, 0.55]} pos={[0, 1.2, 0]} color={P.red} />
      <Box size={[0.46, 0.06, 0.06]} pos={[0, 1.36, 0.28]} color={P.iron} />
      <Box size={[0.5, 0.2, 0.03]} pos={[0, 1.13, 0.29]} color={P.cream} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.58, 0.07, 0.72]} pos={[s * 0.23, 1.68, 0]} rot={[0, 0, -s * 0.5]} color={P.snow} />
      ))}
      <Box size={[0.2, 0.2, 0.03]} pos={[0.58, 1.36, 0]} color={P.gold} />
      <Box size={[1.0, 0.07, 0.5]} pos={[1.3, 0.78, 0]} color={P.wood} />
      {[-0.4, 0.4].map((dx) => (
        <Box key={dx} size={[0.07, 0.76, 0.4]} pos={[1.3 + dx, 0.38, 0]} color={P.woodDark} />
      ))}
      {[P.cream, P.tangerine, P.sage].map((c, i) => (
        <Box key={c} size={[0.24, 0.02, 0.18]} pos={[1.0 + i * 0.29, 0.83, 0.02]} rot={[0, i * 0.4 - 0.4, 0]} color={c} kind="paper" />
      ))}
      <Collide x={x} z={z} r={0.5} />
      <Collide x={x + 1.0} z={z} r={0.4} />
      <Collide x={x + 1.6} z={z} r={0.4} />
    </group>
  )
}

/** Pine-clad arch over the lane from the main street, with a star and two lanterns. */
function PineArch() {
  const { halfWidth, archZ } = GV.lane
  const span = halfWidth + 0.35
  const star = useDisposable(() => starGeometry(0.5, 0.22, 0.12), [])
  const { boughs, bulbs, berries } = useMemo(() => {
    const r = rng(311)
    const bm: THREE.Matrix4[] = []
    const lm: THREE.Matrix4[] = []
    const cm: THREE.Matrix4[] = []
    const n = 74
    for (let i = 0; i <= n; i++) {
      // up one post, over the crown, down the other
      const t = i / n
      const a = Math.PI * clamp01((t - 0.27) / 0.46)
      const y = t < 0.27 ? 0.12 + (t / 0.27) * 2.68 : t > 0.73 ? 0.12 + ((1 - t) / 0.27) * 2.68 : 2.8 + Math.sin(a) * 1.5
      const x = -Math.cos(a) * span
      for (let k = 0; k < 3; k++) bm.push(xf(x + (r() - 0.5) * 0.2, y + (r() - 0.5) * 0.12, (r() - 0.5) * 0.3, { rx: r() * 6, ry: r() * 6, rz: r() * 6, s: 0.8 + r() * 0.5 }))
      if (i % 2 === 0) lm.push(xf(x + (r() - 0.5) * 0.3, y, 0.24))
      if (i % 3 === 0) cm.push(xf(x + (r() - 0.5) * 0.36, y + 0.08, 0.25 - r() * 0.5))
    }
    return {
      boughs: instanced(new THREE.ConeGeometry(0.17, 0.5, 5), pencil(P.pine, { kind: 'foliage' }), bm, undefined, true),
      bulbs: instanced(new THREE.SphereGeometry(0.055, 6, 4), glow(P.warmLight, 2.4), lm),
      berries: instanced(new THREE.SphereGeometry(0.07, 6, 4), pencil(P.red), cm),
    }
  }, [span])
  return (
    <group position={[0, 0, archZ]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * span, 0, 0]}>
          <Cyl r={0.12} h={2.9} pos={[0, 1.45, 0]} color={P.woodDark} seg={8} />
          <Cyl r={0.3} h={0.2} pos={[0, 0.1, 0]} color={P.stone} seg={10} />
          <Collide x={s * span} z={archZ} r={0.3} />
        </group>
      ))}
      <mesh geometry={star} material={glow(P.goldLight, 1.8)} position={[0, 4.4, 0.3]} />
      <primitive object={boughs} />
      <primitive object={bulbs} />
      <primitive object={berries} />
    </group>
  )
}

/** Everything round the great tree that is not the tree: the arch, benches, fire bowls, huts, podium, letterbox and snowmen. */
export function GroveProps() {
  return (
    <>
      <PineArch />
      {GV.benches.map((b, i) => (
        <LogBench key={i} {...b} i={i} />
      ))}
      {GV.fireBowls.map((f) => (
        <FireBowl key={f.x} x={f.x} z={f.z} />
      ))}
      {GV.stalls.map((s) => (
        <MarketStall key={s.x} {...s} />
      ))}
      <Podium />
      <Letterbox />
      {GV.snowmen.map((s, i) => (
        <SnowmanFigure key={i} {...s} hat={i ? 'bobble' : 'top'} scarf={i ? P.teal : P.tangerine} />
      ))}
    </>
  )
}
