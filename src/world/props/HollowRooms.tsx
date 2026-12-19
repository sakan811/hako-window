import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { P } from '../core/palette'
import { motion } from '../core/motion'
import { Box, Cyl } from './parts'
import { AnnexRoom } from './Annex'

// Rooms for the two "hollow" rabbit holes: the Elizabeth Tower and the skate-hire booth. Their outsides are solid models
// (no walking in), so while you are inside, the model swaps its shell for the room drawn here. Scenery only: no colliders,
// no activities. Local frames match the buildings (see ElizabethTower.tsx / SkateHire.tsx).

/** A toothed wheel: a cylinder plus spokes, turning slowly about its z axis (still under calm motion). */
function Gear({ pos, r, rate, color = P.gold }: { pos: [number, number, number]; r: number; rate: number; color?: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = motion.reduced ? 0.3 : clock.elapsedTime * rate
  })
  return (
    <group position={pos}>
      <group ref={ref}>
        <Cyl r={r} h={0.1} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={color} seg={16} />
        <Cyl r={r * 0.72} h={0.12} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={16} />
        {[0, 1, 2, 3].map((i) => (
          <Box key={i} size={[r * 2.15, 0.1, 0.08]} pos={[0, 0, 0]} rot={[0, 0, (i * Math.PI) / 4]} color={color} />
        ))}
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return <Box key={`t${i}`} size={[0.1, 0.1, 0.12]} pos={[Math.cos(a) * r, Math.sin(a) * r, 0]} rot={[0, 0, a]} color={color} />
        })}
      </group>
      <Cyl r={0.07} h={0.22} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={8} />
    </group>
  )
}

/** The clock's pendulum: a long rod and a brass bob, one swing every two seconds. */
function Pendulum({ pos, len }: { pos: [number, number, number]; len: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = motion.reduced ? 0.1 : Math.sin(clock.elapsedTime * Math.PI) * 0.22
  })
  return (
    <group position={pos}>
      <Box size={[0.3, 0.12, 0.2]} pos={[0, 0.05, 0]} color={P.iron} />
      <group ref={ref}>
        <Box size={[0.06, len, 0.05]} pos={[0, -len / 2, 0]} color={P.iron} />
        <Cyl r={0.28} h={0.12} pos={[0, -len, 0]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={16} />
        <Cyl r={0.12} h={0.14} pos={[0, -len, 0]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} seg={10} />
      </group>
    </group>
  )
}

