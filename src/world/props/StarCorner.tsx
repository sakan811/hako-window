import { LAYOUT } from '../core/layout'
import { glow } from '../core/materials'
import { P } from '../core/palette'
import { Box, Collide, Cyl, Dots, localToWorld, type V3 } from './parts'

const YAW = Math.PI / 4 // the easel faces south-east, toward the default camera
const AIM = 1.35 // the telescope points east-south-east: side-on enough to read from the default view
const PITCH = 0.6
const LEG = Math.atan(0.45 / 1.45)
/** Local (x, z) of the easel and the crate; the telescope is at the centre. */
const EASEL = [0.95, -0.75] as const
const CRATE = [-0.9, 0.85] as const

// the star chart on the rug and on the easel board, as joined points
const CHART: [number, number][] = [[-0.27, -0.12], [-0.12, 0.05], [0.04, 0.0], [0.17, 0.16], [0.28, 0.08]]
const BOARD_DOTS: V3[] = CHART.map(([x, y]) => [x, y, 0.035])
const RUG_DOTS: V3[] = CHART.flatMap(([x, z]): V3[] => [[x * 2.9, 0.075, z * 2.9 + 0.55], [-x * 2.6, 0.075, -z * 2.6 - 0.5]])
const STAR = glow(P.goldLight, 1.6)

/** The stargazers' corner on the north promenade: a brass telescope, a painted star chart and a crate of cocoa. */
export function StarCorner() {
  const { x, z } = LAYOUT.starCorner
  return (
    <group position={[x, 0, z]}>
      {/* round plank platform with a night-blue star rug */}
      <Cyl r={1.5} h={0.04} pos={[0, 0.02, 0]} color={P.wood} seg={24} receive />
      <Cyl r={1.15} h={0.02} pos={[0, 0.05, 0]} color={P.nightDeep} seg={24} receive />
      <Dots points={RUG_DOTS} material={STAR} radius={0.022} />

      {/* tripod and telescope, eyepiece low on the west side */}
      <group rotation={[0, AIM, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <Cyl r={0.045} h={1.52} pos={[0, 0.74, 0.225]} rot={[-LEG, 0, 0]} color={P.woodDark} seg={6} />
          </group>
        ))}
        <Cyl r={0.09} h={0.24} pos={[0, 1.41, 0]} color={P.woodDark} />
        <group position={[0, 1.58, 0]} rotation={[Math.PI / 2 - PITCH, 0, 0]}>
          <Cyl r={0.12} h={1.4} pos={[0, 0.06, 0]} color={P.gold} />
          {[-0.35, 0.3].map((y) => <Cyl key={y} r={0.135} h={0.08} pos={[0, y, 0]} color={P.woodDark} />)}
          <Cyl r={0.165} h={0.24} pos={[0, 0.76, 0]} color={P.gold} />
          <Cyl r={0.13} h={0.02} pos={[0, 0.89, 0]} color={P.nightDeep} />
          <Cyl r={0.06} h={0.22} pos={[0, -0.74, 0]} color={P.woodDark} />
          <Cyl r={0.04} h={0.45} pos={[0, -0.15, -0.17]} color={P.gold} seg={8} />
        </group>
      </group>

      {/* A-frame easel with the painted chart */}
      <group position={[EASEL[0], 0, EASEL[1]]} rotation={[0, YAW, 0]}>
        {[-0.36, 0.36].map((lx) => (
          <group key={lx}>
            <Box size={[0.06, 1.25, 0.06]} pos={[lx, 0.6, 0.02]} rot={[-0.24, 0, 0]} color={P.woodDark} />
            <Box size={[0.06, 1.25, 0.06]} pos={[lx, 0.6, -0.28]} rot={[0.24, 0, 0]} color={P.woodDark} />
          </group>
        ))}
        <group position={[0, 0.82, 0.02]} rotation={[-0.24, 0, 0]}>
          <Box size={[0.82, 0.62, 0.05]} pos={[0, 0, 0]} color={P.wood} />
          <Box size={[0.72, 0.52, 0.02]} pos={[0, 0, 0.022]} color={P.nightDeep} />
          {CHART.slice(1).map(([bx, by], i) => {
            const [ax, ay] = CHART[i]!
            return <Box key={i} size={[Math.hypot(bx - ax, by - ay), 0.012, 0.01]} pos={[(ax + bx) / 2, (ay + by) / 2, 0.035]} rot={[0, 0, Math.atan2(by - ay, bx - ax)]} color={P.beige} />
          })}
          <Dots points={BOARD_DOTS} material={STAR} radius={0.028} />
        </group>
      </group>

      {/* crate with a thermos, two cups and a dim lantern */}
      <group position={[CRATE[0], 0, CRATE[1]]} rotation={[0, 0.3, 0]}>
        <Box size={[0.66, 0.4, 0.48]} pos={[0, 0.2, 0]} color={P.wood} />
        {[0.13, 0.31].map((y) => <Box key={y} size={[0.7, 0.05, 0.52]} pos={[0, y, 0]} color={P.woodDark} />)}
        <Cyl r={0.08} h={0.3} pos={[-0.18, 0.55, -0.06]} color={P.clay} />
        <Cyl r={0.05} h={0.07} pos={[-0.18, 0.735, -0.06]} color={P.beige} />
        {[0, 0.14].map((cx) => <Cyl key={cx} r={0.048} h={0.1} pos={[cx - 0.04, 0.45, 0.13]} color={P.beige} seg={10} />)}
        <Box size={[0.14, 0.18, 0.14]} pos={[0.2, 0.49, -0.04]} color={P.warmLight} lit={1.3} />
        <Box size={[0.18, 0.04, 0.18]} pos={[0.2, 0.6, -0.04]} color={P.iron} />
      </group>

      {[[0, 0, 0.5], [...EASEL, 0.38], [...CRATE, 0.36]].map(([lx, lz, r], i) => {
        const [wx, wz] = localToWorld(x, z, 0, lx!, lz!)
        return <Collide key={i} x={wx} z={wz} r={r!} />
      })}
    </group>
  )
}
