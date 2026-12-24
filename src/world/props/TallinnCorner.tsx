import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from '../scenery/util'
import { PragueTree } from './PragueTree'
import { Box, Collide, Cyl, Dots, localToWorld, useDisposable, type V3 } from './parts'

const TN = LAYOUT.tallinn
const { width: W, depth: D } = TN.pharmacy
const WALL_H = 4.0
const RISE = 3.2
const EAVE = 0.3
const F = D / 2
const PITCH = Math.atan2(RISE, W / 2)
const SLOPE = Math.hypot(W / 2, RISE) + EAVE
// under the cobbled plaza (30 mm), which it runs into
const Y_YARD = 0.018

/** One small-paned lit window in a stone frame, on the front wall. */
function Window({ x, y, w = 0.8, h = 1.05, shutters = false }: { x: number; y: number; w?: number; h?: number; shutters?: boolean }) {
  return (
    <group position={[x, y, F]}>
      <Box size={[w + 0.22, h + 0.22, 0.08]} pos={[0, 0, 0.03]} color={P.stone} />
      <Box size={[w, h, 0.05]} pos={[0, 0, 0.07]} color={P.warmLight} lit={1.5} />
      <Box size={[0.05, h, 0.04]} pos={[0, 0, 0.1]} color={P.woodDark} />
      {[-0.17, 0.17].map((k) => (
        <Box key={k} size={[w, 0.05, 0.04]} pos={[0, k * h, 0.1]} color={P.woodDark} />
      ))}
      <Box size={[w + 0.3, 0.07, 0.2]} pos={[0, h / 2 + 0.14, 0.08]} color={P.snow} />
      {shutters &&
        [-1, 1].map((s) => <Box key={s} size={[0.28, h + 0.1, 0.06]} pos={[s * (w / 2 + 0.27), 0, 0.06]} color={P.dustyGreen} />)}
    </group>
  )
}

