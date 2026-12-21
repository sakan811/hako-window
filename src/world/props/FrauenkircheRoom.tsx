import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { P } from '../core/palette'
import { motion } from '../core/motion'
import { AnnexRoom } from './Annex'
import { Box, Cyl } from './parts'
import type { V3 } from './parts'

// Rabbit-hole interior for the Nuremberg Frauenkirche (see Frauenkirche.tsx).
// Local frame: front porch faces +z, main nave fills the footprint, and the
// Maenleinlaufen clockwork sacristy annex sits on local +x (camera side).
export const FRAUENKIRCHE_ANNEX_AT: [number, number] = [6.4, 0]

const NAVE_X0 = -4.4
const NAVE_X1 = 4.4
const NAVE_Z0 = -3.4
const NAVE_Z1 = 3.4

const ANNEX_X0 = 4.4
const ANNEX_X1 = 8.4
const ANNEX_Z0 = -2.8
const ANNEX_Z1 = 2.8

/** A tall gothic lancet window pane with dark stone frame and warm glowing glass. */
function LancetWindow({ pos, height, width }: { pos: V3; height: number; width: number }) {
  const glassW = width - 0.24
  const glassH = height - 0.26
  return (
    <group position={pos}>
      <Box size={[width, height, 0.14]} pos={[0, height / 2, 0]} color={P.stoneShade} />
      <Box size={[glassW, glassH, 0.08]} pos={[0, height / 2, 0.07]} color={P.warmLight} lit={1.45} />
      {/* pointed gable cap suggesting a gothic lancet arch */}
      <Box size={[width * 0.72, 0.34, 0.16]} pos={[0, height + 0.1, 0]} color={P.stoneShade} />
      <Box size={[glassW * 0.72, 0.24, 0.08]} pos={[0, height + 0.08, 0.07]} color={P.goldLight} lit={1.55} />
      <Box size={[width * 0.4, 0.26, 0.18]} pos={[0, height + 0.34, 0]} color={P.stoneShade} />
      {/* thin mullions */}
      <Box size={[0.05, glassH + 0.16, 0.1]} pos={[0, height / 2 + 0.04, 0.09]} color={P.woodDark} />
      {[-0.25, 0.22].map((f) => (
        <Box key={f} size={[glassW, 0.05, 0.1]} pos={[0, height * (0.5 + f), 0.09]} color={P.woodDark} />
      ))}
    </group>
  )
}

/** A brass altar candlestick with a cream taper and a tiny glowing flame. */
function Candlestick({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Cyl r={0.09} h={0.05} pos={[0, 0.025, 0]} color={P.gold} seg={10} />
      <Cyl r={0.032} h={0.28} pos={[0, 0.19, 0]} color={P.gold} seg={8} />
      <Cyl r={0.07} h={0.03} pos={[0, 0.34, 0]} color={P.gold} seg={10} />
      <Cyl r={0.028} h={0.24} pos={[0, 0.47, 0]} color={P.cream} seg={8} />
      <Cyl r={0.022} h={0.07} pos={[0, 0.625, 0]} color={P.flame} lit={2.4} seg={6} />
    </group>
  )
}

/** A chunky wooden church pew facing -z toward the altar. */
function Pew({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      {/* end supports */}
      {[-0.92, 0.92].map((dx) => (
        <Box key={dx} size={[0.1, 0.46, 0.5]} pos={[dx, 0.29, 0]} color={P.woodDark} />
      ))}
      {/* seat bench */}
      <Box size={[1.98, 0.07, 0.46]} pos={[0, 0.52, -0.02]} color={P.wood} receive />
      {/* backrest */}
      <Box size={[1.98, 0.46, 0.07]} pos={[0, 0.78, 0.2]} color={P.woodDark} />
      <Box size={[2.02, 0.06, 0.1]} pos={[0, 1.03, 0.2]} color={P.wood} />
      {/* low kneeler rail on the front */}
      <Box size={[1.82, 0.06, 0.14]} pos={[0, 0.19, -0.3]} color={P.woodDark} />
    </group>
  )
}

