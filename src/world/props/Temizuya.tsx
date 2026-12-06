import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Collide, Cyl, localToWorld } from './parts'

// Local frame: front faces +z; basin in the middle, four clay posts, a little snowy roof.
const POSTS: Array<[number, number]> = [
  [-0.9, -0.55],
  [0.9, -0.55],
  [-0.9, 0.55],
  [0.9, 0.55],
]

/** Temizuya: a stone water basin with bamboo spout and ladles under a small clay-post roof. */
export function Temizuya() {
  const { x, z, rotY } = LAYOUT.temizuya
  const posts = POSTS.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  const [bx, bz] = localToWorld(x, z, rotY, 0, 0)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[2.0, 0.08, 1.5]} pos={[0, 0.04, 0]} color={P.stoneShade} receive />
      {/* basin */}
      <Box size={[0.95, 0.5, 0.65]} pos={[0, 0.33, 0]} color={P.stone} />
      <Box size={[0.8, 0.03, 0.5]} pos={[0, 0.595, 0]} color={P.sageMist} />
      <Box size={[1.0, 0.05, 0.7]} pos={[0, 0.605, 0]} color={P.beige} />
      <Box size={[0.8, 0.03, 0.5]} pos={[0, 0.64, 0]} color={P.sageMist} />
      {/* bamboo spout and ladles */}
      <Cyl r={0.04} h={0.5} pos={[0, 0.95, -0.28]} rot={[Math.PI / 2.6, 0, 0]} color={P.teaGreen} seg={8} />
      <Cyl r={0.04} h={0.6} pos={[0, 0.75, -0.42]} color={P.teaGreen} seg={8} />
      {[-0.28, 0.28].map((lx) => (
        <Box key={lx} size={[0.04, 0.03, 0.55]} pos={[lx, 0.68, 0.05]} color={P.wood} />
      ))}
      {/* posts and roof */}
      {POSTS.map(([lx, lz]) => (
        <Cyl key={`${lx}${lz}`} r={0.07} h={2.0} pos={[lx, 1.0, lz]} color={P.clay} seg={8} />
      ))}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <Box size={[1.35, 0.08, 1.8]} pos={[sx * 0.58, 2.1, 0]} rot={[0, 0, -sx * 0.22]} color={P.clay} />
          <Box size={[1.25, 0.05, 1.7]} pos={[sx * 0.58, 2.17, 0]} rot={[0, 0, -sx * 0.22]} color={P.beige} />
        </group>
      ))}
      {/* tangerine lantern hanging from the front eave */}
      <Cyl r={0.01} h={0.16} pos={[0.55, 1.92, 0.7]} color={P.iron} seg={4} />
      <Cyl r={0.11} h={0.2} pos={[0.55, 1.74, 0.7]} color={P.tangerine} seg={10} lit={2.2} />
      <Collide x={bx} z={bz} r={0.55} />
      {posts.map(([px, pz], i) => (
        <Collide key={i} x={px} z={pz} r={0.12} />
      ))}
    </group>
  )
}
