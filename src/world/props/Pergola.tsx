import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { Box, Collide, Cyl, Dots } from './parts'
import type { V3 } from './parts'

const DEPTH = 0.5 // along x (the lane runs along x, so the pergola is a gate across it)
const HEIGHT = 3
const POST = 0.1 // four-inch post
const POST_R = 0.25 // collider radius at each end post

// Lanterns hang from the lower beam at the lane centre.
const LANTERN_ZS = [-0.9, 0, 0.9] as const
const LANTERN_Y = 2.5
const LANTERN_R = 0.16

/** Japanese-style wooden pergola spanning the Nakamise lane along z (see LAYOUT.pergola). */
export function Pergola() {
  const { x, z, spanZ } = LAYOUT.pergola
  const postZ = spanZ / 2 - 0.1 // post centres sit at z ± postZ
  const lanternGeo = useMemo(() => new THREE.SphereGeometry(LANTERN_R, 14, 10), [])
  const lanternMat = useMemo(() => glow(P.tangerine, 2.2), [])

  // Fairy bulbs: one sagging string along the street-side face of the lower beam.
  const bulbs = useMemo<V3[]>(() => {
    const n = 13
    const half = (spanZ - 0.4) / 2
    return Array.from({ length: n }, (_, i) => {
      const t = (i / (n - 1)) * 2 - 1
      return [-0.27, 2.7 - 0.12 * (1 - t * t), t * half] as V3
    })
  }, [spanZ])
  const bulbMat = useMemo(() => glow(P.warmLight, 3), [])

  return (
    <group position={[x, 0, z]}>
      {/* four-inch posts: two per end, spread across the depth */}
      {[-postZ, postZ].flatMap((pz) =>
        [-0.2, 0.2].map((px) => (
          <Box key={`${pz}-${px}`} size={[POST, HEIGHT, POST]} pos={[px, HEIGHT / 2, pz]} color={P.woodDark} />
        )),
      )}

      {/* double top beam (kasagi): lower beam and a slightly shorter, higher beam over it */}
      <Box size={[DEPTH, 0.14, spanZ - 0.1]} pos={[0, 2.93, 0]} color={P.wood} />
      <Box size={[DEPTH + 0.12, 0.12, spanZ + 0.2]} pos={[0, 3.07, 0]} color={P.wood} />

      {/* cross slats laid over the kasagi, running across the lane (x) */}
      {Array.from({ length: 9 }, (_, i) => {
        const pz = -postZ + (i / 8) * postZ * 2
        return <Box key={i} size={[0.9, 0.04, 0.05]} pos={[0, 3.15, pz]} color={P.wood} />
      })}

      {/* snow on the roof */}
      <Box size={[0.9, 0.05, spanZ - 0.4]} pos={[0, 3.19, 0]} color={P.snow} />

      {/* hanging paper lanterns (glow, so they bloom) */}
      {LANTERN_ZS.map((lz) => (
        <group key={lz} position={[0, 0, lz]}>
          <Cyl r={0.008} h={0.22} pos={[0, 2.82, 0]} color={P.iron} seg={4} />
          <mesh geometry={lanternGeo} material={lanternMat} position={[0, LANTERN_Y, 0]} scale={[1, 1.3, 1]} />
          <Cyl r={0.06} h={0.04} pos={[0, LANTERN_Y + 0.22, 0]} color={P.woodDark} seg={10} />
        </group>
      ))}

      {/* short curtain of fairy bulbs */}
      <Dots points={bulbs} material={bulbMat} radius={0.035} />

      {/* colliders: only the two end posts, centred on the lane line */}
      <Collide x={x} z={z - postZ} r={POST_R} />
      <Collide x={x} z={z + postZ} r={POST_R} />
    </group>
  )
}
