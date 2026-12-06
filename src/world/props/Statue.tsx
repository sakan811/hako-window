import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl } from './parts'

/** Stone figure in a long coat on a stepped plinth, holding a glowing lantern, with snow on the shoulders and plinth. */
export function Statue() {
  const { x, z } = LAYOUT.statue
  const skirtGeo = useMemo(() => new THREE.CylinderGeometry(0.3, 0.44, 0.9, 12), [])
  const torsoGeo = useMemo(() => new THREE.CylinderGeometry(0.22, 0.27, 0.6, 12), [])
  const headGeo = useMemo(() => new THREE.SphereGeometry(0.17, 14, 10), [])
  const snowCapGeo = useMemo(() => new THREE.SphereGeometry(0.2, 12, 8), [])

  return (
    <group position={[x, 0, z]}>
      {/* stepped plinth: wide base, narrower step, pedestal */}
      <Box size={[2.0, 0.25, 2.0]} pos={[0, 0.125, 0]} color={P.stoneShade} receive />
      <Box size={[1.6, 0.25, 1.6]} pos={[0, 0.375, 0]} color={P.stone} receive />
      <Box size={[1.2, 1.1, 1.2]} pos={[0, 1.05, 0]} color={P.stone} receive />

      {/* snow dusting on the plinth ledges and pedestal top */}
      <Box size={[1.9, 0.03, 0.2]} pos={[0, 0.265, 0.9]} color={P.snow} />
      <Box size={[1.9, 0.03, 0.2]} pos={[0, 0.265, -0.9]} color={P.snow} />
      <Box size={[1.5, 0.03, 0.18]} pos={[0, 0.515, 0.7]} color={P.snow} />
      <Box size={[1.1, 0.04, 1.1]} pos={[0, 1.62, 0]} color={P.snow} />

      {/* long coat skirt, torso and head */}
      <mesh geometry={skirtGeo} material={pencil(P.stoneShade)} position={[0, 2.05, 0]} castShadow />
      <mesh geometry={torsoGeo} material={pencil(P.stone)} position={[0, 2.8, 0]} castShadow />
      <mesh geometry={headGeo} material={pencil(P.stone)} position={[0, 3.32, 0]} castShadow />
      {/* snow on the shoulders */}
      <mesh geometry={snowCapGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, 3.06, 0]} scale={[1.2, 0.3, 0.9]} />

      {/* arms: left hangs at the side, right reaches forward with a lantern */}
      <Cyl r={0.07} h={0.55} pos={[-0.3, 2.7, 0]} color={P.stone} seg={8} />
      <Cyl r={0.07} h={0.5} pos={[0.3, 2.6, 0.2]} rot={[-0.5, 0, 0]} color={P.stone} seg={8} />

      {/* hanging lantern: wire, frame cap and the warm glowing box */}
      <Cyl r={0.012} h={0.2} pos={[0.3, 2.3, 0.33]} color={P.iron} seg={4} />
      <Box size={[0.18, 0.04, 0.18]} pos={[0.3, 2.27, 0.34]} color={P.iron} />
      <Box size={[0.14, 0.18, 0.14]} pos={[0.3, 2.15, 0.34]} color={P.warmLight} lit={2.8} />

      <Collide x={x} z={z} r={1.0} />
    </group>
  )
}
