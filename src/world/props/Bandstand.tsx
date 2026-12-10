import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil, glow } from '../core/materials'
import { Box, Collide, Cyl, Dots, ringPoints } from './parts'
import type { V3 } from './parts'

// Local frame: origin at LAYOUT.bandstand, +z is the front (camera side).
const PLAT_R = 2.3
const PLAT_TOP = 0.4
const POST_R = 2.0
const POST_TOP = 2.9
const ROOF_R = 2.7
const ROOF_H = 1.1
const APEX_Y = POST_TOP + ROOF_H
const SNOW_H = 0.6
const SNOW_R = ((ROOF_R * SNOW_H) / ROOF_H) * 1.02
const EAVE_Y = 2.82

/** Point on a circle in the local XZ plane. 0 deg = +x, 90 deg = +z (front). */
function polar(deg: number, r: number): [number, number] {
  const a = (deg * Math.PI) / 180
  return [Math.cos(a) * r, Math.sin(a) * r]
}

// Seven posts; the 90 deg (front) post is left out, so 45..135 is the entrance.
const POST_ANGLES = [0, 45, 135, 180, 225, 270, 315]
// Collider posts: the three on the far (-z) side only.
const BACK_POSTS = [225, 270, 315]
// Bunting runs round the front-less perimeter in this order (wraps 360 -> 0).
const BUNTING_ORDER = [135, 180, 225, 270, 315, 360, 405]

const MUSIC_STANDS: Array<[number, number]> = [
  [-0.9, -0.45],
  [0, -0.75],
  [0.9, -0.45],
]

const BULBS: V3[] = ringPoints(8, 1.75, 2.55)

const BAYS = BUNTING_ORDER.slice(0, -1).map((a, i) => ({
  a: polar(a, POST_R),
  b: polar(BUNTING_ORDER[i + 1] ?? 0, POST_R),
}))

const FLAGS: Array<{ x: number; z: number; rot: number; red: boolean }> = []
BAYS.forEach(({ a, b }, bi) => {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const rot = Math.atan2(-dz, dx)
  for (const t of [0.2, 0.5, 0.8]) {
    FLAGS.push({ x: a[0] + dx * t, z: a[1] + dz * t, rot, red: (bi + Math.round(t * 10)) % 2 === 0 })
  }
})

function flagShape(): THREE.Shape {
  const s = new THREE.Shape()
  s.moveTo(-0.07, 0)
  s.lineTo(0.07, 0)
  s.lineTo(0, -0.15)
  s.closePath()
  return s
}

/** Victorian octagonal carol bandstand: raised wooden platform, iron posts, snowy cone roof, glowing bulbs, bunting. */
export function Bandstand() {
  const { x, z } = LAYOUT.bandstand
  const roofGeo = useMemo(() => new THREE.ConeGeometry(ROOF_R, ROOF_H, 8), [])
  const snowGeo = useMemo(() => new THREE.ConeGeometry(SNOW_R, SNOW_H, 8), [])
  const flagGeo = useMemo(() => new THREE.ShapeGeometry(flagShape()), [])
  const bulbGlow = useMemo(() => glow(P.warmLight, 3), [])

  return (
    <group position={[x, 0, z]}>
      {/* platform and entry steps (front, +z) */}
      <Cyl r={PLAT_R} h={PLAT_TOP} pos={[0, PLAT_TOP / 2, 0]} color={P.wood} seg={8} receive />
      <Box size={[1.1, 0.13, 0.32]} pos={[0, 0.065, 2.66]} color={P.woodDark} receive />
      <Box size={[1.1, 0.27, 0.25]} pos={[0, 0.135, 2.375]} color={P.wood} receive />

      {/* iron posts */}
      {POST_ANGLES.map((a) => {
        const [px, pz] = polar(a, POST_R)
        return <Cyl key={a} r={0.06} h={POST_TOP - PLAT_TOP} pos={[px, PLAT_TOP + (POST_TOP - PLAT_TOP) / 2, pz]} color={P.iron} seg={8} />
      })}

      {/* cone roof with a snow band and gold finial */}
      <mesh geometry={roofGeo} material={pencil(P.roofBlue)} position={[0, POST_TOP + ROOF_H / 2, 0]} castShadow />
      <mesh geometry={snowGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, APEX_Y - SNOW_H / 2, 0]} castShadow />
      <Cyl r={0.05} h={0.25} pos={[0, APEX_Y + 0.12, 0]} color={P.gold} seg={6} />

      {/* glowing bulbs hanging under the roof */}
      <Dots points={BULBS} material={bulbGlow} radius={0.07} />

      {/* bunting: string between posts, flags hanging from it (double-sided) */}
      {BAYS.map(({ a, b }, i) => {
        const dx = b[0] - a[0]
        const dz = b[1] - a[1]
        const len = Math.hypot(dx, dz)
        return (
          <Box
            key={`string-${i}`}
            size={[len, 0.015, 0.015]}
            pos={[(a[0] + b[0]) / 2, EAVE_Y, (a[1] + b[1]) / 2]}
            rot={[0, Math.atan2(-dz, dx), 0]}
            color={P.woodDark}
          />
        )
      })}
      {FLAGS.map((f, i) => {
        const mat = pencil(f.red ? P.tangerine : P.beige, { kind: 'paper' })
        return (
          <group key={`flag-${i}`} position={[f.x, EAVE_Y, f.z]} rotation={[0, f.rot, 0]}>
            <mesh geometry={flagGeo} material={mat} />
            <mesh geometry={flagGeo} material={mat} rotation={[0, Math.PI, 0]} />
          </group>
        )
      })}

      {/* music stands facing the audience (+z) */}
      {MUSIC_STANDS.map(([sx, sz], i) => (
        <group key={`stand-${i}`}>
          <Box size={[0.36, 0.03, 0.16]} pos={[sx, PLAT_TOP + 0.015, sz]} color={P.iron} />
          <Cyl r={0.02} h={0.95} pos={[sx, PLAT_TOP + 0.475, sz]} color={P.iron} seg={6} />
          <Box size={[0.42, 0.3, 0.025]} pos={[sx, PLAT_TOP + 1.0, sz]} rot={[0.3, 0, 0]} color={P.cream} />
        </group>
      ))}

      {/* carol-sheet board on the front-left of the platform */}
      <group position={[-0.95, PLAT_TOP, 1.0]}>
        <Cyl r={0.03} h={1.0} pos={[-0.3, 0.5, 0]} color={P.woodDark} seg={6} />
        <Cyl r={0.03} h={1.0} pos={[0.3, 0.5, 0]} color={P.woodDark} seg={6} />
        <Box size={[0.86, 0.62, 0.03]} pos={[0, 1.05, 0]} color={P.woodDark} />
        <Box size={[0.72, 0.5, 0.02]} pos={[0, 1.05, 0.02]} color={P.beige} />
        {[1.17, 1.07, 0.97].map((ly) => (
          <Box key={ly} size={[0.5, 0.03, 0.01]} pos={[0, ly, 0.035]} color={P.clayDeep} />
        ))}
      </group>

      {/* colliders: three far-side posts only */}
      {BACK_POSTS.map((a) => {
        const [px, pz] = polar(a, POST_R)
        return <Collide key={a} x={x + px} z={z + pz} r={0.25} />
      })}
    </group>
  )
}