/** A small brass-capped hanging lantern suspended on a rod. */
function HangingLantern({ pos, rodH = 0.55 }: { pos: V3; rodH?: number }) {
  return (
    <group position={pos}>
      <Cyl r={0.022} h={rodH} pos={[0, rodH / 2 + 0.22, 0]} color={P.iron} seg={6} />
      <Cyl r={0.2} h={0.06} pos={[0, 0.22, 0]} color={P.gold} seg={10} />
      <Cyl r={0.14} h={0.32} pos={[0, 0.04, 0]} color={P.warmLight} lit={2.1} seg={8} />
      <Cyl r={0.16} h={0.05} pos={[0, -0.14, 0]} color={P.gold} seg={10} />
      <Cyl r={0.04} h={0.08} pos={[0, -0.2, 0]} color={P.gold} seg={6} />
    </group>
  )
}

/** A spinning brass gear built from a cylinder body and radial teeth. */
function BrassGear({
  pos,
  radius,
  teeth,
  thickness = 0.08,
  speed,
  phase = 0,
}: {
  pos: V3
  radius: number
  teeth: number
  thickness?: number
  speed: number
  phase?: number
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current || motion.reduced) return
    ref.current.rotation.z = phase + clock.elapsedTime * speed
  })
  const toothSize = Math.max(0.08, (Math.PI * 2 * radius) / (teeth * 2.1))
  return (
    <group ref={ref} position={pos}>
      {/* outer rim & inner hub */}
      <Cyl r={radius} h={thickness} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={16} />
      <Cyl r={radius * 0.62} h={thickness + 0.02} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.woodDark} seg={12} />
      <Cyl r={radius * 0.22} h={thickness + 0.06} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} seg={10} />
      {/* spokes */}
      {[0, Math.PI / 2].map((a) => (
        <Box key={a} size={[radius * 1.25, radius * 0.14, thickness + 0.03]} pos={[0, 0, 0]} rot={[0, 0, a]} color={P.gold} />
      ))}
      {/* radial teeth */}
      {Array.from({ length: teeth }, (_, i) => {
        const a = (i / teeth) * Math.PI * 2
        const r = radius + toothSize * 0.35
        return (
          <Box
            key={i}
            size={[toothSize, toothSize * 0.9, thickness]}
            pos={[Math.cos(a) * r, Math.sin(a) * r, 0]}
            rot={[0, 0, a]}
            color={P.gold}
          />
        )
      })}
    </group>
  )
}

/** A gently swinging brass pendulum mounted behind the clock gears. */
function Pendulum({ pos }: { pos: V3 }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current || motion.reduced) return
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 1.8) * 0.22
  })
  return (
    <group ref={ref} position={pos}>
      <Box size={[0.05, 0.95, 0.04]} pos={[0, -0.48, 0]} color={P.gold} />
      <Cyl r={0.18} h={0.07} pos={[0, -0.96, 0]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} seg={12} />
    </group>
  )
}

