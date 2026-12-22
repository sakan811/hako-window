import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Collide, Cyl } from './parts'
import { Sway } from './Motion'

// Local frame: cabinet 1.2 m wide (x), 0.7 m deep (z), front panel and pipes on +z, crank on the +x end.
const WHEEL_R = 0.4
const WHEEL_X = 0.68
const RIM = new THREE.TorusGeometry(WHEEL_R, 0.035, 6, 20)
const SPOKE_ANGLES = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4] as const
// organ pipes across the front panel: [x, height]
const PIPES = [
  [-0.36, 0.26],
  [-0.24, 0.34],
  [-0.12, 0.42],
  [0, 0.48],
  [0.12, 0.42],
  [0.24, 0.34],
  [0.36, 0.26],
] as const
const CANOPY_STRIPES = 5
const CANOPY_W = 1.5 / CANOPY_STRIPES

function Wheel({ x }: { x: number }) {
  return (
    <group position={[x, WHEEL_R, 0]}>
      <mesh geometry={RIM} material={pencil(P.woodDark)} rotation={[0, Math.PI / 2, 0]} castShadow />
      {SPOKE_ANGLES.map((a) => (
        <Box key={a} size={[0.03, WHEEL_R * 2 - 0.04, 0.03]} pos={[0, 0, 0]} rot={[a, 0, 0]} color={P.woodDark} />
      ))}
      <Cyl r={0.06} h={0.08} pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.gold} seg={10} />
    </group>
  )
}

/** A Victorian barrel organ on two spoked wheels: clay cabinet, beige front with gold pipes, iron crank, tangerine/beige canopy and a lamp. */
export function BarrelOrgan() {
  const { x, z, rotY } = LAYOUT.barrelOrgan
  const crank = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = crank.current
    if (g) g.rotation.x = clock.elapsedTime * (motion.reduced ? 0.6 : 1.8)
  })

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* axle and spoked wheels */}
      <Cyl r={0.025} h={WHEEL_X * 2 + 0.1} pos={[0, WHEEL_R, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={8} />
      <Wheel x={-WHEEL_X} />
      <Wheel x={WHEEL_X} />

      {/* cabinet with a moulded lid */}
      <Box size={[1.2, 0.8, 0.7]} pos={[0, 0.95, 0]} color={P.clayDeep} receive />
      <Box size={[1.28, 0.06, 0.78]} pos={[0, 1.38, 0]} color={P.woodDark} />
      <Box size={[1.28, 0.05, 0.78]} pos={[0, 0.58, 0]} color={P.woodDark} />
      {/* beige front panel with gold pipes */}
      <Box size={[0.96, 0.62, 0.02]} pos={[0, 0.96, 0.36]} color={P.beige} />
      {PIPES.map(([px, h]) => (
        <Cyl key={px} r={0.035} h={h} pos={[px, 0.72 + h / 2, 0.39]} color={P.gold} seg={8} />
      ))}
      <Box size={[0.96, 0.04, 0.05]} pos={[0, 0.69, 0.385]} color={P.gold} />

      {/* push handles at the back, resting on a prop leg */}
      {[-0.45, 0.45].map((hx) => (
        <Cyl key={hx} r={0.025} h={0.5} pos={[hx, 0.92, -0.55]} rot={[Math.PI / 2 - 0.35, 0, 0]} color={P.wood} seg={6} />
      ))}
      <Cyl r={0.03} h={0.55} pos={[0, 0.275, -0.3]} color={P.wood} seg={6} />

      {/* iron crank on the +x end: spindle, arm and handle turn slowly */}
      <group ref={crank} userData={RIGID} position={[0.64, 1.0, 0]}>
        <Cyl r={0.02} h={0.12} pos={[0.06, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={6} />
        <Box size={[0.03, 0.26, 0.04]} pos={[0.12, 0.11, 0]} color={P.iron} />
        <Cyl r={0.022} h={0.14} pos={[0.19, 0.22, 0]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={6} />
      </group>

      {/* striped tangerine/beige paper canopy on two back poles */}
      {[-0.55, 0.55].map((px) => (
        <Cyl key={px} r={0.025} h={0.84} pos={[px, 1.83, -0.3]} color={P.woodDark} seg={6} />
      ))}
      {Array.from({ length: CANOPY_STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[CANOPY_W, 0.03, 1.0]}
          pos={[-0.75 + CANOPY_W * (i + 0.5), 2.18, 0.05]}
          rot={[0.22, 0, 0]}
          color={i % 2 === 0 ? P.tangerine : P.beige}
          kind="paper"
        />
      ))}

      {/* little lamp hanging from the canopy's front corner */}
      <Sway pivot={[0.6, 2.07, 0.45]} rx={0.06} rz={0.05} gustRx={0.1} phase={3}>
        <Cyl r={0.006} h={0.14} pos={[0.6, 2.0, 0.45]} color={P.iron} seg={4} />
        <Cyl r={0.08} h={0.04} pos={[0.6, 1.91, 0.45]} color={P.iron} seg={8} />
        <Cyl r={0.065} h={0.14} pos={[0.6, 1.82, 0.45]} color={P.warmLight} lit={2.4} seg={8} />
        <Cyl r={0.07} h={0.03} pos={[0.6, 1.735, 0.45]} color={P.iron} seg={8} />
      </Sway>

      <Collide x={x} z={z} r={0.7} />
    </group>
  )
}