/** Elizabeth Tower, ground floor: the clock's movement room (tower-local, shaft half-width 2.1). */
export function ElizabethTowerRoom() {
  return (
    <AnnexRoom x0={-2.1} x1={2.1} z0={-2.1} z1={2.1} floor={P.floorWood} wall={P.stone} trim={P.stoneShade} open={['x1', 'z1']}>
      {/* brass inlay ring in the flagstones */}
      <Cyl r={1.3} h={0.02} pos={[0.1, 0.07, 0.3]} color={P.gold} seg={28} />
      <Cyl r={1.18} h={0.02} pos={[0.1, 0.08, 0.3]} color={P.stoneShade} seg={28} />

      {/* the movement: an iron frame against the back wall carrying a train of gears */}
      <Box size={[3.0, 0.1, 0.5]} pos={[-0.2, 0.15, -1.55]} color={P.iron} />
      <Box size={[0.14, 2.0, 0.5]} pos={[-1.65, 1.1, -1.55]} color={P.iron} />
      <Box size={[0.14, 2.0, 0.5]} pos={[1.25, 1.1, -1.55]} color={P.iron} />
      <Box size={[3.0, 0.12, 0.5]} pos={[-0.2, 2.1, -1.55]} color={P.iron} />
      <Gear pos={[-0.95, 1.05, -1.35]} r={0.62} rate={0.25} />
      <Gear pos={[0.1, 1.5, -1.35]} r={0.42} rate={-0.4} color={P.goldLight} />
      <Gear pos={[0.55, 0.8, -1.35]} r={0.32} rate={0.55} />
      <Gear pos={[-0.15, 0.55, -1.35]} r={0.22} rate={-0.8} color={P.goldLight} />
      <Box size={[0.9, 0.5, 0.3]} pos={[0.9, 1.75, -1.6]} color={P.woodDark} />
      <Box size={[0.7, 0.06, 0.08]} pos={[0.9, 1.75, -1.42]} color={P.warmLight} lit={1.6} />

      {/* the pendulum swings beside it */}
      <Pendulum pos={[1.55, 1.95, -1.5]} len={1.55} />
      <Box size={[0.5, 1.9, 0.12]} pos={[1.55, 1.0, -1.85]} color={P.woodDark} />

      {/* driving weights hanging on chains, with a winding crank */}
      {[-1.7, -1.35].map((wx, i) => (
        <group key={wx}>
          <Box size={[0.03, 1.4 - i * 0.3, 0.03]} pos={[wx, 1.5 + i * 0.15, -0.9]} color={P.iron} />
          <Cyl r={0.17} h={0.5} pos={[wx, 0.4 + i * 0.3, -0.9]} color={P.stoneShade} seg={10} />
        </group>
      ))}
      <Cyl r={0.2} h={0.05} pos={[-1.95, 0.95, -0.2]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={10} />
      <Box size={[0.05, 0.4, 0.05]} pos={[-1.9, 0.95, -0.2]} color={P.gold} />

      {/* a spiral stair winding up out of the room */}
      <Cyl r={0.12} h={2.3} pos={[1.2, 1.15, 0.9]} color={P.iron} seg={8} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = i * 0.7
        return <Box key={i} size={[0.8, 0.06, 0.3]} pos={[1.2 + Math.cos(a) * 0.5, 0.2 + i * 0.25, 0.9 + Math.sin(a) * 0.5]} rot={[0, -a, 0]} color={P.woodDark} />
      })}

      {/* keeper's stool, oil can and a pocket watch */}
      <Cyl r={0.26} h={0.4} pos={[-0.9, 0.26, 0.9]} color={P.wood} seg={10} />
      <Cyl r={0.08} h={0.16} pos={[-0.35, 0.14, 1.0]} color={P.carrot} seg={8} />
      <Cyl r={0.07} h={0.03} pos={[-0.9, 0.48, 0.9]} color={P.goldLight} seg={10} />

      {/* clockmaker's corner on the left: rug, bench with clock parts, spare dials, tool rack, a case clock */}
      <Box size={[1.6, 0.02, 1.3]} pos={[-1.0, 0.11, 1.0]} color={P.clay} kind="paper" receive />
      <Box size={[1.2, 0.02, 0.9]} pos={[-1.0, 0.13, 1.0]} color={P.tangerine} kind="paper" />
      <Box size={[0.6, 0.08, 1.3]} pos={[-1.72, 0.82, 1.15]} color={P.wood} receive />
      {[0.6, 1.7].map((bz) => (
        <Box key={bz} size={[0.5, 0.78, 0.08]} pos={[-1.72, 0.4, bz]} color={P.woodDark} />
      ))}
      <Cyl r={0.2} h={0.05} pos={[-1.7, 0.89, 0.8]} color={P.cream} lit={1.1} seg={14} />
      <Cyl r={0.14} h={0.04} pos={[-1.7, 0.93, 1.3]} color={P.gold} seg={12} />
      <Cyl r={0.09} h={0.04} pos={[-1.6, 0.93, 1.55]} color={P.goldLight} seg={10} />
      <Box size={[0.2, 0.12, 0.2]} pos={[-1.85, 0.92, 1.05]} color={P.iron} />
      {[0.35, 0.95, 1.55].map((dz, i) => (
        <group key={dz}>
          <Cyl r={0.24 - i * 0.03} h={0.05} pos={[-2.05, 1.9, dz]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={14} />
          <Box size={[0.03, 0.16, 0.03]} pos={[-2.0, 1.93, dz]} rot={[i, 0, 0]} color={P.iron} />
        </group>
      ))}
      <Box size={[0.06, 0.06, 1.2]} pos={[-2.05, 1.4, 1.15]} color={P.iron} />
      {[0.7, 0.95, 1.2, 1.45, 1.7].map((tz, i) => (
        <Box key={tz} size={[0.04, 0.28 + (i % 2) * 0.1, 0.04]} pos={[-2.02, 1.22, tz]} color={i % 2 ? P.gold : P.woodDark} />
      ))}
      <Box size={[0.45, 1.5, 0.35]} pos={[-0.35, 0.8, 1.85]} color={P.woodDark} />
      <Cyl r={0.15} h={0.04} pos={[-0.35, 1.3, 1.67]} rot={[Math.PI / 2, 0, 0]} color={P.cream} lit={1.2} seg={14} />

      {/* a lamp hung from the vault */}
      <Box size={[0.03, 1.0, 0.03]} pos={[0.1, 2.2, 0.4]} color={P.iron} />
      <Cyl r={0.2} h={0.26} pos={[0.1, 1.6, 0.4]} color={P.warmLight} lit={2} seg={10} />
    </AnnexRoom>
  )
}