/** Stylized chibi figure standing on the floor (or seated when `seated` is set). */
function ChibiFigure({
  pos,
  rotY = 0,
  coat,
  scarf,
  hat,
  seated = false,
  holdingTool = false,
}: {
  pos: V3
  rotY?: number
  coat: string
  scarf: string
  hat: string
  seated?: boolean
  holdingTool?: boolean
}) {
  const bodyY = seated ? 0.16 : 0
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {!seated ? (
        <>
          <Box size={[0.12, 0.24, 0.14]} pos={[-0.08, 0.12, 0]} color={P.woodDark} />
          <Box size={[0.12, 0.24, 0.14]} pos={[0.08, 0.12, 0]} color={P.woodDark} />
        </>
      ) : (
        <Box size={[0.28, 0.14, 0.28]} pos={[0, 0.36, -0.1]} color={P.woodDark} />
      )}
      <group position={[0, bodyY, 0]}>
        {/* coat torso */}
        <Cyl r={0.18} h={0.46} pos={[0, 0.45, 0]} color={coat} seg={10} />
        {/* scarf collar */}
        <Cyl r={0.16} h={0.09} pos={[0, 0.69, 0]} color={scarf} seg={10} />
        <Box size={[0.08, 0.22, 0.05]} pos={[0.1, 0.56, 0.14]} rot={[0.15, 0, -0.1]} color={scarf} kind="paper" />
        {/* arms */}
        <Box size={[0.1, 0.28, 0.11]} pos={[-0.21, 0.5, 0.05]} rot={[holdingTool ? -0.9 : 0.18, 0, 0.18]} color={coat} />
        <Box size={[0.1, 0.28, 0.11]} pos={[0.21, 0.5, 0.05]} rot={[holdingTool ? -1.1 : 0.18, 0, -0.18]} color={coat} />
        {holdingTool && (
          <Box size={[0.04, 0.28, 0.04]} pos={[0.22, 0.62, 0.24]} rot={[-0.6, 0, 0]} color={P.gold} />
        )}
        {/* chibi head + hat */}
        <Cyl r={0.18} h={0.3} pos={[0, 0.9, 0]} color={P.skin} seg={12} />
        <Cyl r={0.195} h={0.14} pos={[0, 1.03, -0.01]} color={hat} seg={12} />
        <Cyl r={0.06} h={0.08} pos={[0, 1.13, -0.02]} color={P.cream} seg={8} />
      </group>
    </group>
  )
}

/**
 * The Nuremberg Frauenkirche nave: cream/clay Gothic hall church with tall glowing lancet
 * panes along the -z back wall, raised altar with brass candlesticks, wooden pews, a warm
 * central floor runner, and two chibi visitors.
 */
export function FrauenkircheRoom() {
  return (
    <AnnexRoom
      x0={NAVE_X0}
      x1={NAVE_X1}
      z0={NAVE_Z0}
      z1={NAVE_Z1}
      floor={P.stone}
      wall={P.cream}
      trim={P.clay}
      open={['x1', 'z1']}
    >
      {/* warm central floor runner, stepped cleanly above the y = 0.06 slab */}
      <Box size={[1.8, 0.02, 5.8]} pos={[0, 0.08, 0.15]} color={P.clay} kind="paper" receive />
      <Box size={[1.32, 0.02, 5.5]} pos={[0, 0.105, 0.15]} color={P.gold} kind="paper" receive />

      {/* tall glowing gothic lancet windows along the -z back wall */}
      <LancetWindow pos={[-2.25, 0.9, -3.26]} width={1.25} height={2.35} />
      <LancetWindow pos={[0, 0.9, -3.26]} width={1.55} height={2.85} />
      <LancetWindow pos={[2.25, 0.9, -3.26]} width={1.25} height={2.35} />

      {/* raised chancel step and altar */}
      <Box size={[5.4, 0.14, 2.1]} pos={[0, 0.13, -2.2]} color={P.stoneShade} receive />
      <Box size={[2.2, 0.78, 0.9]} pos={[0, 0.59, -2.25]} color={P.cream} receive />
      <Box size={[2.42, 0.08, 1.06]} pos={[0, 1.02, -2.25]} color={P.stoneShade} receive />
      {/* clay altar cloth with gold cross */}
      <Box size={[1.56, 0.64, 0.04]} pos={[0, 0.64, -1.79]} color={P.clay} kind="paper" />
      <Box size={[0.08, 0.38, 0.03]} pos={[0, 0.64, -1.76]} color={P.gold} />
      <Box size={[0.26, 0.08, 0.03]} pos={[0, 0.7, -1.76]} color={P.gold} />
      {/* altar brass cross and flanking candlesticks */}
      <Box size={[0.32, 0.08, 0.24]} pos={[0, 1.1, -2.35]} color={P.gold} />
      <Box size={[0.06, 0.56, 0.06]} pos={[0, 1.42, -2.35]} color={P.gold} />
      <Box size={[0.34, 0.06, 0.06]} pos={[0, 1.5, -2.35]} color={P.gold} />
      {[-0.92, -0.62, 0.62, 0.92].map((dx) => (
        <Candlestick key={dx} pos={[dx, 1.06, -2.18]} />
      ))}

      {/* slim Gothic hall columns flanking the nave */}
      {[-3.35, 3.35].flatMap((cx) =>
        [-1.3, 1.05].map((cz) => (
          <group key={`${cx},${cz}`} position={[cx, 0.06, cz]}>
            <Box size={[0.42, 0.16, 0.42]} pos={[0, 0.08, 0]} color={P.stoneShade} />
            <Cyl r={0.14} h={2.25} pos={[0, 1.28, 0]} color={P.cream} seg={8} />
            <Box size={[0.36, 0.12, 0.36]} pos={[0, 2.45, 0]} color={P.stoneShade} />
          </group>
        )),
      )}

      {/* wooden pews in two banks facing -z */}
      {[-2.15, 2.15].flatMap((px) =>
        [-0.3, 0.85, 2.0].map((pz) => <Pew key={`${px},${pz}`} pos={[px, 0.06, pz]} />),
      )}

      {/* hanging lanterns beside the chancel */}
      <HangingLantern pos={[-2.9, 2.0, -0.6]} rodH={0.4} />
      <HangingLantern pos={[2.9, 2.0, -0.6]} rodH={0.4} />

      {/* two chibi visitors inside the nave (one seated in the west pew, one standing near the runner) */}
      <ChibiFigure pos={[-2.15, 0.1, 0.88]} rotY={Math.PI} coat={P.coatMustard} scarf={P.scarf} hat={P.clay} seated />
      <ChibiFigure pos={[1.3, 0.06, -0.95]} rotY={-Math.PI * 0.78} coat={P.coatGreen} scarf={P.tangerine} hat={P.woodDark} />
    </AnnexRoom>
  )
}

