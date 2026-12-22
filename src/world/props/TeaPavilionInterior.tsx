import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { motion } from '../core/motion'
import { Box, Cyl, boxGeo } from './parts'
import type { V3 } from './parts'
import { LocalColliders } from './Enterable'

// TeaPavilion-local frame (see TeaPavilion.tsx): footprint 5 x 5 (x +-2.5, z +-2.5), sliding shoji door in +z wall at x = 0.
// With rotY = Math.PI / 2, local +z maps to world +x and local +x maps to world -z.
// Tall pieces (< 2.2 m) sit against the standing back walls (-z and +x); camera-facing floor (+z, -x) stays open.
const FLOOR_Y = 0.083

const TEA_PAVILION_COLLIDERS: readonly (readonly [number, number, number])[] = [
  // low chabudai tea table
  [0.95, 0.45, 0.44],
  // charcoal hibachi brazier
  [-1.15, -1.25, 0.42],
  // tokonoma alcove dais against the -z back wall (x 0.7..2.0)
  [1.0, -2.05, 0.35],
  [1.7, -2.05, 0.35],
  // corner floor andon
  [-1.85, -1.85, 0.25],
]

const EMBER_GLOW = glow(P.tangerine, 2.4, { always: true })
const EMBER_CORE = glow(P.flame, 2.5)
const EMBER_SPOTS: readonly { pos: V3; size: V3; core?: boolean }[] = [
  { pos: [0, 0.388, 0], size: [0.1, 0.045, 0.1], core: true },
  { pos: [-0.11, 0.385, 0.08], size: [0.08, 0.04, 0.07] },
  { pos: [0.11, 0.385, -0.09], size: [0.085, 0.04, 0.075] },
  { pos: [-0.09, 0.385, -0.1], size: [0.07, 0.036, 0.08], core: true },
  { pos: [0.1, 0.385, 0.09], size: [0.075, 0.036, 0.07] },
]

const BLOSSOMS: readonly V3[] = [
  [-0.08, 0.35, 0.01],
  [-0.14, 0.43, -0.02],
  [-0.03, 0.46, 0.02],
  [0.05, 0.39, -0.02],
]

/** Interior shoji lattice screen panel with wooden wainscot and glowing washi paper. */
function ShojiScreen({ pos, rotY = 0, width = 2.2 }: { pos: V3; rotY?: number; width?: number }) {
  const h = 2.0
  const wainscotH = 0.52
  const paneH = h - wainscotH - 0.1
  const paneY = wainscotH + 0.04 + paneH / 2
  const mullions = [-width * 0.33, 0, width * 0.33]
  const rails = [paneY - paneH * 0.25, paneY + paneH * 0.25]
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Box size={[width, wainscotH, 0.05]} pos={[0, wainscotH / 2, 0]} color={P.wood} />
      <Box size={[width, 0.05, 0.06]} pos={[0, wainscotH + 0.02, 0]} color={P.clayDeep} />
      <Box size={[width - 0.12, paneH, 0.03]} pos={[0, paneY, 0]} color={P.beige} lit={1.3} kind="paper" />
      <Box size={[width, 0.06, 0.06]} pos={[0, h - 0.03, 0]} color={P.woodDark} />
      {[-width / 2 + 0.03, width / 2 - 0.03].map((sx) => (
        <Box key={sx} size={[0.06, h, 0.06]} pos={[sx, h / 2, 0]} color={P.woodDark} />
      ))}
      {mullions.map((mx) => (
        <Box key={mx} size={[0.03, paneH, 0.045]} pos={[mx, paneY, 0]} color={P.woodDark} />
      ))}
      {rails.map((ry) => (
        <Box key={ry} size={[width - 0.08, 0.03, 0.045]} pos={[0, ry, 0]} color={P.woodDark} />
      ))}
    </group>
  )
}

