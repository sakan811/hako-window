import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { AnnexRoom } from './Annex'
import { Box, Cyl, Dots, ringPoints } from './parts'
import type { V3 } from './parts'

// Rooms for the Prague Old Town Hall rabbit hole (see TownHall.tsx). Local frame: footprint 9 x 6 m centred at origin,
// front (Astronomical Clock tower face) on +z. The gearwork annex sits on local +x, wide open toward the default (+x, +z) camera.

/** Local-frame centre of the Astronomical Clock gearwork annex. */
export const TOWN_HALL_ANNEX_AT: [number, number] = [6.75, 0]

const ZODIAC_PTS: V3[] = ringPoints(12, 0.86, 0).map(([a, , c]) => [a, c, 0] as V3)

/** Stylized chibi figure matching the diorama scale (built from Box/Cyl in P.* tokens). */
function Chibi({
  pos,
  rotY = 0,
  coat,
  bottom,
  hair,
  scarf,
  hat,
}: {
  pos: V3
  rotY?: number
  coat: string
  bottom: string
  hair: string
  scarf?: string
  hat?: string
}) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Cyl r={0.17} h={0.48} pos={[0, 0.24, 0]} color={bottom} seg={10} />
      <Box size={[0.3, 0.34, 0.22]} pos={[0, 0.65, 0]} color={coat} />
      {scarf && <Box size={[0.32, 0.08, 0.24]} pos={[0, 0.82, 0]} color={scarf} kind="paper" />}
      <Box size={[0.1, 0.26, 0.12]} pos={[-0.2, 0.64, 0.03]} rot={[0.18, 0, 0.16]} color={coat} />
      <Box size={[0.1, 0.26, 0.12]} pos={[0.2, 0.64, 0.03]} rot={[0.18, 0, -0.16]} color={coat} />
      <Cyl r={0.17} h={0.3} pos={[0, 1.0, 0]} color={P.skin} seg={12} />
      <Cyl r={0.185} h={0.16} pos={[0, 1.1, -0.025]} color={hair} seg={12} />
      {hat && <Cyl r={0.21} h={0.08} pos={[0, 1.2, 0]} color={hat} seg={12} />}
    </group>
  )
}

/** A toothed clockwork gear in its local XY plane (axis along Z). */
function Gear({
  pos,
  radius,
  thickness,
  teeth,
  color,
  hubColor,
}: {
  pos: V3
  radius: number
  thickness: number
  teeth: number
  color: string
  hubColor: string
}) {
  const angles = useMemo(() => Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2), [teeth])
  const toothW = Math.max(0.06, (radius * 2 * Math.PI) / (teeth * 2.2))
  const toothH = Math.max(0.08, radius * 0.16)
  return (
    <group position={pos}>
      <Cyl r={radius} h={thickness} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={color} seg={Math.max(12, teeth)} />
      <Cyl r={radius * 0.68} h={thickness + 0.01} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.nightDeep} seg={12} />
      <Cyl r={radius * 0.24} h={thickness + 0.05} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={hubColor} seg={10} />
      {[0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => (
        <Box key={a} size={[radius * 1.48, radius * 0.12, thickness * 0.85]} pos={[0, 0, 0]} rot={[0, 0, a]} color={color} />
      ))}
      {angles.map((a, i) => (
        <Box
          key={i}
          size={[toothW, toothH, thickness]}
          pos={[Math.cos(a) * (radius + toothH * 0.35), Math.sin(a) * (radius + toothH * 0.35), 0]}
          rot={[0, 0, a - Math.PI / 2]}
          color={color}
        />
      ))}
    </group>
  )
}

