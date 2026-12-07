import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, rng, xf } from '../scenery/util'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Sway } from './Motion'

// Local frame: frame 2.2 m wide (x) with three cords across the front plane (z 0), draw box in front on +z.
const POST_X = 1.05
const POST_H = 1.85
const CORD_YS = [1.05, 1.32, 1.59] as const
const SLIPS = 60
// gabled roof, ridge along x
const RISE = 0.28
const RUN = 0.5
const PITCH = Math.atan2(RISE, RUN)
const SLOPE = Math.hypot(RISE, RUN) + 0.08
const ROOF_Y = POST_H + 0.06 + RISE / 2
const BOX = { x: 0, z: 0.42 }

/** Omikuji fortune rack: wooden frame with cords of knotted paper slips, a hexagonal draw box, a snowy roof and a lantern. */
export function Omikuji() {
  const { x, z, rotY } = LAYOUT.omikuji
  const slips = useMemo(() => {
    const r = rng(9187)
    const ms: THREE.Matrix4[] = []
    for (let i = 0; i < SLIPS; i++) {
      const row = i % CORD_YS.length
      const k = Math.floor(i / CORD_YS.length)
      const per = Math.ceil(SLIPS / CORD_YS.length)
      const sx = -0.92 + (k * 1.84) / (per - 1) + (r() - 0.5) * 0.04
      ms.push(xf(sx, (CORD_YS[row] ?? 1.3) - 0.02, (r() - 0.5) * 0.04, { rz: (r() - 0.5) * 0.5, ry: (r() - 0.5) * 0.8, s: 0.85 + r() * 0.3 }))
    }
    return instanced(new THREE.BoxGeometry(0.035, 0.09, 0.025), pencil(P.beige, { kind: 'paper' }), ms)
  }, [])

  const colliders = [
    ...[-0.7, 0.7].map((lx) => [...localToWorld(x, z, rotY, lx, 0), 0.55] as const),
    [...localToWorld(x, z, rotY, BOX.x, BOX.z), 0.4] as const,
  ]

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* frame: posts on stone feet, top beam */}
      {[-POST_X, POST_X].map((px) => (
        <group key={px}>
          <Box size={[0.22, 0.1, 0.22]} pos={[px, 0.05, 0]} color={P.stoneShade} />
          <Box size={[0.1, POST_H, 0.1]} pos={[px, POST_H / 2 + 0.1, 0]} color={P.woodDark} />
        </group>
      ))}
      <Box size={[POST_X * 2 + 0.3, 0.1, 0.12]} pos={[0, POST_H + 0.05, 0]} color={P.woodDark} />

      {/* cords with the tied paper slips */}
      {CORD_YS.map((y) => (
        <Cyl key={y} r={0.008} h={POST_X * 2} pos={[0, y, 0]} rot={[0, 0, Math.PI / 2]} color={P.kraft} seg={4} />
      ))}
      <primitive object={slips} />

      {/* small gabled roof with snow */}
      <Box size={[2.6, 0.06, SLOPE]} pos={[0, ROOF_Y, RUN / 2]} rot={[PITCH, 0, 0]} color={P.roof} />
      <Box size={[2.6, 0.06, SLOPE]} pos={[0, ROOF_Y, -RUN / 2]} rot={[-PITCH, 0, 0]} color={P.roof} />
      <Box size={[2.5, 0.04, SLOPE - 0.12]} pos={[0, ROOF_Y + 0.05, RUN / 2 - 0.02]} rot={[PITCH, 0, 0]} color={P.snow} />
      <Box size={[2.5, 0.04, SLOPE - 0.12]} pos={[0, ROOF_Y + 0.05, -RUN / 2 + 0.02]} rot={[-PITCH, 0, 0]} color={P.snow} />
      <Box size={[2.64, 0.08, 0.08]} pos={[0, POST_H + 0.06 + RISE + 0.02, 0]} color={P.woodDark} />

      {/* hexagonal vermilion draw box with gold bands on a little stand */}
      <group position={[BOX.x, 0, BOX.z]}>
        <Box size={[0.46, 0.56, 0.36]} pos={[0, 0.28, 0]} color={P.wood} />
        <Cyl r={0.15} h={0.36} pos={[0, 0.74, 0]} color={P.vermilion} seg={6} />
        <Cyl r={0.158} h={0.03} pos={[0, 0.62, 0]} color={P.gold} seg={6} />
        <Cyl r={0.158} h={0.03} pos={[0, 0.86, 0]} color={P.gold} seg={6} />
        <Cyl r={0.012} h={0.12} pos={[0, 0.97, 0]} color={P.wood} seg={4} />
      </group>

      {/* vermilion paper lantern under the roof's front corner */}
      <Sway pivot={[POST_X + 0.1, 1.98, 0.3]} rx={0.06} rz={0.05} gustRx={0.1} phase={2.2}>
        <Cyl r={0.006} h={0.12} pos={[POST_X + 0.1, 1.92, 0.3]} color={P.iron} seg={4} />
        <Cyl r={0.1} h={0.03} pos={[POST_X + 0.1, 1.845, 0.3]} color={P.iron} seg={10} />
        <Cyl r={0.12} h={0.22} pos={[POST_X + 0.1, 1.72, 0.3]} color={P.vermilion} lit={2.2} seg={10} />
        <Cyl r={0.1} h={0.03} pos={[POST_X + 0.1, 1.595, 0.3]} color={P.iron} seg={10} />
      </Sway>

      {colliders.map(([cx, cz, cr], i) => (
        <Collide key={i} x={cx} z={cz} r={cr} />
      ))}
    </group>
  )
}