/** Tokonoma alcove with a hanging calligraphy scroll (kakejiku) and winter ikebana branch (< 2.2 m). */
function Tokonoma() {
  return (
    <group position={[1.35, FLOOR_Y, -2.05]}>
      {/* dais, recessed plaster back and timber framing */}
      <Box size={[1.3, 0.08, 0.48]} pos={[0, 0.04, 0]} color={P.woodDark} receive />
      <Box size={[1.26, 1.88, 0.04]} pos={[0, 1.02, -0.22]} color={P.cream} />
      <Cyl r={0.055} h={1.98} pos={[-0.62, 0.99, 0.2]} color={P.wood} seg={10} />
      <Box size={[0.06, 1.98, 0.48]} pos={[0.63, 0.99, 0]} color={P.woodDark} />
      <Box size={[1.34, 0.09, 0.48]} pos={[0, 1.98, 0]} color={P.woodDark} />
      <Box size={[1.24, 0.24, 0.05]} pos={[0, 1.82, 0.19]} color={P.beige} />

      {/* hanging kakejiku scroll */}
      <group position={[-0.22, 1.18, -0.18]}>
        <Box size={[0.42, 0.92, 0.02]} pos={[0, 0, 0]} color={P.sageMist} kind="paper" />
        <Box size={[0.3, 0.62, 0.025]} pos={[0, 0.02, 0.004]} color={P.beige} kind="paper" />
        <Box size={[0.16, 0.035, 0.028]} pos={[-0.02, 0.12, 0.006]} rot={[0, 0, 0.15]} color={P.iron} />
        <Box size={[0.12, 0.03, 0.028]} pos={[0.02, -0.02, 0.006]} rot={[0, 0, -0.1]} color={P.iron} />
        <Box size={[0.04, 0.04, 0.028]} pos={[0.07, -0.18, 0.006]} color={P.clay} />
        <Cyl r={0.02} h={0.5} pos={[0, -0.46, 0.01]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={8} />
      </group>

      {/* ikebana winter plum branch in a clay vase */}
      <group position={[0.32, 0.08, -0.02]}>
        <Cyl r={0.08} h={0.16} pos={[0, 0.08, 0]} color={P.clay} seg={12} />
        <Cyl r={0.09} h={0.025} pos={[0, 0.16, 0]} color={P.stone} seg={12} />
        <Cyl r={0.016} h={0.28} pos={[-0.03, 0.26, 0]} rot={[0.08, 0, 0.35]} color={P.woodDark} seg={6} />
        <Cyl r={0.013} h={0.22} pos={[-0.09, 0.39, -0.01]} rot={[-0.1, 0, 0.55]} color={P.woodDark} seg={6} />
        <Cyl r={0.012} h={0.18} pos={[0.03, 0.33, -0.01]} rot={[0.05, 0, -0.4]} color={P.woodDark} seg={6} />
        <Box size={[0.12, 0.08, 0.09]} pos={[0.02, 0.21, 0.02]} rot={[0.2, 0.4, -0.2]} color={P.pine} kind="foliage" />
        {BLOSSOMS.map(([bx, by, bz], i) => (
          <Box
            key={i}
            size={[0.042, 0.042, 0.042]}
            pos={[bx, by, bz]}
            color={i % 2 === 0 ? P.tangerine : P.beige}
          />
        ))}
      </group>
    </group>
  )
}

/** Low chabudai tea table with cast-iron tetsubin teapot, matcha teacups, wagashi tray and two zabuton cushions. */
function TeaTableSet() {
  return (
    <group position={[0, FLOOR_Y, 0]}>
      <group position={[0.95, 0, 0.45]}>
        {/* chabudai frame and legs */}
        <Cyl r={0.44} h={0.05} pos={[0, 0.295, 0]} color={P.wood} seg={18} receive />
        <Cyl r={0.4} h={0.04} pos={[0, 0.255, 0]} color={P.woodDark} seg={16} />
        {([-0.24, 0.24] as const).flatMap((lx) =>
          ([-0.24, 0.24] as const).map((lz) => (
            <Box key={`${lx}${lz}`} size={[0.055, 0.26, 0.055]} pos={[lx, 0.13, lz]} color={P.woodDark} />
          )),
        )}

        {/* cast-iron tetsubin teapot */}
        <group position={[-0.08, 0.32, -0.06]}>
          <Cyl r={0.11} h={0.11} pos={[0, 0.055, 0]} color={P.iron} seg={12} />
          <Cyl r={0.124} h={0.05} pos={[0, 0.05, 0]} color={P.iron} seg={12} />
          <Cyl r={0.065} h={0.025} pos={[0, 0.12, 0]} color={P.iron} seg={10} />
          <Cyl r={0.02} h={0.025} pos={[0, 0.14, 0]} color={P.gold} seg={8} />
          <Cyl r={0.018} h={0.09} pos={[0.12, 0.075, 0]} rot={[0, 0, -0.7]} color={P.iron} seg={6} />
          <Box size={[0.018, 0.08, 0.018]} pos={[-0.06, 0.14, 0]} color={P.iron} />
          <Box size={[0.018, 0.08, 0.018]} pos={[0.06, 0.14, 0]} color={P.iron} />
          <Box size={[0.14, 0.018, 0.018]} pos={[0, 0.185, 0]} color={P.iron} />
        </group>

        {/* two matcha teacups */}
        {[
          { pos: [-0.22, 0.32, 0.14] as V3, cup: P.sageMist },
          { pos: [0.16, 0.32, -0.18] as V3, cup: P.beige },
        ].map(({ pos, cup }, i) => (
          <group key={i} position={pos}>
            <Cyl r={0.042} h={0.065} pos={[0, 0.0325, 0]} color={cup} seg={10} />
            <Cyl r={0.034} h={0.01} pos={[0, 0.063, 0]} color={P.teaGreen} seg={10} />
          </group>
        ))}

        {/* small wagashi sweet tray */}
        <group position={[0.18, 0.32, 0.12]}>
          <Box size={[0.16, 0.018, 0.12]} pos={[0, 0.009, 0]} color={P.clayDeep} />
          <Box size={[0.042, 0.032, 0.042]} pos={[-0.035, 0.034, 0]} color={P.tangerine} />
          <Box size={[0.042, 0.032, 0.042]} pos={[0.035, 0.034, 0]} color={P.beige} />
        </group>
      </group>

      {/* two zabuton floor cushions */}
      {[
        { pos: [0.25, 0, 0.45] as V3, color: P.tangerine },
        { pos: [0.95, 0, -0.25] as V3, color: P.clay },
      ].map(({ pos, color }, i) => (
        <group key={i} position={pos}>
          <Box size={[0.5, 0.048, 0.5]} pos={[0, 0.024, 0]} color={color} receive />
          <Box size={[0.06, 0.01, 0.06]} pos={[0, 0.053, 0]} color={P.beige} />
        </group>
      ))}
    </group>
  )
}

/** Sunken-style low charcoal hibachi brazier with iron grate, animated embers and kettle. */
function HibachiBrazier() {
  const emberRefs = useRef<(THREE.Mesh | null)[]>([])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const k = motion.reduced ? 0.25 : 1
    for (let i = 0; i < EMBER_SPOTS.length; i++) {
      const m = emberRefs.current[i]
      if (!m) continue
      const pulse = 1 + (0.18 * Math.sin(t * 5.2 + i * 1.9) + 0.1 * Math.sin(t * 11.4 + i * 3.1)) * k
      m.scale.set(pulse, 0.85 + 0.35 * pulse, pulse)
    }
  })

  return (
    <group position={[-1.15, FLOOR_Y, -1.25]}>
      {/* clay box, recessed dark ash pit and 4-piece wooden rim */}
      <Box size={[0.74, 0.32, 0.74]} pos={[0, 0.16, 0]} color={P.clayDeep} />
      <Box size={[0.56, 0.03, 0.56]} pos={[0, 0.335, 0]} color={P.iron} />
      {[-0.34, 0.34].map((rz) => (
        <Box key={`rz${rz}`} size={[0.82, 0.05, 0.14]} pos={[0, 0.345, rz]} color={P.wood} receive />
      ))}
      {[-0.34, 0.34].map((rx) => (
        <Box key={`rx${rx}`} size={[0.14, 0.05, 0.54]} pos={[rx, 0.345, 0]} color={P.wood} receive />
      ))}

      {/* glowing charcoal bed + animated embers */}
      <Box size={[0.44, 0.03, 0.44]} pos={[0, 0.368, 0]} color={P.ember} lit={1.8} />
      <group name="animated">
        {EMBER_SPOTS.map((e, i) => (
          <mesh
            key={i}
            ref={(m) => {
              emberRefs.current[i] = m
            }}
            position={e.pos}
            geometry={boxGeo(e.size)}
            material={e.core ? EMBER_CORE : EMBER_GLOW}
          />
        ))}
      </group>

      {/* iron grate */}
      {[-0.14, 0, 0.14].map((gz) => (
        <Box key={`gz${gz}`} size={[0.52, 0.025, 0.03]} pos={[0, 0.415, gz]} color={P.iron} />
      ))}
      {[-0.14, 0.14].map((gx) => (
        <Box key={`gx${gx}`} size={[0.03, 0.025, 0.52]} pos={[gx, 0.415, 0]} color={P.iron} />
      ))}

      {/* cast-iron kettle resting on the grate */}
      <group position={[0.04, 0.428, -0.04]}>
        <Cyl r={0.13} h={0.15} pos={[0, 0.075, 0]} color={P.iron} seg={12} />
        <Cyl r={0.075} h={0.025} pos={[0, 0.16, 0]} color={P.clay} seg={10} />
        <Cyl r={0.02} h={0.025} pos={[0, 0.18, 0]} color={P.gold} seg={8} />
        <Cyl r={0.018} h={0.1} pos={[0.13, 0.09, 0]} rot={[0, 0, -0.65]} color={P.iron} seg={6} />
        <Box size={[0.018, 0.09, 0.018]} pos={[-0.07, 0.18, 0]} color={P.iron} />
        <Box size={[0.018, 0.09, 0.018]} pos={[0.07, 0.18, 0]} color={P.iron} />
        <Box size={[0.16, 0.018, 0.018]} pos={[0, 0.23, 0]} color={P.iron} />
      </group>
    </group>
  )
}

