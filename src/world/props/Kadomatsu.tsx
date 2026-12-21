import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Collide, Cyl } from './parts'

const STALKS: Array<{ x: number; h: number }> = [
  { x: -0.16, h: 1.15 },
  { x: 0, h: 1.45 },
  { x: 0.16, h: 1.0 },
]

/** New-year gate decoration: three slant-cut bamboo stalks tied with straw, pine sprigs at the foot, snow on top. */
function KadomatsuPiece({ x, z }: { x: number; z: number }) {
  const sprigGeo = useMemo(() => new THREE.ConeGeometry(0.17, 0.5, 6), [])
  return (
    <group position={[x, 0, z]}>
      <Cyl r={0.3} h={0.45} pos={[0, 0.225, 0]} color={P.wood} seg={12} />
      <Cyl r={0.32} h={0.05} pos={[0, 0.15, 0]} color={P.cream} seg={12} />
      <Cyl r={0.32} h={0.05} pos={[0, 0.33, 0]} color={P.cream} seg={12} />
      {STALKS.map((s) => (
        <group key={s.x}>
          <Cyl r={0.085} h={s.h} pos={[s.x, 0.45 + s.h / 2, 0]} color={P.bamboo} seg={8} />
          {/* slant-cut tip */}
          <Cyl r={0.07} h={0.06} pos={[s.x, 0.45 + s.h + 0.02, 0]} rot={[0.5, 0, 0]} color={P.cream} seg={8} />
        </group>
      ))}
      <Cyl r={0.2} h={0.07} pos={[0, 1.0, 0]} color={P.cream} seg={10} />
      {[-0.24, 0.24].map((sx, i) => (
        <mesh key={sx} geometry={sprigGeo} material={pencil(P.pine, { kind: 'foliage' })} position={[sx, 0.62, i === 0 ? 0.07 : -0.07]} rotation={[0, 0, sx > 0 ? -0.45 : 0.45]} castShadow />
      ))}
      <Cyl r={0.2} h={0.03} pos={[0, 0.48, 0]} color={P.snow} seg={10} />
      <Collide x={x} z={z} r={0.35} />
    </group>
  )
}

/** Kadomatsu pairs beside the torii gates (LAYOUT.kadomatsu). */
export function Kadomatsu() {
  return (
    <>
      {LAYOUT.kadomatsu.map((k, i) => (
        <KadomatsuPiece key={i} x={k.x} z={k.z} />
      ))}
    </>
  )
}
