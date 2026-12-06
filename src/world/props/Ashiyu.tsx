import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: trough 2.4 m x 0.9 m, front (bench edge) faces +z.
const STEAM: V3[] = [
  [-0.6, 0.55, 0],
  [-0.55, 0.75, 0.05],
  [0.1, 0.6, -0.05],
  [0.15, 0.85, 0],
  [0.7, 0.55, 0.05],
  [0.65, 0.8, -0.03],
]

/** Ashiyu foot-bath: a wooden trough of steaming water with a bench edge, towels and a tangerine lantern post. */
export function Ashiyu() {
  const { x, z, rotY } = LAYOUT.ashiyu
  const cols = [-0.8, 0, 0.8].map((lx) => localToWorld(x, z, rotY, lx, 0.05))
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[3.0, 0.06, 1.9]} pos={[0, 0.03, 0.2]} color={P.stone} receive />
      {/* trough walls */}
      <Box size={[2.4, 0.4, 0.1]} pos={[0, 0.26, -0.4]} color={P.wood} />
      <Box size={[0.1, 0.4, 0.9]} pos={[-1.15, 0.26, 0]} color={P.wood} />
      <Box size={[0.1, 0.4, 0.9]} pos={[1.15, 0.26, 0]} color={P.wood} />
      <Box size={[2.4, 0.28, 0.1]} pos={[0, 0.2, 0.4]} color={P.wood} />
      <Box size={[2.3, 0.025, 0.7]} pos={[0, 0.36, 0]} color={P.sageMist} />
      {/* bench edge along the front */}
      <Box size={[2.5, 0.07, 0.38]} pos={[0, 0.46, 0.66]} color={P.woodDark} receive />
      <Box size={[0.08, 0.42, 0.34]} pos={[-1.0, 0.24, 0.66]} color={P.woodDark} />
      <Box size={[0.08, 0.42, 0.34]} pos={[1.0, 0.24, 0.66]} color={P.woodDark} />
      <Box size={[0.5, 0.1, 0.3]} pos={[0.85, 0.54, 0.66]} color={P.tangerine} />
      <Box size={[0.5, 0.06, 0.3]} pos={[0.85, 0.62, 0.66]} color={P.beige} />
      <Dots points={STEAM} material={pencil(P.beige)} radius={0.07} />
      {/* lantern post */}
      <Cyl r={0.05} h={1.5} pos={[-1.35, 0.75, -0.45]} color={P.clay} seg={8} />
      <Cyl r={0.13} h={0.26} pos={[-1.35, 1.38, -0.45]} color={P.tangerine} seg={10} lit={2.2} />
      <Cyl r={0.15} h={0.04} pos={[-1.35, 1.54, -0.45]} color={P.beige} seg={10} />
      {cols.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.6} />
      ))}
    </group>
  )
}
