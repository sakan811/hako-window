import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { useEffect } from 'react'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { Box, Collide, Dots, localToWorld } from './parts'
import { InteriorDoor } from './InteriorDoor'
import { SkateHireAnnex, SkateHireRoom } from './HollowRooms'
import type { V3 } from './parts'

// Local frame: the booth is 2 m wide (x) and 1.6 m deep (z), the counter hatch faces +z.
const WALL_H = 1.85
const ROOF_TILT = -0.12 // lean-to roof, higher over the counter
// skates hanging in pairs from the peg rail on the -x side wall (outside, so the camera sees them)
const PEGS = [-0.5, -0.1, 0.3]
const LACES: V3[] = PEGS.flatMap((pz) => [
  [-1.12, 1.33, pz - 0.06] as V3,
  [-1.12, 1.33, pz + 0.06] as V3,
])

/** One hanging skate: a boot with a little iron blade under it. Hangs from a peg, toe pointing outward (-x). */
function Skate({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Box size={[0.1, 0.2, 0.1]} pos={[0, 0, 0]} color={P.cream} />
      <Box size={[0.16, 0.08, 0.1]} pos={[-0.04, -0.07, 0]} color={P.cream} />
      <Box size={[0.22, 0.03, 0.02]} pos={[-0.04, -0.14, 0]} color={P.iron} />
    </group>
  )
}

/** Skate-hire booth on the rink's east rail: a timber kiosk with a counter hatch, rows of skates and a peg rack on its side. */
export function SkateHire() {
  const { x, z, rotY } = LAYOUT.skateHire
  const a = localToWorld(x, z, rotY, -0.5, 0)
  const b = localToWorld(x, z, rotY, 0.5, 0)
  // a rabbit hole: from outside the little kiosk, inside a bigger shop and a rental-store annex (props/HollowRooms.tsx).
  // The registered floor is just the booth, so customers queueing at the hatch still count as outdoors.
  const here = useRabbit((s) => s.inside === 'skateHire')
  useEffect(() => registerFootprint('skateHire', x, z, rotY, 2, 1.2), [x, z, rotY])
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'skateHire' }}>
      <InteriorDoor id="skateHire" W={2.3} D={1.9} H={2.4} />
      {here && (
        <>
          <SkateHireRoom />
          <SkateHireAnnex />
        </>
      )}
      <group visible={!here}>
      {/* back and side walls */}
      <Box size={[2, WALL_H, 0.1]} pos={[0, WALL_H / 2, -0.75]} color={P.wood} receive />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.1, WALL_H, 1.6]} pos={[s * 0.95, WALL_H / 2, 0]} color={P.wood} />
      ))}
      {/* front: low counter wall, the counter, posts either side of the hatch */}
      <Box size={[1.8, 0.95, 0.1]} pos={[0, 0.475, 0.75]} color={P.wood} />
      <Box size={[2.05, 0.06, 0.4]} pos={[0, 1.0, 0.8]} color={P.woodDark} receive />
      {[-1, 1].map((s) => (
        <Box key={`p${s}`} size={[0.12, WALL_H, 0.12]} pos={[s * 0.94, WALL_H / 2, 0.76]} color={P.woodDark} />
      ))}
      {/* timber band and floor */}
      <Box size={[2.04, 0.06, 1.64]} pos={[0, 0.35, 0]} color={P.woodDark} />
      <Box size={[1.8, 0.04, 1.4]} pos={[0, 0.02, 0]} color={P.floorWood} receive />
      {/* lean-to roof with snow, sign board over the hatch */}
      <Box size={[2.3, 0.1, 2.0]} pos={[0, WALL_H + 0.12, 0.05]} rot={[ROOF_TILT, 0, 0]} color={P.clay} />
      <Box size={[2.2, 0.05, 1.8]} pos={[0, WALL_H + 0.2, 0.02]} rot={[ROOF_TILT, 0, 0]} color={P.snow} />
      <Box size={[1.4, 0.32, 0.05]} pos={[0, WALL_H - 0.12, 0.84]} color={P.cream} />
      <Box size={[1.46, 0.04, 0.06]} pos={[0, WALL_H + 0.06, 0.84]} color={P.tangerine} />
      <Skate pos={[-0.35, WALL_H - 0.1, 0.93]} />
      <Skate pos={[0.35, WALL_H - 0.1, 0.93]} />
      {/* little lamp under the eave */}
      <mesh position={[0, 1.45, 0.55]} material={glow(P.warmLight, 2.2)}>
        <sphereGeometry args={[0.08, 8, 6]} />
      </mesh>
      {/* inside: shelves of skates against the back wall, seen through the hatch */}
      <Box size={[1.7, 0.04, 0.35]} pos={[0, 0.9, -0.5]} color={P.woodDark} />
      <Box size={[1.7, 0.04, 0.35]} pos={[0, 1.35, -0.5]} color={P.woodDark} />
      {[-0.6, -0.2, 0.2, 0.6].map((sx, i) => (
        <group key={sx}>
          <Box size={[0.24, 0.14, 0.2]} pos={[sx, 0.99, -0.5]} color={i % 2 ? P.cream : P.tangerine} />
          <Box size={[0.24, 0.14, 0.2]} pos={[sx, 1.44, -0.5]} color={i % 2 ? P.tangerine : P.cream} />
        </group>
      ))}
      {/* peg rack on the outside of the -x wall: a rail and pairs of hanging skates */}
      <Box size={[0.06, 0.06, 1.3]} pos={[-1.03, 1.4, -0.1]} color={P.woodDark} />
      <Dots points={LACES} material={pencil(P.beige)} radius={0.025} />
      {PEGS.map((pz) => (
        <group key={pz}>
          <Skate pos={[-1.12, 1.18, pz - 0.06]} />
          <Skate pos={[-1.12, 1.18, pz + 0.08]} />
        </group>
      ))}
      </group>
      <Collide x={a[0]} z={a[1]} r={0.8} />
      <Collide x={b[0]} z={b[1]} r={0.8} />
    </group>
  )
}