/** Elizabeth Tower annex: the clockmaker's workshop and the bell loft, beside the movement room on its +x side. */
export function ElizabethTowerAnnex() {
  return (
    <AnnexRoom x0={2.1} x1={7.4} z0={-2.6} z1={2.6} floor={P.woodDark} wall={P.stone} trim={P.stoneShade} open={['x0']}>
      {/* workbench with a lathe, a vice and a half-built carriage clock */}
      <Box size={[2.6, 0.1, 0.9]} pos={[5.0, 0.93, -2.0]} color={P.wood} receive />
      {[-1.15, 1.15].map((dx) => (
        <Box key={dx} size={[0.12, 0.87, 0.7]} pos={[5.0 + dx, 0.5, -2.0]} color={P.woodDark} />
      ))}
      <Box size={[0.9, 0.2, 0.2]} pos={[4.4, 1.08, -2.0]} color={P.iron} />
      <Box size={[0.2, 0.3, 0.2]} pos={[4.0, 1.13, -2.0]} color={P.iron} />
      <Box size={[0.22, 0.25, 0.22]} pos={[5.55, 1.12, -2.0]} color={P.iron} />
      <Box size={[0.4, 0.34, 0.26]} pos={[5.2, 1.15, -1.8]} color={P.gold} />
      <Cyl r={0.12} h={0.05} pos={[5.2, 1.15, -1.66]} rot={[Math.PI / 2, 0, 0]} color={P.cream} lit={1.2} seg={12} />

      {/* a wall of clock faces and a rack of tools above the bench */}
      {[3.6, 4.4, 5.2, 6.0].map((cx, i) => (
        <group key={cx}>
          <Cyl r={0.26 - (i % 2) * 0.04} h={0.05} pos={[cx, 2.0, -2.55]} rot={[Math.PI / 2, 0, 0]} color={P.cream} seg={14} />
          <Box size={[0.03, 0.18, 0.03]} pos={[cx, 2.05, -2.5]} rot={[0, 0, i * 0.8]} color={P.iron} />
        </group>
      ))}
      <Box size={[1.8, 0.06, 0.06]} pos={[5.0, 1.55, -2.55]} color={P.iron} />
      {[-0.7, -0.35, 0, 0.35, 0.7].map((dx, i) => (
        <Box key={dx} size={[0.05, 0.3 + (i % 2) * 0.1, 0.04]} pos={[5.0 + dx, 1.35, -2.5]} color={i % 2 ? P.gold : P.iron} />
      ))}

      {/* the spare bell on a timber frame, with its clapper (shifted off the room caption) */}
      <group position={[0.4, 0, 1.0]}>
      {[-0.7, 0.7].map((dx) => (
        <Box key={dx} size={[0.16, 2.2, 0.16]} pos={[6.2 + dx * 0.55, 1.15, 0.6]} color={P.woodDark} />
      ))}
      <Box size={[1.2, 0.16, 0.2]} pos={[6.2, 2.2, 0.6]} color={P.woodDark} />
      <Cyl r={0.55} h={0.6} pos={[6.2, 1.45, 0.6]} color={P.gold} seg={14} />
      <Cyl r={0.4} h={0.4} pos={[6.2, 1.9, 0.6]} color={P.goldLight} seg={12} />
      <Cyl r={0.08} h={0.4} pos={[6.2, 1.0, 0.6]} color={P.iron} seg={8} />
      </group>

      {/* stove, kettle and two cups for the keepers */}
      <Box size={[0.8, 0.8, 0.8]} pos={[3.1, 0.46, 1.9]} color={P.iron} />
      <Box size={[0.4, 0.3, 0.04]} pos={[3.1, 0.42, 2.32]} color={P.ember} lit={2} />
      <Cyl r={0.22} h={0.3} pos={[3.1, 1.02, 1.9]} color={P.teal} seg={10} />
      <Box size={[0.9, 0.06, 0.5]} pos={[4.1, 0.55, 2.0]} color={P.wood} />
      {[3.9, 4.25].map((cx) => (
        <Cyl key={cx} r={0.07} h={0.1} pos={[cx, 0.63, 2.0]} color={P.cream} seg={8} />
      ))}

      {/* crates of spare cogs and a leaning ladder */}
      <Box size={[0.7, 0.45, 0.6]} pos={[3.2, 0.3, -0.4]} color={P.kraft} />
      <Box size={[0.65, 0.4, 0.55]} pos={[3.3, 0.74, -0.4]} color={P.wood} />
      <Box size={[0.06, 2.2, 0.06]} pos={[7.2, 1.2, -1.2]} rot={[0.2, 0, 0]} color={P.woodDark} />
      <Box size={[0.06, 2.2, 0.06]} pos={[7.2, 1.2, -0.7]} rot={[0.2, 0, 0]} color={P.woodDark} />
      {[0.4, 0.9, 1.4, 1.9].map((y) => (
        <Box key={y} size={[0.05, 0.05, 0.5]} pos={[7.2, y, -0.95 + y * 0.1]} color={P.woodDark} />
      ))}

      {/* hanging work lamp */}
      <Box size={[0.03, 0.8, 0.03]} pos={[5.0, 2.3, -0.8]} color={P.iron} />
      <Cyl r={0.2} h={0.24} pos={[5.0, 1.85, -0.8]} color={P.warmLight} lit={2} seg={10} />
    </AnnexRoom>
  )
}