/** A tall Gothic wrought-iron standing lantern. */
function FloorLantern({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Cyl r={0.22} h={0.08} pos={[0, 0.04, 0]} color={P.iron} seg={8} />
      <Cyl r={0.045} h={1.85} pos={[0, 0.98, 0]} color={P.iron} seg={8} />
      <Box size={[0.3, 0.05, 0.3]} pos={[0, 1.9, 0]} color={P.iron} />
      <Box size={[0.24, 0.34, 0.24]} pos={[0, 2.09, 0]} color={P.warmLight} lit={2.1} />
      <Box size={[0.34, 0.06, 0.34]} pos={[0, 2.28, 0]} color={P.iron} />
      <Cyl r={0.08} h={0.14} pos={[0, 2.38, 0]} color={P.iron} seg={4} />
    </group>
  )
}

/** A carved oak council hall with vaulted Gothic walls, crimson runner, lectern, city charter and lanterns. */
export function TownHallRoom() {
  return (
    <AnnexRoom x0={-4.5} x1={4.5} z0={-3.0} z1={3.0} floor={P.stone} wall={P.beige} trim={P.stoneShade} open={['x1', 'z1']}>
      {/* Back (-z) Gothic stone wall and pilasters */}
      <Box size={[8.8, 3.2, 0.16]} pos={[0, 1.6, -2.92]} color={P.beige} receive />
      <Box size={[9.0, 0.22, 0.24]} pos={[0, 3.22, -2.92]} color={P.stoneShade} />
      <Box size={[9.0, 0.48, 0.22]} pos={[0, 0.24, -2.9]} color={P.stoneShade} />
      {[-4.2, -2.1, 0, 2.1, 4.2].map((px) => (
        <group key={px}>
          <Box size={[0.28, 3.1, 0.28]} pos={[px, 1.55, -2.8]} color={P.stoneShade} />
          {/* Vault ribs springing gently inward overhead */}
          <Box size={[0.16, 1.5, 0.18]} pos={[px, 3.55, -2.35]} rot={[0.58, 0, 0]} color={P.stone} />
        </group>
      ))}

      {/* West (-x) wall panel with pilasters and red/gold heraldic banner */}
      <Box size={[0.16, 3.0, 5.8]} pos={[-4.42, 1.5, 0]} color={P.beige} receive />
      <Box size={[0.24, 0.22, 6.0]} pos={[-4.42, 3.02, 0]} color={P.stoneShade} />
      {[-1.5, 0.5, 2.5].map((pz) => (
        <Box key={pz} size={[0.24, 2.9, 0.24]} pos={[-4.32, 1.45, pz]} color={P.stoneShade} />
      ))}
      <group position={[-4.28, 1.85, -0.5]}>
        <Box size={[0.04, 1.3, 0.72]} pos={[0, 0, 0]} color={P.red} kind="paper" />
        <Box size={[0.05, 0.9, 0.42]} pos={[0.01, 0.04, 0]} color={P.gold} kind="paper" />
        <Box size={[0.06, 0.06, 0.86]} pos={[0, 0.68, 0]} color={P.woodDark} />
      </group>

      {/* Two glowing Gothic lancet windows flanking the city charter */}
      {[-2.9, 2.9].map((wx) => (
        <group key={wx} position={[wx, 1.95, -2.78]}>
          <Box size={[0.92, 1.55, 0.08]} pos={[0, 0, 0]} color={P.stoneShade} />
          <Box size={[0.72, 1.35, 0.06]} pos={[0, 0, 0.03]} color={P.warmLight} lit={1.45} />
          <Box size={[0.05, 1.36, 0.08]} pos={[0, 0, 0.06]} color={P.stoneShade} />
          <Box size={[0.74, 0.05, 0.08]} pos={[0, 0.1, 0.06]} color={P.stoneShade} />
          {/* Pointed arch head */}
          <Box size={[0.56, 0.56, 0.08]} pos={[0, 0.64, 0.01]} rot={[0, 0, Math.PI / 4]} color={P.warmLight} lit={1.4} />
        </group>
      ))}

      {/* Framed city charter on the back wall */}
      <group position={[0, 2.08, -2.76]}>
        <Box size={[1.76, 1.24, 0.08]} pos={[0, 0, 0]} color={P.woodDark} />
        <Box size={[1.6, 1.08, 0.06]} pos={[0, 0, 0.03]} color={P.gold} />
        <Box size={[1.38, 0.86, 0.04]} pos={[0, 0, 0.06]} color={P.cream} kind="paper" />
        {[0.24, 0.08, -0.06, -0.2].map((ly) => (
          <Box key={ly} size={[0.96, 0.035, 0.02]} pos={[0, ly, 0.09]} color={P.woodDark} />
        ))}
        <Cyl r={0.09} h={0.03} pos={[0.42, -0.28, 0.09]} rot={[Math.PI / 2, 0, 0]} color={P.redDeep} seg={10} />
      </group>

      {/* Crimson carpet runner with flanking gold borders (no overlap in XZ, lifted >= 0.02 m above floor y=0.06) */}
      <Box size={[1.68, 0.02, 5.2]} pos={[0, 0.09, 0.25]} color={P.red} receive />
      {[-0.92, 0.92].map((bx) => (
        <Box key={bx} size={[0.14, 0.02, 5.2]} pos={[bx, 0.09, 0.25]} color={P.gold} receive />
      ))}

      {/* Carved oak council bench along the -z back wall */}
      <group position={[0, 0.06, -2.25]}>
        <Box size={[3.6, 0.44, 0.72]} pos={[0, 0.22, 0]} color={P.woodDark} />
        <Box size={[3.5, 0.08, 0.62]} pos={[0, 0.48, 0.02]} color={P.redDeep} />
        <Box size={[3.6, 0.78, 0.14]} pos={[0, 0.78, -0.3]} color={P.wood} />
        <Box size={[3.72, 0.1, 0.18]} pos={[0, 1.18, -0.3]} color={P.woodDark} />
        {[-1.76, 1.76].map((ax) => (
          <group key={ax}>
            <Box size={[0.12, 0.62, 0.68]} pos={[ax, 0.42, 0]} color={P.woodDark} />
            <Cyl r={0.07} h={0.14} pos={[ax, 1.28, -0.3]} color={P.gold} seg={8} />
          </group>
        ))}
      </group>

      {/* Carved oak lectern on the carpet edge */}
      <group position={[0, 0.06, -1.18]}>
        <Box size={[0.68, 0.1, 0.56]} pos={[0, 0.05, 0]} color={P.woodDark} />
        <Box size={[0.36, 0.92, 0.32]} pos={[0, 0.54, 0]} color={P.wood} />
        <Box size={[0.74, 0.07, 0.52]} pos={[0, 1.04, 0.02]} rot={[0.34, 0, 0]} color={P.woodDark} />
        <Box size={[0.56, 0.04, 0.38]} pos={[0, 1.09, 0.03]} rot={[0.34, 0, 0]} color={P.cream} kind="paper" />
        <Box size={[0.04, 0.045, 0.38]} pos={[0, 1.1, 0.03]} rot={[0.34, 0, 0]} color={P.gold} />
      </group>

      {/* Side council seating along the west wall */}
      {[-1.0, 0.8].map((bz) => (
        <group key={bz} position={[-3.35, 0.06, bz]} rotation={[0, Math.PI / 2, 0]}>
          <Box size={[1.1, 0.4, 0.48]} pos={[0, 0.2, 0]} color={P.woodDark} />
          <Box size={[1.02, 0.06, 0.42]} pos={[0, 0.43, 0]} color={P.redDeep} />
          <Box size={[1.1, 0.54, 0.1]} pos={[0, 0.68, -0.2]} color={P.wood} />
        </group>
      ))}

      {/* Standing floor lanterns and two subtle hanging lanterns */}
      <FloorLantern pos={[-2.45, 0.06, -1.25]} />
      <FloorLantern pos={[2.45, 0.06, -1.25]} />
      {[-1.9, 1.9].map((lx) => (
        <group key={lx} position={[lx, 2.75, 0.45]}>
          <Cyl r={0.02} h={0.65} pos={[0, 0.32, 0]} color={P.iron} seg={6} />
          <Cyl r={0.22} h={0.34} pos={[0, -0.1, 0]} color={P.warmLight} lit={1.9} seg={10} />
          <Cyl r={0.26} h={0.05} pos={[0, 0.08, 0]} color={P.iron} seg={10} />
          <Cyl r={0.18} h={0.05} pos={[0, -0.28, 0]} color={P.iron} seg={10} />
        </group>
      ))}

      {/* Visitor 1 admiring the city charter and lectern */}
      <Chibi pos={[-1.15, 0.06, 0.45]} rotY={Math.PI - 0.38} coat={P.coatBlue} bottom={P.iron} hair={P.woodDark} scarf={P.scarf} />
      {/* Visitor 2 pausing between the council hall and the Astronomical Clock gearwork */}
      <Chibi pos={[3.95, 0.06, 0.95]} rotY={Math.PI / 2 + 0.35} coat={P.coatRed} bottom={P.woodDark} hair={P.iron} scarf={P.cream} hat={P.clayDeep} />
    </AnnexRoom>
  )
}

