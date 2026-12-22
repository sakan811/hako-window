import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Pavilion-local frame: canopy centred on the origin, floor at y = 0.
const HALF = 1.4 // pole centres sit at (±HALF, ±HALF)
const EAVE_Y = 2.3
const ROOF_H = 1.0
const EDGE = HALF + 0.25 // eave half-width, slightly outside the poles
const ROOF_R = EDGE * Math.SQRT2 // cone corner radius for a square base of half-side EDGE
const PLAT_Y = 0.1
const STEP = (2 * HALF) / 6

const POLES: V3[] = [
  [-HALF, 0, -HALF],
  [HALF, 0, -HALF],
  [HALF, 0, HALF],
  [-HALF, 0, HALF],
]

// Scallops hang from the eave on all four sides; the string lights sit between them.
const SCALLOPS: V3[] = []
const LIGHTS: V3[] = []
for (let k = 0; k <= 6; k++) {
  const t = -HALF + k * STEP
  SCALLOPS.push([t, EAVE_Y, -EDGE], [t, EAVE_Y, EDGE], [-EDGE, EAVE_Y, t], [EDGE, EAVE_Y, t])
}
for (let k = 0; k < 6; k++) {
  const t = -HALF + (k + 0.5) * STEP
  LIGHTS.push([t, EAVE_Y - 0.2, -EDGE], [t, EAVE_Y - 0.2, EDGE], [-EDGE, EAVE_Y - 0.2, t], [EDGE, EAVE_Y - 0.2, t])
}

/** Open beige canopy tent with four poles, a peaked roof, tangerine scalloped valance, string lights and a barrel and crate. */
function Pavilion({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  const roofGeo = useMemo(() => new THREE.ConeGeometry(ROOF_R, ROOF_H, 4, 1, false), [])
  const scallopGeo = useMemo(() => new THREE.SphereGeometry(0.2, 10, 6), [])
  const scallops = useMemo(
    () => instanced(scallopGeo, pencil(P.tangerine, { kind: 'paper' }), SCALLOPS.map(([px, py, pz]) => xf(px, py, pz, { sy: 0.55 }))),
    [scallopGeo],
  )
  const floorGlowGeo = useMemo(() => new THREE.CircleGeometry(1.1, 16), [])

  const colliders: Array<[number, number, number]> = [
    ...POLES.map(([px, , pz]) => [...localToWorld(x, z, rotY, px, pz), 0.14] as [number, number, number]),
    [...localToWorld(x, z, rotY, 1.0, -0.9), 0.3],
    [...localToWorld(x, z, rotY, -0.95, 0.9), 0.3],
  ]

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* wooden floor with a warm glow pooled on it */}
      <Box size={[2.9, 0.1, 2.9]} pos={[0, PLAT_Y / 2, 0]} color={P.wood} receive />
      <mesh
        geometry={floorGlowGeo}
        material={glow(P.warmLight, 0.8)}
        position={[0, PLAT_Y + 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      {/* four poles */}
      {POLES.map(([px, , pz], i) => (
        <Cyl key={i} r={0.06} h={EAVE_Y} pos={[px, PLAT_Y + EAVE_Y / 2, pz]} color={P.woodDark} seg={8} />
      ))}

      {/* peaked roof (square pyramid turned to sit on the pole corners) with a gold finial */}
      <mesh
        geometry={roofGeo}
        material={pencil(P.beige, { kind: 'paper' })}
        position={[0, EAVE_Y + ROOF_H / 2, 0]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
      />
      <Cyl r={0.05} h={0.25} pos={[0, EAVE_Y + ROOF_H + 0.12, 0]} color={P.gold} seg={6} />

      {/* scalloped valance and string lights under the eave */}
      <primitive object={scallops} />
      <Dots points={LIGHTS} material={glow(P.warmLight, 2.4)} radius={0.05} />

      {/* barrel and crate standing on the floor */}
      <Cyl r={0.28} h={0.8} pos={[1.0, PLAT_Y + 0.4, -0.9]} color={P.wood} seg={12} />
      {[0.2, 0.6].map((y) => (
        <Cyl key={y} r={0.29} h={0.04} pos={[1.0, PLAT_Y + y, -0.9]} color={P.iron} seg={12} />
      ))}
      <Box size={[0.55, 0.45, 0.55]} pos={[-0.95, PLAT_Y + 0.225, 0.9]} color={P.woodDark} />

      {colliders.map(([cx, cz, r], i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </group>
  )
}

/** The cream pavilion tents from LAYOUT.pavilions. */
export function Pavilions({ bounds }: { bounds?: Bounds }) {
  return (
    <>
      {LAYOUT.pavilions.map(({ x, z, rotY }, i) => inBounds(bounds, x, z) && <Pavilion key={i} x={x} z={z} rotY={rotY} />)}
    </>
  )
}