/** One rental boot with a blade, standing on its sole. */
function Boot({ pos, color, rot = 0 }: { pos: [number, number, number]; color: string; rot?: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <Box size={[0.12, 0.2, 0.1]} pos={[-0.04, 0.12, 0]} color={color} />
      <Box size={[0.24, 0.08, 0.1]} pos={[0, 0.05, 0]} color={color} />
      <Box size={[0.28, 0.02, 0.02]} pos={[0, 0.0, 0]} color={P.iron} />
    </group>
  )
}

/** Skate-hire booth, inside (booth-local frame, counter hatch on +z): a counter, boot shelves, a sharpening bench and a stove. */
export function SkateHireRoom() {
  return (
    <AnnexRoom x0={-1.9} x1={1.9} z0={-1.5} z1={1.5} floor={P.floorWood} wall={P.wood} trim={P.woodDark} open={['z1']}>
      {/* the counter along the hatch, with a till, a bell and the ticket spike */}
      <Box size={[3.8, 1.0, 0.2]} pos={[0, 0.5, 1.35]} color={P.wood} />
      <Box size={[3.9, 0.06, 0.5]} pos={[0, 1.03, 1.35]} color={P.woodDark} receive />
      <Box size={[0.4, 0.26, 0.3]} pos={[-1.3, 1.2, 1.35]} color={P.iron} />
      <Cyl r={0.1} h={0.08} pos={[0.2, 1.1, 1.35]} color={P.gold} seg={10} />
      <Cyl r={0.02} h={0.2} pos={[1.1, 1.16, 1.35]} color={P.iron} seg={6} />

      {/* shelves of boots by size against a timber back panel */}
      <Box size={[3.8, 2.1, 0.1]} pos={[0, 1.05, -1.45]} color={P.wood} />
      {[0.55, 1.15, 1.75].map((y, row) => (
        <group key={y}>
          <Box size={[3.6, 0.05, 0.4]} pos={[0, y, -1.3]} color={P.woodDark} />
          {[-1.4, -0.9, -0.4, 0.1, 0.6, 1.1, 1.5].map((bx, i) => (
            <Boot key={bx} pos={[bx, y + 0.03, -1.3]} color={(row + i) % 2 ? P.cream : P.tangerine} />
          ))}
        </group>
      ))}

      {/* the sharpening bench: a grindstone throwing a few sparks */}
      <Box size={[1.1, 0.9, 0.6]} pos={[1.2, 0.5, -0.1]} color={P.woodDark} />
      <Cyl r={0.26} h={0.1} pos={[1.2, 1.15, -0.1]} rot={[0, 0, Math.PI / 2]} color={P.stoneShade} seg={16} />
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.04, 0.04, 0.04]} pos={[1.05 - i * 0.07, 1.3 + i * 0.07, -0.1 + (i - 1) * 0.05]} color={P.goldLight} lit={2.2} />
      ))}
      <Box size={[0.4, 0.08, 0.2]} pos={[0.85, 0.99, 0.15]} color={P.iron} />

      {/* a fitting bench with a pair of mittens and a thermos */}
      <Box size={[1.6, 0.1, 0.4]} pos={[-1.0, 0.4, 0.4]} color={P.wood} />
      {[-1.7, -0.3].map((bx) => (
        <Box key={bx} size={[0.1, 0.35, 0.34]} pos={[bx, 0.2, 0.4]} color={P.woodDark} />
      ))}
      <Box size={[0.2, 0.06, 0.16]} pos={[-1.3, 0.48, 0.4]} color={P.clay} />
      <Box size={[0.2, 0.06, 0.16]} pos={[-1.05, 0.48, 0.4]} color={P.clay} />
      <Cyl r={0.06} h={0.22} pos={[-0.6, 0.58, 0.4]} color={P.teal} seg={8} />

      {/* a row of rental lockers, a rental sign and a waiting bench */}
      <Box size={[0.4, 1.5, 1.0]} pos={[-1.65, 0.75, -0.55]} color={P.teal} />
      {[-0.85, -0.55, -0.25].map((lz) => (
        <Box key={lz} size={[0.03, 1.3, 0.02]} pos={[-1.44, 0.75, lz + 0.15]} color={P.iron} />
      ))}
      {[0.4, 1.0].map((ly) => (
        <Box key={ly} size={[0.03, 0.12, 0.2]} pos={[-1.44, ly + 0.2, -0.55]} color={P.cream} />
      ))}
      <Box size={[0.06, 0.4, 1.2]} pos={[1.85, 1.6, 0.7]} color={P.pine} />
      <Box size={[0.04, 0.28, 1.0]} pos={[1.8, 1.6, 0.7]} color={P.cream} />
      <Box size={[1.0, 0.08, 0.34]} pos={[0.0, 0.4, 0.8]} color={P.wood} />
      {[-0.4, 0.4].map((bx) => (
        <Box key={bx} size={[0.08, 0.36, 0.3]} pos={[bx, 0.18, 0.8]} color={P.woodDark} />
      ))}
      <Boot pos={[0.2, 0.48, 0.8]} color={P.tangerine} />
      <Box size={[0.05, 0.05, 1.0]} pos={[1.85, 1.15, -0.8]} color={P.iron} />

      {/* a warm lamp from the rafters */}
      <Box size={[0.03, 0.6, 0.03]} pos={[0, 2.3, 0]} color={P.iron} />
      <Cyl r={0.18} h={0.22} pos={[0, 1.95, 0]} color={P.warmLight} lit={2} seg={10} />
    </AnnexRoom>
  )
}