/** Astronomical Clock gearwork annex on local +x (open on x0, x1, z1 so the camera sees right in). */
export function TownHallAnnex() {
  const dialRef = useRef<THREE.Group>(null)
  const handRef = useRef<THREE.Group>(null)
  const gearARef = useRef<THREE.Group>(null)
  const gearBRef = useRef<THREE.Group>(null)
  const gearCRef = useRef<THREE.Group>(null)
  const starsMat = useMemo(() => glow(P.goldLight, 1.8), [])
  const blueMat = useMemo(() => glow(P.coatBlue, 0.75), [])

  useFrame((_, rawDelta) => {
    if (motion.reduced) return
    const dt = Math.min(rawDelta, 0.05)
    if (dialRef.current) dialRef.current.rotation.z -= dt * 0.14
    if (handRef.current) handRef.current.rotation.z -= dt * 0.38
    if (gearARef.current) gearARef.current.rotation.z += dt * 0.55
    if (gearBRef.current) gearBRef.current.rotation.z -= dt * 0.82
    if (gearCRef.current) gearCRef.current.rotation.z += dt * 1.1
  })

  return (
    <AnnexRoom x0={4.5} x1={9.0} z0={-3.0} z1={3.0} floor={P.floorWood} wall={P.stone} trim={P.woodDark} open={['x0', 'x1', 'z1']}>
      {/* Timber gantry frame supporting the Astronomical Clock mechanism */}
      <group position={[6.75, 0.06, -1.75]}>
        {[-1.55, 1.55].map((px) => (
          <Box key={px} size={[0.24, 3.0, 0.28]} pos={[px, 1.5, 0]} color={P.woodDark} />
        ))}
        <Box size={[3.4, 0.22, 0.32]} pos={[0, 3.0, 0]} color={P.woodDark} />
        <Box size={[3.4, 0.18, 0.32]} pos={[0, 0.12, 0]} color={P.woodDark} />

        {/* Warm glow backlight panel behind the zodiac dial */}
        <Box size={[2.75, 2.5, 0.08]} pos={[0, 1.62, -0.32]} color={P.warmLight} lit={1.55} />

        {/* Brass zodiac dial (turns slowly) */}
        <group position={[0, 1.78, 0.06]}>
          <Cyl r={1.18} h={0.08} pos={[0, 0, -0.02]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={28} />
          <mesh rotation={[Math.PI / 2, 0, 0]} material={blueMat} position={[0, 0, 0.04]}>
            <cylinderGeometry args={[1.02, 1.02, 0.04, 28]} />
          </mesh>
          <Cyl r={0.44} h={0.05} pos={[0, 0, 0.07]} rot={[Math.PI / 2, 0, 0]} color={P.cream} seg={20} />
          <Cyl r={0.18} h={0.06} pos={[0, 0, 0.1]} rot={[Math.PI / 2, 0, 0]} color={P.teaGreen} seg={12} />
          <group ref={dialRef} position={[0, 0, 0.1]}>
            <Dots points={ZODIAC_PTS} material={starsMat} radius={0.07} />
          </group>
          <group ref={handRef} position={[0, 0, 0.14]}>
            <Box size={[0.065, 1.04, 0.04]} pos={[0, 0.44, 0]} color={P.goldLight} />
            <Box size={[0.065, 0.36, 0.04]} pos={[0, -0.16, 0]} color={P.goldLight} />
            <Cyl r={0.09} h={0.05} pos={[0.42, 0.32, 0.01]} rot={[Math.PI / 2, 0, 0]} color={P.tangerine} lit={1.7} seg={10} />
          </group>
        </group>

        {/* Meshed iron & brass gear train */}
        <group ref={gearARef} position={[-0.95, 1.0, 0.34]}>
          <Gear pos={[0, 0, 0]} radius={0.56} thickness={0.12} teeth={14} color={P.iron} hubColor={P.gold} />
        </group>
        <group ref={gearBRef} position={[0.06, 0.72, 0.4]}>
          <Gear pos={[0, 0, 0]} radius={0.42} thickness={0.12} teeth={12} color={P.gold} hubColor={P.iron} />
        </group>
        <group ref={gearCRef} position={[0.88, 0.96, 0.34]}>
          <Gear pos={[0, 0, 0]} radius={0.34} thickness={0.12} teeth={10} color={P.iron} hubColor={P.goldLight} />
        </group>

        {/* Hanging counterweights on vertical chains */}
        {[-1.25, 1.25].map((wx, i) => (
          <group key={wx} position={[wx, 0, 0.28]}>
            <Cyl r={0.02} h={2.2} pos={[0, 1.85, 0]} color={P.iron} seg={6} />
            <Cyl r={0.12} h={0.42} pos={[0, i === 0 ? 0.65 : 0.98, 0]} color={P.stoneShade} seg={10} />
          </group>
        ))}
      </group>

      {/* Small wooden stool */}
      <group position={[5.6, 0.06, 0.72]}>
        <Cyl r={0.26} h={0.07} pos={[0, 0.42, 0]} color={P.wood} seg={12} />
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) => (
          <Cyl
            key={a}
            r={0.04}
            h={0.42}
            pos={[Math.cos(a) * 0.16, 0.21, Math.sin(a) * 0.16]}
            color={P.woodDark}
            seg={6}
          />
        ))}
      </group>

      {/* Low work crate with oil can and spare brass cog */}
      <group position={[7.75, 0.06, 0.55]}>
        <Box size={[0.72, 0.48, 0.56]} pos={[0, 0.24, 0]} color={P.woodDark} />
        <Box size={[0.78, 0.06, 0.62]} pos={[0, 0.51, 0]} color={P.wood} receive />
        {/* Oil can */}
        <group position={[-0.14, 0.54, 0.04]} rotation={[0, 0.5, 0]}>
          <Cyl r={0.09} h={0.14} pos={[0, 0.07, 0]} color={P.gold} seg={10} />
          <Cyl r={0.06} h={0.05} pos={[0, 0.16, 0]} color={P.goldLight} seg={10} />
          <Cyl r={0.018} h={0.18} pos={[0.08, 0.21, 0]} rot={[0, 0, -0.78]} color={P.iron} seg={6} />
          <Box size={[0.06, 0.1, 0.02]} pos={[-0.1, 0.09, 0]} color={P.iron} />
        </group>
        {/* Spare brass cog flat on the crate */}
        <Cyl r={0.15} h={0.04} pos={[0.18, 0.56, -0.06]} color={P.gold} seg={12} />
      </group>

      {/* Floor lantern lighting the work area */}
      <FloorLantern pos={[8.35, 0.06, -0.65]} />

      {/* Clockmaker inspecting the turning gear train */}
      <Chibi pos={[6.35, 0.06, -0.35]} rotY={Math.PI + 0.18} coat={P.cream} bottom={P.woodDark} hair={P.iron} scarf={P.clay} hat={P.coatMustard} />
    </AnnexRoom>
  )
}
