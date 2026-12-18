import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Cyl } from '../props/parts'

const SK = LAYOUT.farSkyline

/** A row of narrow terraced houses on the far bank: snow roofs, lit windows, chimneys. */
function Terrace({ x, z }: { x: number; z: number }) {
  const cols = [P.clay, P.cream, P.beige, P.tangerine, P.sageMist]
  return (
    <group position={[x, 0, z]}>
      {cols.map((c, i) => (
        <group key={i} position={[i * 2.1, 0, 0]}>
          <Box size={[2.0, 3.2 + (i % 2) * 0.6, 2.4]} pos={[0, 1.6 + (i % 2) * 0.3, 0]} color={c} />
          <Box size={[2.2, 0.2, 2.6]} pos={[0, 3.3 + (i % 2) * 0.6, 0]} color={P.roof} />
          <Box size={[2.1, 0.1, 2.5]} pos={[0, 3.45 + (i % 2) * 0.6, 0]} color={P.snow} />
          <Box size={[0.4, 0.8, 0.4]} pos={[0.5, 3.8 + (i % 2) * 0.6, -0.4]} color={P.stoneShade} />
          {[0, 1].map((r) => (
            <Box key={r} size={[0.5, 0.6, 0.06]} pos={[0, 1.0 + r * 1.3, 1.22]} color={P.warmLight} lit={1.6} />
          ))}
        </group>
      ))}
    </group>
  )
}

/** St Paul's-style cathedral: a nave, a drum, a ribbed dome with a gold lantern and two bell towers. */
function Cathedral({ x, z }: { x: number; z: number }) {
  const dome = useMemo(() => new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), [])
  return (
    <group position={[x, 0, z]}>
      <Box size={[9, 3.4, 4.6]} pos={[0, 1.7, 0]} color={P.cream} />
      <Box size={[9.4, 0.3, 5]} pos={[0, 3.55, 0]} color={P.stoneShade} />
      {[-1.8, -0.6, 0.6, 1.8].map((cx) => (
        <Cyl key={cx} r={0.25} h={3.2} pos={[cx, 1.6, 2.5]} color={P.snow} seg={8} />
      ))}
      <Cyl r={2.7} h={2.2} pos={[0, 4.8, 0]} color={P.cream} seg={20} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return <Box key={i} size={[0.3, 1.1, 0.12]} pos={[Math.cos(a) * 2.72, 4.9, Math.sin(a) * 2.72]} rot={[0, -a + Math.PI / 2, 0]} color={P.warmLight} lit={1.5} />
      })}
      <mesh geometry={dome} material={pencil(P.sageMist)} position={[0, 5.9, 0]} castShadow />
      <Cyl r={0.45} h={1.0} pos={[0, 8.9, 0]} color={P.cream} seg={10} />
      <Cyl r={0.08} h={0.9} pos={[0, 9.8, 0]} color={P.gold} seg={6} />
      <mesh position={[0, 10.3, 0]} material={glow(P.goldLight, 1.4)}>
        <sphereGeometry args={[0.16, 8, 6]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 3.8, 0, 1.2]}>
          <Box size={[1.3, 6.2, 1.3]} pos={[0, 3.1, 0]} color={P.cream} />
          <Box size={[0.9, 1.4, 0.9]} pos={[0, 6.9, 0]} color={P.stone} />
          <Box size={[1.1, 0.12, 1.1]} pos={[0, 7.6, 0]} color={P.snow} />
        </group>
      ))}
    </group>
  )
}

/** The Shard: a tall faceted glass spire, lit from within. */
function Shard({ x, z }: { x: number; z: number }) {
  const geo = useMemo(() => new THREE.ConeGeometry(1.8, 17, 4, 1), [])
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={geo} material={pencil(P.sageMist)} position={[0, 8.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
      {[2, 5, 8, 11, 14].map((y) => (
        <Box key={y} size={[Math.max(0.3, 1.6 - y * 0.1), 0.18, Math.max(0.3, 1.6 - y * 0.1)]} pos={[0, y, 0]} color={P.warmLight} lit={1.2} />
      ))}
      <mesh position={[0, 17.2, 0]} material={glow(P.goldLight, 1.6)}>
        <sphereGeometry args={[0.12, 6, 4]} />
      </mesh>
    </group>
  )
}

/** Mount Fuji: a faceted snow-capped cone, the far east backdrop. */
function Fuji({ x, z }: { x: number; z: number }) {
  const { base, cap } = useMemo(
    () => ({
      base: new THREE.ConeGeometry(8, 14, 9, 1),
      cap: new THREE.ConeGeometry(3.5, 6, 9, 1),
    }),
    [],
  )
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={base} material={pencil(P.sageMist)} position={[0, 7, 0]} castShadow />
      <mesh geometry={cap} material={pencil(P.snow, { kind: 'snow' })} position={[0, 11, 0]} />
    </group>
  )
}

/** Far-bank skyline across the river: a London terrace, a cathedral and the Shard (west/centre), Mount Fuji (east). Backdrop only, no colliders. */
export function FarBankSkyline() {
  return (
    <group>
      <Terrace x={SK.terrace.x} z={SK.terrace.z} />
      <Cathedral x={SK.cathedral.x} z={SK.cathedral.z} />
      <Shard x={SK.shard.x} z={SK.shard.z} />
      <Fuji x={SK.fuji.x} z={SK.fuji.z} />
    </group>
  )
}
