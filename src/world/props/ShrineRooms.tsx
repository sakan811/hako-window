import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Cyl, Dots } from './parts'
import type { V3 } from './parts'
import { AnnexRoom } from './Annex'

// Rooms for the shrine's rabbit hole (see Shrine.tsx). Shrine-local frame: the offering box and steps face +z, and the annex
// lies on +x, the camera side at the default view. Scenery only: no colliders, no activities.

const SHIDE: V3[] = Array.from({ length: 7 }, (_, i) => [-1.8 + i * 0.6, 1.95, 1.9] as V3)

/** One omamori charm: a small brocade pouch with a cord. */
function Omamori({ pos, color }: { pos: V3; color: string }) {
  return (
    <group position={pos}>
      <Box size={[0.12, 0.2, 0.03]} pos={[0, 0, 0]} color={color} kind="paper" />
      <Box size={[0.12, 0.04, 0.035]} pos={[0, 0.1, 0]} color={P.gold} />
    </group>
  )
}

/** The sanctuary, inside: a wooden hall with the altar, bronze mirror, drum and a rope of paper shide (shrine-local, floor at y = 0). */
export function ShrineRoom() {
  const bellGeo = useMemo(() => new THREE.SphereGeometry(0.16, 10, 8), [])
  return (
    <AnnexRoom x0={-2.6} x1={2.6} z0={-2.4} z1={2.4} floor={P.floorWood} wall={P.wood} trim={P.vermilion} open={['x1']}>
      {/* glowing back panel, a high altar with the bronze mirror, sakaki vases and offering trays */}
      <Box size={[4.6, 1.8, 0.1]} pos={[0, 0.9, -2.3]} color={P.wood} />
      <Box size={[3.2, 1.0, 0.05]} pos={[0, 1.2, -2.2]} color={P.warmLight} lit={1.3} />
      <Box size={[2.4, 0.5, 0.9]} pos={[0, 0.3, -1.7]} color={P.woodDark} />
      <Box size={[2.5, 0.06, 1.0]} pos={[0, 0.58, -1.7]} color={P.wood} />
      <Cyl r={0.34} h={0.04} pos={[0, 1.3, -2.15]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} lit={1.2} seg={18} />
      <Box size={[0.08, 0.5, 0.08]} pos={[0, 0.95, -2.15]} color={P.woodDark} />
      {[-0.9, 0.9].map((dx) => (
        <group key={dx}>
          <Cyl r={0.1} h={0.24} pos={[dx, 0.74, -1.7]} color={P.clay} seg={8} />
          <Cyl r={0.15} h={0.5} pos={[dx, 1.05, -1.7]} color={P.pineLight} seg={6} />
        </group>
      ))}
      {[-0.4, 0.4].map((dx) => (
        <Box key={dx} size={[0.4, 0.05, 0.3]} pos={[dx, 0.64, -1.5]} color={P.cream} kind="paper" />
      ))}

      {/* large taiko drum on a stand, a bell rope and the shimenawa across the room */}
      <Box size={[0.8, 0.5, 0.6]} pos={[-1.7, 0.25, -0.6]} color={P.woodDark} />
      <Cyl r={0.4} h={0.55} pos={[-1.7, 0.78, -0.6]} rot={[0, 0, Math.PI / 2]} color={P.vermilion} seg={16} />
      <Cyl r={0.34} h={0.04} pos={[-1.4, 0.78, -0.6]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={16} />
      {[-2.1, 2.1].map((px) => (
        <Box key={px} size={[0.16, 2.3, 0.16]} pos={[px, 1.15, 1.9]} color={P.vermilion} />
      ))}
      <Cyl r={0.07} h={4.1} pos={[0, 2.1, 1.9]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={8} />
      <Dots points={SHIDE} material={pencil(P.snow, { kind: 'paper' })} radius={0.11} />
      <mesh geometry={bellGeo} material={pencil(P.gold)} position={[0.4, 1.6, 1.9]} />
      <Cyl r={0.03} h={1.4} pos={[0.4, 0.85, 1.9]} color={P.vermilion} seg={6} />

      {/* two lanterns hung from the rafters */}
      {[-1.4, 1.4].map((lx) => (
        <group key={lx}>
          <Box size={[0.03, 0.5, 0.03]} pos={[lx, 2.3, 0]} color={P.iron} />
          <Cyl r={0.2} h={0.36} pos={[lx, 1.88, 0]} color={P.warmLight} lit={2} seg={10} />
        </group>
      ))}
    </AnnexRoom>
  )
}

/** The shrine office (shamusho), the annex on +x: charm counter, wall of ema plaques, fortune box and a rack of tied fortunes. */
export function ShrineAnnex() {
  const charms = [P.vermilion, P.tangerine, P.sageMist, P.clay, P.cream]
  return (
    <AnnexRoom x0={2.6} x1={7.6} z0={-2.6} z1={2.6} floor={P.bamboo} wall={P.cream} trim={P.woodDark} open={['x0', 'x1', 'z1']}>
      {/* charm counter along the east side with a low open omamori rack (open on +x so the camera sees in) */}
      <Box size={[0.9, 0.9, 4.0]} pos={[6.7, 0.45, 0]} color={P.woodDark} />
      <Box size={[1.0, 0.06, 4.1]} pos={[6.7, 0.93, 0]} color={P.wood} receive />
      {/* low peg rack for omamori resting on the east edge of the counter */}
      {[-1.95, 1.95].map((pz) => (
        <Box key={`post${pz}`} size={[0.06, 0.46, 0.06]} pos={[7.1, 1.19, pz]} color={P.woodDark} />
      ))}
      <Box size={[0.05, 0.04, 4.0]} pos={[7.1, 1.38, 0]} color={P.woodDark} />
      <Box size={[0.05, 0.04, 4.0]} pos={[7.1, 1.12, 0]} color={P.woodDark} />
      {[1.08, 1.34].map((y, row) =>
        Array.from({ length: 9 }, (_, i) => <Omamori key={`${row}${i}`} pos={[7.06, y, -1.8 + i * 0.45]} color={charms[(i + row) % charms.length]!} />),
      )}
      {/* welcoming chibi miko attendant standing behind the charm counter, facing -x */}
      <group position={[7.32, 0.06, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
        <Cyl r={0.18} h={0.56} pos={[0, 0.28, 0]} color={P.vermilion} seg={10} />
        <Box size={[0.3, 0.34, 0.2]} pos={[0, 0.72, 0]} color={P.snow} kind="paper" />
        <Box size={[0.1, 0.26, 0.14]} pos={[-0.2, 0.7, 0.04]} rot={[0.2, 0, 0.18]} color={P.snow} kind="paper" />
        <Box size={[0.1, 0.26, 0.14]} pos={[0.2, 0.7, 0.04]} rot={[0.2, 0, -0.18]} color={P.snow} kind="paper" />
        <Cyl r={0.17} h={0.3} pos={[0, 1.06, 0]} color={P.cream} seg={12} />
        <Cyl r={0.185} h={0.18} pos={[0, 1.16, -0.03]} color={P.iron} seg={12} />
        <Box size={[0.24, 0.06, 0.06]} pos={[0, 1.12, -0.17]} color={P.vermilion} />
      </group>
      {/* a tray of charms and a cash box on the counter */}
      {[-0.9, 0, 0.9].map((cz, i) => (
        <Omamori key={cz} pos={[6.5, 1.06, cz]} color={charms[i]!} />
      ))}
      <Box size={[0.4, 0.2, 0.3]} pos={[6.6, 1.06, 1.6]} color={P.iron} />

      {/* ema wall: rows of wooden prayer plaques on the north side */}
      <Box size={[4.0, 0.08, 0.1]} pos={[5.0, 1.9, -2.5]} color={P.woodDark} />
      <Box size={[4.0, 0.08, 0.1]} pos={[5.0, 0.7, -2.5]} color={P.woodDark} />
      {[0.9, 1.4].map((y, row) =>
        Array.from({ length: 8 }, (_, i) => i === 3 || i === 4 ? null : (
          <Box key={`${row}${i}`} size={[0.34, 0.28, 0.03]} pos={[3.3 + i * 0.47, y, -2.45]} rot={[0, 0, ((i * 7 + row * 3) % 5) * 0.03 - 0.06]} color={i % 3 ? P.kraft : P.beige} />
        )),
      )}

      {/* fortune box (omikuji) with a drawer of paper slips, and a low tying rack hung with white fortunes */}
      <Box size={[0.7, 0.9, 0.5]} pos={[3.6, 0.45, 1.9]} color={P.vermilion} />
      <Box size={[0.5, 0.06, 0.3]} pos={[3.6, 0.93, 1.9]} color={P.gold} />
      <Box size={[0.08, 1.12, 0.08]} pos={[4.9, 0.56, 2.1]} color={P.woodDark} />
      <Box size={[0.08, 1.12, 0.08]} pos={[6.3, 0.56, 2.1]} color={P.woodDark} />
      <Box size={[1.5, 0.06, 0.08]} pos={[5.6, 1.05, 2.1]} color={P.woodDark} />
      <Box size={[1.5, 0.06, 0.08]} pos={[5.6, 0.72, 2.1]} color={P.woodDark} />
      {Array.from({ length: 9 }, (_, i) => (
        <Box key={i} size={[0.07, 0.24, 0.02]} pos={[4.95 + (i % 5) * 0.28 + (i > 4 ? 0.14 : 0), i > 4 ? 0.72 : 1.05, 2.1]} color={P.snow} kind="paper" />
      ))}

      {/* a kettle on a small charcoal stove for the miko, with a stool */}
      <Box size={[0.6, 0.5, 0.6]} pos={[3.5, 0.28, -1.2]} color={P.iron} />
      <Box size={[0.4, 0.04, 0.4]} pos={[3.5, 0.55, -1.2]} color={P.ember} lit={2} />
      <Cyl r={0.2} h={0.26} pos={[3.5, 0.72, -1.2]} color={P.stoneShade} seg={10} />
      <Cyl r={0.2} h={0.05} pos={[4.4, 0.4, -0.5]} color={P.woodDark} seg={10} />
      <Cyl r={0.04} h={0.38} pos={[4.4, 0.19, -0.5]} color={P.woodDark} seg={6} />

      {/* paper lantern light over the counter */}
      <Box size={[0.03, 0.6, 0.03]} pos={[5.6, 2.3, 0]} color={P.iron} />
      <Cyl r={0.22} h={0.3} pos={[5.6, 1.88, 0]} color={P.warmLight} lit={2} seg={10} />
      {/* goshuin stamp table: brush, ink stone, stamp and a stack of shrine books; a rack of hamaya arrows */}
      <Box size={[1.2, 0.08, 0.7]} pos={[3.6, 0.85, -0.2]} color={P.woodDark} />
      {[-0.5, 0.5].map((dx) => <Box key={dx} size={[0.08, 0.8, 0.6]} pos={[3.6 + dx, 0.45, -0.2]} color={P.wood} />)}
      <Box size={[0.3, 0.05, 0.2]} pos={[3.3, 0.92, -0.2]} color={P.iron} />
      <Box size={[0.04, 0.04, 0.3]} pos={[3.55, 0.92, -0.1]} color={P.bamboo} />
      <Box size={[0.22, 0.16, 0.16]} pos={[3.9, 0.95, -0.3]} color={P.cream} kind="paper" />
      <Box size={[0.12, 0.12, 0.12]} pos={[3.95, 0.93, 0.05]} color={P.vermilion} />
      <Box size={[0.08, 1.6, 0.08]} pos={[4.6, 0.8, 1.1]} color={P.woodDark} />
      {[-0.3, 0, 0.3].map((dz) => (
        <group key={dz}>
          <Box size={[0.04, 0.9, 0.04]} pos={[4.6, 1.2, 1.1 + dz]} color={P.bamboo} />
          <Box size={[0.1, 0.2, 0.04]} pos={[4.6, 1.7, 1.1 + dz]} color={P.vermilion} />
        </group>
      ))}
      {/* a stack of kazaridaru sake barrels with a straw rope, a rug runner and a broom and snow shovel */}
      {[0, 1].map((i) => (
        <Cyl key={i} r={0.42} h={0.6} pos={[7.0, 0.36, 1.2 - i * 0.9]} color={P.wood} seg={12} />
      ))}
      <Cyl r={0.42} h={0.6} pos={[7.0, 0.96, 0.75]} color={P.wood} seg={12} />
      <Cyl r={0.44} h={0.05} pos={[7.0, 0.66, 0.75]} color={P.cream} seg={12} />
      <Box size={[3.4, 0.02, 0.9]} pos={[5.0, 0.08, 0.4]} color={P.vermilion} receive />
      <Box size={[3.2, 0.02, 0.7]} pos={[5.0, 0.1, 0.4]} color={P.cream} />
      <Box size={[0.05, 1.3, 0.05]} pos={[3.0, 0.7, 2.2]} color={P.bamboo} rot={[0, 0, 0.2]} />
      <Box size={[0.3, 0.3, 0.05]} pos={[2.85, 0.1, 2.2]} color={P.kraft} />
      <Box size={[0.4, 0.3, 0.04]} pos={[3.2, 0.3, -2.45]} color={P.iron} rot={[0.2, 0, 0.3]} />
      {/* the shrine crest on the north wall, between the ema, where the camera sees it */}
      <Cyl r={0.46} h={0.05} pos={[4.95, 1.4, -2.47]} rot={[Math.PI / 2, 0, 0]} color={P.vermilion} seg={20} />
      <Cyl r={0.34} h={0.06} pos={[4.95, 1.4, -2.45]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} seg={20} />
      <Cyl r={0.14} h={0.07} pos={[4.95, 1.4, -2.43]} rot={[Math.PI / 2, 0, 0]} color={P.vermilion} seg={12} />
      {/* a hanging scroll either side of the doorway to the sanctuary, and a bamboo-mat runner */}
      {[-0.9, 0.9].map((sz) => (
        <group key={sz}>
          <Box size={[0.03, 1.0, 0.4]} pos={[2.68, 1.2, sz]} color={P.cream} kind="paper" />
          <Box size={[0.06, 0.05, 0.5]} pos={[2.68, 1.74, sz]} color={P.woodDark} />
          <Box size={[0.06, 0.05, 0.5]} pos={[2.68, 0.68, sz]} color={P.woodDark} />
        </group>
      ))}
    </AnnexRoom>
  )
}