/** A small penguin-shaped skating aid for first-timers. */
function PenguinAid({ pos, rot = 0 }: { pos: [number, number, number]; rot?: number }) {
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <Cyl r={0.17} h={0.55} pos={[0, 0.3, 0]} color={P.indigo} seg={10} />
      <Cyl r={0.12} h={0.3} pos={[0.07, 0.3, 0]} color={P.snow} seg={8} />
      <Box size={[0.14, 0.04, 0.1]} pos={[0.2, 0.52, 0]} color={P.tangerine} />
      <Box size={[0.04, 0.5, 0.5]} pos={[-0.05, 0.62, 0]} color={P.pineLight} />
      <Box size={[0.4, 0.06, 0.4]} pos={[0, 0.03, 0]} color={P.woodDark} />
    </group>
  )
}

/** Skate-hire annex: the rental store on the -x (camera) side: boots on size racks, penguin aids, a drying rack, a lost-and-found box and a stove. */
export function SkateHireAnnex() {
  return (
    <AnnexRoom x0={-6.6} x1={-1.9} z0={-2.2} z1={2.2} floor={P.woodDark} wall={P.wood} trim={P.woodDark} open={['x1']}>
      {/* two tiers of boot racks on a timber back panel along the far wall, sizes chalked on a board */}
      <Box size={[0.1, 0.45, 4.2]} pos={[-6.5, 0.225, 0]} color={P.wood} />
      {[-1.9, 1.9].map((pz) => <Box key={pz} size={[0.08, 1.6, 0.08]} pos={[-6.45, 0.8, pz]} color={P.woodDark} />)}
      {[0.5, 1.1].map((y, row) => (
        <group key={y}>
          <Box size={[0.45, 0.05, 3.6]} pos={[-6.35, y, 0]} color={P.woodDark} />
          {Array.from({ length: 8 }, (_, i) => (
            <Boot key={i} pos={[-6.35, y + 0.03, -1.6 + i * 0.45]} color={[P.cream, P.tangerine, P.sageMist, P.clay][(i + row) % 4]!} rot={Math.PI / 2} />
          ))}
        </group>
      ))}
      <Box size={[0.06, 0.4, 1.4]} pos={[-6.4, 1.42, 0]} color={P.pine} />
      <Box size={[0.04, 0.28, 1.2]} pos={[-6.36, 1.42, 0]} color={P.cream} />

      {/* the penguin aids, queued up by the door */}
      {[-1.4, -0.7, 0, 0.7].map((pz, i) => (
        <PenguinAid key={pz} pos={[-3.2 - (i % 2) * 0.5, 0.06, pz]} rot={Math.PI / 2 + i * 0.2} />
      ))}

      {/* drying rack of scarves and socks, with a stove to warm it */}
      <Box size={[0.08, 1.6, 0.08]} pos={[-3.8, 0.85, -2.0]} color={P.woodDark} />
      <Box size={[0.08, 1.6, 0.08]} pos={[-2.6, 0.85, -2.0]} color={P.woodDark} />
      <Box size={[1.4, 0.06, 0.06]} pos={[-3.2, 1.6, -2.0]} color={P.woodDark} />
      {[-3.6, -3.3, -3.0, -2.8].map((sx, i) => (
        <Box key={sx} size={[0.14, 0.5, 0.04]} pos={[sx, 1.32, -2.0]} color={[P.tangerine, P.sageMist, P.clay, P.cream][i]!} />
      ))}
      <Box size={[0.7, 0.7, 0.7]} pos={[-2.5, 0.41, -1.0]} color={P.iron} />
      <Box size={[0.36, 0.26, 0.04]} pos={[-2.15, 0.4, -1.0]} color={P.ember} lit={2} />
      <Cyl r={0.06} h={1.1} pos={[-2.55, 1.2, -1.2]} color={P.iron} seg={6} />

      {/* lost-and-found box, and a bucket of polish with a rag */}
      <Box size={[0.8, 0.45, 0.6]} pos={[-4.6, 0.3, 1.7]} color={P.kraft} />
      <Box size={[0.2, 0.12, 0.16]} pos={[-4.7, 0.58, 1.7]} color={P.clay} />
      <Box size={[0.24, 0.1, 0.12]} pos={[-4.45, 0.57, 1.75]} color={P.sageMist} />
      <Cyl r={0.2} h={0.3} pos={[-3.3, 0.21, 1.8]} color={P.teal} seg={10} />

      {/* work lamp */}
      <Box size={[0.03, 0.8, 0.03]} pos={[-4.4, 2.3, 0]} color={P.iron} />
      <Cyl r={0.2} h={0.24} pos={[-4.4, 1.85, 0]} color={P.warmLight} lit={2} seg={10} />
      {/* a woven rug, and a stack of spare-skate crates */}
      <Box size={[2.4, 0.02, 2.6]} pos={[-4.4, 0.08, 0.3]} color={P.indigo} receive />
      <Box size={[2.1, 0.02, 2.3]} pos={[-4.4, 0.1, 0.3]} color={P.cream} />
      {[0, 1].map((i) => <Box key={i} size={[0.7, 0.35, 0.5]} pos={[-5.4, 0.24 + i * 0.36, -1.9]} color={P.kraft} rot={[0, i * 0.2, 0]} />)}
    </AnnexRoom>
  )
}
