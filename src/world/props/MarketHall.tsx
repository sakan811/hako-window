import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil, pencilGradient } from '../core/materials'
import { Box, Collide, Cyl } from './parts'
import type { V3 } from './parts'

const { x: HX, z: HZ } = LAYOUT.marketHall
const HALF_W = 7
const HALF_D = 3
const BASE_Y = 3.5
const APEX_Y = 5.5
const GLASS_T = 0.12
const ARC_N = 28
// Circular arc through (-HALF_W, BASE_Y), (0, APEX_Y), (HALF_W, BASE_Y).
const ARC_R = (HALF_W * HALF_W + (APEX_Y - BASE_Y) ** 2) / (2 * (APEX_Y - BASE_Y))
const ARC_CY = APEX_Y - ARC_R

const archY = (x: number, r: number = ARC_R) => ARC_CY + Math.sqrt(r * r - x * x)
const arcXs = Array.from({ length: ARC_N + 1 }, (_, k) => -HALF_W + (2 * HALF_W * k) / ARC_N)
const RIB_ZS = [-2.9, -1.45, 0, 1.45, 2.9]
const COLUMN_XS = [-6, -3, 0, 3, 6]
const LANTERNS: V3[] = [-4.5, -1.5, 1.5].flatMap((x) => [
  [x, 0, -1.5] as V3,
  [x, 0, 1.5] as V3,
])
const WALL_H = 1.1
const BACK_WALL_XS = Array.from({ length: 12 }, (_, i) => -6.6 + i * 1.2)
const SIDE_WALL_ZS = [0.3, 1.2, 2.1, 2.9]

export function MarketHall() {
  const glassGeo = useMemo(() => {
    const inner = ARC_R - GLASS_T
    const pts = [
      ...arcXs.map((x) => new THREE.Vector2(x, archY(x))),
      ...[...arcXs].reverse().map((x) => new THREE.Vector2(x, archY(x, inner))),
    ]
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: HALF_D * 2, bevelEnabled: false })
    g.translate(0, 0, -HALF_D)
    return g
  }, [])
  const glassMat = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        color: P.coolLight,
        gradientMap: pencilGradient(),
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )
  const ribGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(arcXs.map((x) => new THREE.Vector3(x, archY(x), 0)))
    return new THREE.TubeGeometry(curve, 80, 0.09, 6, false)
  }, [])

  return (
    <group position={[HX, 0, HZ]}>
      {/* cobbled floor under the hall */}
      <Box size={[HALF_W * 2, 0.06, HALF_D * 2]} pos={[0, 0.03, 0]} color={P.cobble} receive />

      {/* glass barrel vault */}
      <mesh geometry={glassGeo} material={glassMat} renderOrder={1} />
      {RIB_ZS.map((zc) => (
        <mesh key={zc} geometry={ribGeo} material={pencil(P.iron)} position={[0, 0, zc]} castShadow />
      ))}

      {/* low brick parapet on the camera-facing back and sides, so the inside stays visible */}
      <Box size={[HALF_W * 2, WALL_H, 0.3]} pos={[0, WALL_H / 2, 2.85]} color={P.red} receive />
      <Box size={[HALF_W * 2 + 0.1, 0.12, 0.42]} pos={[0, WALL_H + 0.06, 2.85]} color={P.stone} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.3, WALL_H, HALF_D]} pos={[s * 6.85, WALL_H / 2, 1.5]} color={P.red} />
      ))}

      {/* cream iron columns front and back hold up the vault; the front (-Z) is open */}
      {COLUMN_XS.map((x) => (
        <HallColumn key={x} x={x} z={-2.8} solid={Math.abs(x) > 1.5} />
      ))}
      {COLUMN_XS.map((x) => (
        <HallColumn key={`b${x}`} x={x} z={2.6} />
      ))}

      {/* hanging lantern globes */}
      {LANTERNS.map(([x, , z]) => (
        <Lantern key={`${x},${z}`} x={x} z={z} />
      ))}

      {/* colliders: back wall and side walls only, never the open front */}
      {BACK_WALL_XS.map((x) => (
        <Collide key={`bw${x}`} x={HX + x} z={HZ + 2.7} r={0.6} />
      ))}
      {[-1, 1].flatMap((s) =>
        SIDE_WALL_ZS.map((z) => <Collide key={`sw${s}${z}`} x={HX + s * 6.9} z={HZ + z} r={0.6} />),
      )}
    </group>
  )
}

function HallColumn({ x, z, solid = true }: { x: number; z: number; solid?: boolean }) {
  const top = archY(x) - GLASS_T
  const shaft = top - 0.35
  return (
    <>
      <Box size={[0.6, 0.2, 0.6]} pos={[x, 0.1, z]} color={P.cream} />
      <Cyl r={0.22} h={shaft} pos={[x, 0.2 + shaft / 2, z]} color={P.cream} seg={10} />
      <Box size={[0.56, 0.22, 0.56]} pos={[x, top - 0.15, z]} color={P.cream} />
      {solid && <Collide x={HX + x} z={HZ + z} r={0.3} />}
    </>
  )
}

function Lantern({ x, z }: { x: number; z: number }) {
  const top = archY(x) - 0.1
  const cy = top - 1.1
  const rodTop = top
  const rodBottom = cy + 0.22
  const globeGeo = useMemo(() => new THREE.SphereGeometry(0.22, 12, 10), [])
  return (
    <>
      <Cyl r={0.02} h={rodTop - rodBottom} pos={[x, (rodTop + rodBottom) / 2, z]} color={P.iron} seg={4} />
      <mesh position={[x, cy, z]} geometry={globeGeo} material={glow(P.warmLight, 2.4)} />
    </>
  )
}