/** Raeapteek, the old pharmacy on Tallinn's Town Hall Square: a pale merchant's house, steep gable to the square, stone portal, hoist beam and a mortar for a sign. */
function Raeapteek() {
  const { x, z, rotY } = TN.pharmacy
  const gable = useDisposable(() => {
    const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, RISE)])
    return new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }).translate(0, WALL_H, -F)
  }, [])
  const portal = useDisposable(() => {
    // a pointed Gothic arch
    const s = new THREE.Shape()
    s.moveTo(-0.72, 0)
    s.lineTo(-0.72, 1.55)
    s.quadraticCurveTo(-0.68, 2.2, 0, 2.62)
    s.quadraticCurveTo(0.68, 2.2, 0.72, 1.55)
    s.lineTo(0.72, 0)
    return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).translate(0, 0, F - 0.02)
  }, [])
  const mortar = useDisposable(() => new THREE.CylinderGeometry(0.2, 0.13, 0.28, 10), [])
  const tiles = useMemo(() => {
    const r = rng(1422)
    const ms: THREE.Matrix4[] = []
    const cs: string[] = []
    // rows of roof tiles, a few missing under the snow
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        for (let k = 0; k < 6; k++) {
          if (r() < 0.12) continue
          const d = 0.35 + (i / 7) * (SLOPE - 0.4)
          ms.push(
            xf(s * (Math.cos(PITCH) * d + Math.sin(PITCH) * 0.11), WALL_H + RISE - Math.sin(PITCH) * d + Math.cos(PITCH) * 0.11, -F + 0.3 + (k / 5) * (D - 0.6), { rz: -s * PITCH }),
          )
          cs.push(r() < 0.5 ? P.clay : r() < 0.5 ? P.clayLight : P.clayDeep)
        }
      }
    }
    return instanced(new THREE.BoxGeometry(0.44, 0.05, 0.5), pencil(P.white), ms, cs)
  }, [])
  const colliders: [number, number][] = []
  for (const lx of [-2.35, -1.2, 0, 1.2, 2.35]) for (const lz of [-0.85, 0.85]) colliders.push(localToWorld(x, z, rotY, lx, lz))

  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        <Box size={[W + 0.16, 0.36, D + 0.16]} pos={[0, 0.18, 0]} color={P.stoneShade} receive />
        <Box size={[W, WALL_H, D]} pos={[0, WALL_H / 2, 0]} color={P.beige} receive />
        <mesh geometry={gable} material={pencil(P.beige)} castShadow receiveShadow />
        {/* roof: two slopes, snow along the ridge, tiles below */}
        {[-1, 1].map((s) => (
          <group key={s} position={[0, WALL_H + RISE, 0]} rotation={[0, 0, -s * PITCH]}>
            <Box size={[SLOPE, 0.16, D + 0.4]} pos={[(s * SLOPE) / 2, 0, 0]} color={P.clay} />
            <Box size={[1.7, 0.12, D + 0.44]} pos={[s * 0.8, 0.13, 0]} color={P.snow} />
          </group>
        ))}
        <primitive object={tiles} />
        <Box size={[0.3, 0.14, D + 0.46]} pos={[0, WALL_H + RISE + 0.12, 0]} color={P.snow} />
        <Box size={[0.6, 1.5, 0.6]} pos={[1.5, WALL_H + 2.5, -0.7]} color={P.brick} />
        <Box size={[0.72, 0.12, 0.72]} pos={[1.5, WALL_H + 3.31, -0.7]} color={P.snow} />
        {/* a weather vane like the town hall's Old Thomas */}
        <Cyl r={0.03} h={1.0} pos={[0, WALL_H + RISE + 0.65, F - 0.1]} color={P.iron} seg={6} />
        <Box size={[0.12, 0.34, 0.1]} pos={[0, WALL_H + RISE + 1.2, F - 0.1]} color={P.gold} />
        <Box size={[0.4, 0.2, 0.03]} pos={[0.26, WALL_H + RISE + 1.28, F - 0.1]} color={P.gold} />

        {/* front: portal, windows, cornice, hoist beam under the gable */}
        <mesh geometry={portal} material={pencil(P.stone)} castShadow receiveShadow />
        <Box size={[1.02, 1.7, 0.08]} pos={[0, 0.95, F + 0.1]} color={P.dustyGreen} />
        <Box size={[0.04, 1.7, 0.03]} pos={[0, 0.95, F + 0.15]} color={P.woodDark} />
        <Box size={[0.7, 0.3, 0.05]} pos={[0, 2.0, F + 0.1]} color={P.goldLight} lit={1.5} />
        <Box size={[1.7, 0.2, 0.7]} pos={[0, 0.1, F + 0.4]} color={P.stone} receive />
        <Window x={-1.95} y={1.55} shutters />
        <Window x={1.95} y={1.55} shutters />
        {[-1.95, 0, 1.95].map((wx) => (
          <Window key={wx} x={wx} y={3.2} h={0.8} />
        ))}
        <Window x={0} y={WALL_H + 1.0} w={0.6} h={0.75} />
        <Box size={[W + 0.1, 0.12, 0.16]} pos={[0, WALL_H, F + 0.05]} color={P.stone} />
        <Box size={[0.16, 0.16, 0.9]} pos={[0, WALL_H + 2.0, F + 0.35]} color={P.woodDark} />
        <Cyl r={0.02} h={0.4} pos={[0, WALL_H + 1.76, F + 0.7]} color={P.kraft} seg={5} />

        {/* the pharmacy's sign: a gilded mortar and pestle on an iron arm */}
        <Box size={[0.06, 0.06, 0.9]} pos={[1.0, 2.75, F + 0.45]} color={P.iron} />
        <Cyl r={0.015} h={0.2} pos={[1.0, 2.63, F + 0.78]} color={P.iron} seg={5} />
        <mesh geometry={mortar} material={pencil(P.gold)} position={[1.0, 2.4, F + 0.78]} castShadow />
        <Cyl r={0.04} h={0.4} pos={[1.08, 2.6, F + 0.78]} rot={[0, 0, -0.4]} color={P.goldLight} seg={6} />
        {/* door lanterns */}
        {[-0.95, 0.95].map((lx) => (
          <Box key={lx} size={[0.16, 0.26, 0.16]} pos={[lx, 1.95, F + 0.14]} color={P.warmLight} lit={2.2} />
        ))}
      </group>
      {colliders.map(([cx, cz]) => (
        <Collide key={`${cx},${cz}`} x={cx} z={cz} r={0.75} />
      ))}
    </>
  )
}

