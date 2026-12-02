import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl } from './parts'

/** Length of the arrow plank from the post face to the tip. */
const PLANK_LEN = 1.3
/** Height of the plank centre above the ground. */
const PLANK_Y = 1.85

/**
 * Wayfinding posts at the hallway's kerb-gap mouths. Each is a wooden post with a
 * snow-capped arrow plank pointing away from the hallway (-x on the west, +x on the
 * east), a red or vermilion stripe and icon block (no text rendering), and a small
 * glowing lantern on top. Front faces +z.
 */
export function Signboards() {
  const arrowGeo = useMemo(() => new THREE.ConeGeometry(0.2, 0.34, 3), [])
  return (
    <>
      {LAYOUT.signboards.map((s, i) => (
        <SignBoard key={i} x={s.x} z={s.z} arrowGeo={arrowGeo} />
      ))}
    </>
  )
}

function SignBoard({ x, z, arrowGeo }: { x: number; z: number; arrowGeo: THREE.ConeGeometry }) {
  const west = x < 0
  // outward direction along the lane, away from the hallway
  const sx = west ? -1 : 1
  const signColor = west ? P.red : P.vermilion
  const tipX = sx * (PLANK_LEN + 0.17)
  const bodyX = sx * (PLANK_LEN / 2 + 0.06)
  // cone axis is Y by default; rotate so its tip points outward along X
  const arrowRot: [number, number, number] = [0, 0, west ? Math.PI / 2 : -Math.PI / 2]

  return (
    <group position={[x, 0, z]}>
      {/* post with snow cap and lantern */}
      <Box size={[0.12, 2.2, 0.12]} pos={[0, 1.1, 0]} color={P.wood} />
      <Box size={[0.2, 0.05, 0.2]} pos={[0, 2.225, 0]} color={P.cream} />
      <Cyl r={0.08} h={0.2} pos={[0, 2.38, 0]} color={P.goldLight} seg={8} lit={1.6} />
      <Cyl r={0.1} h={0.03} pos={[0, 2.26, 0]} color={P.iron} seg={8} />

      {/* arrow plank */}
      <Box size={[PLANK_LEN, 0.34, 0.06]} pos={[bodyX, PLANK_Y, 0]} color={P.wood} />
      <Box size={[PLANK_LEN - 0.1, 0.05, 0.08]} pos={[bodyX, PLANK_Y + 0.195, 0]} color={P.cream} />
      <mesh geometry={arrowGeo} material={pencil(P.wood)} position={[tipX - sx * 0.17, PLANK_Y, 0]} rotation={arrowRot} castShadow />
      {/* stripe and icon block on the front face (+z) */}
      <Box size={[PLANK_LEN * 0.6, 0.08, 0.02]} pos={[bodyX - sx * 0.1, PLANK_Y - 0.08, 0.04]} color={signColor} />
      <Box size={[0.14, 0.14, 0.02]} pos={[sx * 0.2 + bodyX - sx * 0.1, PLANK_Y + 0.06, 0.04]} color={signColor} />

      <Collide x={x} z={z} r={0.2} />
    </group>
  )
}

// glow() is imported for parity with other props' lit surfaces; the lantern uses Cyl's `lit` path.
void glow