/** Cozy chashitsu interior: glowing shoji screens, tokonoma alcove, chabudai tea table, zabuton cushions and charcoal hibachi. */
export function TeaPavilionInterior({ x, z, rotY }: { x: number; z: number; rotY: number }) {
  return (
    <group>
      {/* glowing shoji screen panels along the standing back walls (-z and +x) */}
      <ShojiScreen pos={[-0.95, FLOOR_Y, -2.2]} width={2.2} />
      <ShojiScreen pos={[2.2, FLOOR_Y, 0.55]} rotY={-Math.PI / 2} width={2.2} />

      <Tokonoma />
      <TeaTableSet />
      <HibachiBrazier />

      {/* corner floor andon lamp in the far back-west corner */}
      <group position={[-1.85, FLOOR_Y, -1.85]}>
        <Box size={[0.28, 0.05, 0.28]} pos={[0, 0.025, 0]} color={P.woodDark} />
        <Box size={[0.22, 0.36, 0.22]} pos={[0, 0.23, 0]} color={P.beige} lit={1.6} kind="paper" />
        <Box size={[0.28, 0.04, 0.28]} pos={[0, 0.43, 0]} color={P.woodDark} />
      </group>

      <LocalColliders x={x} z={z} rotY={rotY} list={TEA_PAVILION_COLLIDERS} />
    </group>
  )
}