const LEDGE = 0.86
const FIGURE_COLS = [P.pink, P.sageMist, P.goldLight, P.tangerine, P.cream]
const TABLE_BULBS: V3[] = Array.from({ length: 9 }, (_, i) => [-1.0 + i * 0.25, 2.02 - Math.sin((i / 8) * Math.PI) * 0.14, 0.32])

/** The pharmacy's marzipan table: painted figures in rows, a tray of loaves and an awning of bulbs. */
function MarzipanTable() {
  const { x, z, rotY } = TN.table
  const figures = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    const cs: string[] = []
    for (let i = 0; i < 9; i++) {
      for (let k = 0; k < 2; k++) {
        const s = 0.8 + ((i * 7 + k * 3) % 4) * 0.08
        ms.push(xf(-0.88 + i * 0.13, LEDGE + 0.06 * s, 0.02 + k * 0.16, { s }))
        cs.push(FIGURE_COLS[(i + k * 2) % FIGURE_COLS.length] ?? P.cream)
      }
    }
    return instanced(new THREE.SphereGeometry(0.06, 7, 5), pencil(P.white), ms, cs)
  }, [])
  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
        <Box size={[2.1, 0.08, 0.7]} pos={[0, LEDGE - 0.04, 0]} color={P.wood} receive />
        <Box size={[2.12, 0.5, 0.04]} pos={[0, LEDGE - 0.3, 0.35]} color={P.clay} kind="paper" />
        {[-0.95, 0.95].flatMap((lx) => [-0.27, 0.27].map((lz) => <Box key={`${lx}${lz}`} size={[0.08, LEDGE - 0.08, 0.08]} pos={[lx, (LEDGE - 0.08) / 2, lz]} color={P.woodDark} />))}
        {[-1, 1].map((s) => (
          <Box key={s} size={[0.07, 2.1, 0.07]} pos={[s * 1.05, 1.05, 0.31]} color={P.woodDark} />
        ))}
        <Dots points={TABLE_BULBS} material={glow(P.warmLight, 2.4)} radius={0.045} />
        <primitive object={figures} />
        <Box size={[0.62, 0.03, 0.42]} pos={[0.62, LEDGE + 0.015, 0.05]} color={P.gold} />
        {[0, 1, 2].map((i) => (
          <Box key={i} size={[0.13, 0.1, 0.32]} pos={[0.44 + i * 0.18, LEDGE + 0.08, 0.05]} color={i === 1 ? P.cocoa : P.cream} />
        ))}
      </group>
      {[-0.75, 0, 0.75].map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
        return <Collide key={lx} x={cx} z={cz} r={0.38} />
      })}
    </>
  )
}

/** A little of Tallinn in the south-west corner of the grove: the old pharmacy, its marzipan table and the Town Hall Square's tree. */
export function TallinnCorner() {
  const { yard } = TN
  const geo = useDisposable(() => new THREE.PlaneGeometry(yard.maxX - yard.minX, yard.maxZ - yard.minZ).rotateX(-Math.PI / 2), [])
  return (
    <>
      <mesh geometry={geo} material={pencil(P.path)} position={[(yard.minX + yard.maxX) / 2, Y_YARD, (yard.minZ + yard.maxZ) / 2]} receiveShadow />
      <Raeapteek />
      <MarzipanTable />
      <PragueTree at={TN.tree} scale={TN.tree.height / 12.2} />
    </>
  )
}
