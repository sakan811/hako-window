import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl } from './parts'

/** One waist-high stone garden lantern (tōrō-lite), about 1.1 m tall, centred on (x, z). */
function PathLantern({ x, z }: { x: number; z: number }) {
  const roofGeo = useMemo(() => new THREE.ConeGeometry(0.2, 0.16, 8), [])
  return (
    <group position={[x, 0, z]}>
      {/* stone base */}
      <Box size={[0.3, 0.04, 0.3]} pos={[0, 0.02, 0]} color={P.stoneShade} receive />
      <Box size={[0.22, 0.08, 0.22]} pos={[0, 0.08, 0]} color={P.stone} />
      {/* pale stone post */}
      <Cyl r={0.05} h={0.48} pos={[0, 0.36, 0]} color={P.stone} seg={8} />
      {/* stone ring under the paper cell */}
      <Cyl r={0.15} h={0.04} pos={[0, 0.62, 0]} color={P.stone} seg={10} />
      {/* glowing paper cell */}
      <Cyl r={0.11} h={0.26} pos={[0, 0.75, 0]} color={P.gold} lit={1.4} seg={10} />
      <Cyl r={0.15} h={0.03} pos={[0, 0.885, 0]} color={P.stone} seg={10} />
      {/* pointed cap with a snowy eave */}
      <mesh geometry={roofGeo} material={pencil(P.roof)} position={[0, 0.98, 0]} castShadow />
      <Cyl r={0.205} h={0.03} pos={[0, 0.915, 0]} color={P.snow} seg={8} />
      <Cyl r={0.015} h={0.06} pos={[0, 1.07, 0]} color={P.iron} seg={6} />
      <Collide x={x} z={z} r={0.25} />
    </group>
  )
}

/** Glowing stone garden lanterns that line the path to the star flyer (LAYOUT.pathLanterns). */
export function PathLanterns({ bounds }: { bounds?: Bounds }) {
  return (
    <>
      {LAYOUT.pathLanterns.map((l, i) => inBounds(bounds, l.x, l.z) && <PathLantern key={i} x={l.x} z={l.z} />)}
    </>
  )
}