/**
 * The Maenleinlaufen clockwork sacristy annex on local +x (`open={['x0', 'x1', 'z1']}` so the
 * default (+x, +z) camera sees straight in): animated slowly turning brass gears, a swinging
 * pendulum, a workbench with spare clock parts, a hanging brass lantern, and a chibi sacristan.
 */
export function FrauenkircheAnnex() {
  return (
    <AnnexRoom
      x0={ANNEX_X0}
      x1={ANNEX_X1}
      z0={ANNEX_Z0}
      z1={ANNEX_Z1}
      floor={P.floorWood}
      wall={P.cream}
      trim={P.woodDark}
      open={['x0', 'x1', 'z1']}
    >
      {/* woven sacristy rug, >= 0.02 m above the y = 0.06 slab */}
      <Box size={[2.5, 0.02, 1.55]} pos={[6.35, 0.08, 0.35]} color={P.sageMist} kind="paper" receive />
      <Box size={[2.15, 0.02, 1.2]} pos={[6.35, 0.105, 0.35]} color={P.beige} kind="paper" receive />

      {/* Maenleinlaufen clockwork frame on the -z back wall */}
      <group position={[6.35, 0.06, -2.5]}>
        <Box size={[3.2, 2.35, 0.14]} pos={[0, 1.18, 0]} color={P.woodDark} />
        <Box size={[3.36, 0.1, 0.22]} pos={[0, 2.38, 0.02]} color={P.wood} />
        <Box size={[0.14, 2.35, 0.2]} pos={[-1.58, 1.18, 0.02]} color={P.wood} />
        <Box size={[0.14, 2.35, 0.2]} pos={[1.58, 1.18, 0.02]} color={P.wood} />

        {/* swinging pendulum */}
        <Pendulum pos={[0.25, 1.4, 0.11]} />

        {/* three meshing brass gears (counter-rotating, speeds inversely proportional to radii) */}
        <BrassGear pos={[-0.65, 1.42, 0.18]} radius={0.52} teeth={12} speed={0.28} />
        <BrassGear pos={[0.28, 1.42, 0.18]} radius={0.34} teeth={8} speed={-0.42} phase={0.38} />
        <BrassGear pos={[0.92, 1.02, 0.18]} radius={0.24} teeth={6} speed={0.59} phase={0.18} />

        {/* miniature carved elector figure waiting on a little shelf beside the gears */}
        <Box size={[0.72, 0.06, 0.26]} pos={[-1.08, 0.62, 0.16]} color={P.wood} />
        <Box size={[0.16, 0.28, 0.12]} pos={[-1.08, 0.79, 0.18]} color={P.red} />
        <Box size={[0.11, 0.11, 0.11]} pos={[-1.08, 0.99, 0.18]} color={P.skin} />
      </group>

      {/* low wooden workbench with spare clock parts */}
      <group position={[5.65, 0.06, 1.45]}>
        <Box size={[1.85, 0.08, 0.76]} pos={[0, 0.74, 0]} color={P.wood} receive />
        {[-0.82, 0.82].map((dx) => (
          <Box key={dx} size={[0.12, 0.7, 0.64]} pos={[dx, 0.35, 0]} color={P.woodDark} />
        ))}
        <Box size={[1.56, 0.06, 0.44]} pos={[0, 0.22, 0]} color={P.woodDark} />
        {/* spare gears, wooden tool box and small oil lamp */}
        <Cyl r={0.16} h={0.04} pos={[-0.48, 0.8, -0.06]} color={P.gold} seg={12} />
        <Cyl r={0.1} h={0.04} pos={[-0.22, 0.8, 0.14]} color={P.goldLight} seg={10} />
        <Cyl r={0.06} h={0.05} pos={[-0.48, 0.84, -0.06]} color={P.iron} seg={8} />
        <Box size={[0.42, 0.16, 0.28]} pos={[0.25, 0.86, -0.08]} color={P.woodDark} />
        <Box size={[0.3, 0.04, 0.05]} pos={[0.16, 0.8, 0.2]} rot={[0, 0.35, 0]} color={P.iron} />
        <Cyl r={0.09} h={0.04} pos={[0.68, 0.8, 0.08]} color={P.gold} seg={10} />
        <Cyl r={0.06} h={0.16} pos={[0.68, 0.9, 0.08]} color={P.warmLight} lit={1.9} seg={8} />
      </group>

      {/* low wooden stool beside the workbench */}
      <group position={[5.65, 0.06, 0.55]}>
        <Cyl r={0.22} h={0.06} pos={[0, 0.42, 0]} color={P.wood} seg={10} />
        <Cyl r={0.05} h={0.4} pos={[0, 0.2, 0]} color={P.woodDark} seg={8} />
      </group>

      {/* narrow parts rack tucked beside the nave opening */}
      <group position={[4.75, 0.06, -1.6]}>
        <Box size={[0.42, 1.35, 1.0]} pos={[0, 0.675, 0]} color={P.woodDark} />
        <Box size={[0.3, 0.12, 0.26]} pos={[0.1, 1.05, -0.22]} color={P.gold} />
        <Box size={[0.3, 0.14, 0.24]} pos={[0.1, 1.06, 0.2]} color={P.kraft} />
        <Box size={[0.3, 0.14, 0.26]} pos={[0.1, 0.55, 0.0]} color={P.clay} />
      </group>

      {/* hanging brass lantern illuminating the clockwork sacristy */}
      <HangingLantern pos={[6.55, 2.08, -0.15]} rodH={0.55} />

      {/* chibi sacristan inspecting the slowly turning clock gears */}
      <ChibiFigure pos={[6.35, 0.06, -1.2]} rotY={Math.PI} coat={P.indigo} scarf={P.beige} hat={P.clayDeep} holdingTool />
    </AnnexRoom>
  )
}
