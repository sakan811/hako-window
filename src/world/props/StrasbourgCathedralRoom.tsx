import { P } from '../core/palette'
import { Box, Cyl } from './parts'
import type { V3 } from './parts'
import { AnnexRoom } from './Annex'

// Rooms for Strasbourg Cathedral's rabbit hole (see Cathedral.tsx). Cathedral-local frame: the rose-window facade faces +z,
// and the side-chapel / organ loft annex sits on +x, the camera side at the default view. Scenery only: no colliders, no activities.

/** Local centre [x, z] of the side-chapel / organ loft annex inside the cathedral's frame (for `ANNEX_AT` in core/interiors.ts). */
export const STRASBOURG_CATHEDRAL_ANNEX_AT: [number, number] = [6.4, 0]

const COLUMN_ZS = [-2.2, 0, 2.2] as const
const PEW_ZS = [0.25, 1.35, 2.45] as const
const CANDLE_OFFSETS: ReadonlyArray<{ x: number; y: number; z: number; h: number }> = [
  { x: -0.45, y: 0.92, z: -0.1, h: 0.22 },
  { x: -0.22, y: 0.92, z: -0.1, h: 0.16 },
  { x: 0, y: 0.92, z: -0.1, h: 0.26 },
  { x: 0.24, y: 0.92, z: -0.1, h: 0.18 },
  { x: 0.45, y: 0.92, z: -0.1, h: 0.2 },
  { x: -0.35, y: 0.68, z: 0.16, h: 0.18 },
  { x: -0.12, y: 0.68, z: 0.16, h: 0.24 },
  { x: 0.12, y: 0.68, z: 0.16, h: 0.16 },
  { x: 0.36, y: 0.68, z: 0.16, h: 0.21 },
]

// Pipe heights symmetrically arrayed in a Gothic arch across the organ chest
const ORGAN_PIPES: ReadonlyArray<{ dx: number; h: number; r: number }> = [
  { dx: -1.15, h: 1.35, r: 0.06 },
  { dx: -0.96, h: 1.6, r: 0.065 },
  { dx: -0.77, h: 1.9, r: 0.07 },
  { dx: -0.58, h: 2.15, r: 0.075 },
  { dx: -0.39, h: 1.85, r: 0.07 },
  { dx: -0.2, h: 2.3, r: 0.08 },
  { dx: 0, h: 2.6, r: 0.09 },
  { dx: 0.2, h: 2.3, r: 0.08 },
  { dx: 0.39, h: 1.85, r: 0.07 },
  { dx: 0.58, h: 2.15, r: 0.075 },
  { dx: 0.77, h: 1.9, r: 0.07 },
  { dx: 0.96, h: 1.6, r: 0.065 },
  { dx: 1.15, h: 1.35, r: 0.06 },
]

/** One wooden nave pew facing -z toward the altar. */
function Pew({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      {/* seat plank and backrest */}
      <Box size={[1.85, 0.08, 0.44]} pos={[0, 0.44, 0]} color={P.wood} receive />
      <Box size={[1.85, 0.44, 0.08]} pos={[0, 0.72, 0.2]} color={P.woodDark} />
      <Box size={[1.88, 0.06, 0.1]} pos={[0, 0.96, 0.2]} color={P.wood} />
      {/* end panels and kneeler bar */}
      {[-0.88, 0.88].map((dx) => (
        <Box key={dx} size={[0.09, 0.98, 0.52]} pos={[dx, 0.49, 0.02]} color={P.woodDark} />
      ))}
      <Box size={[1.7, 0.06, 0.16]} pos={[0, 0.14, 0.26]} color={P.woodDark} />
    </group>
  )
}

/** Stylized chibi figure matching the repository's interior attendants (Box/Cyl, P.* only). */
function ChibiFigure({
  pos,
  rotY = 0,
  coat,
  trim,
  skin,
  hair,
  seated = false,
  withTaper = false,
}: {
  pos: V3
  rotY?: number
  coat: string
  trim: string
  skin: string
  hair: string
  seated?: boolean
  withTaper?: boolean
}) {
  const dy = seated ? -0.14 : 0
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* robe / skirt */}
      <Cyl r={0.18} h={seated ? 0.38 : 0.52} pos={[0, (seated ? 0.19 : 0.26), 0]} color={coat} seg={10} />
      {/* torso & collar/stole */}
      <Box size={[0.3, 0.32, 0.2]} pos={[0, 0.66 + dy, 0]} color={coat} />
      <Box size={[0.24, 0.09, 0.22]} pos={[0, 0.78 + dy, 0]} color={trim} kind="paper" />
      {/* arms */}
      <Box size={[0.1, 0.25, 0.12]} pos={[-0.2, 0.64 + dy, 0.03]} rot={[0.22, 0, 0.14]} color={coat} />
      <Box size={[0.1, 0.25, 0.12]} pos={[0.2, 0.64 + dy, 0.03]} rot={[0.22, 0, -0.14]} color={coat} />
      {/* optional brass candle taper for the verger */}
      {withTaper && (
        <group position={[0.22, 0.78 + dy, 0.28]} rotation={[0.9, 0, 0]}>
          <Cyl r={0.015} h={0.5} pos={[0, 0.12, 0]} color={P.gold} seg={6} />
          <Cyl r={0.03} h={0.06} pos={[0, 0.39, 0]} color={P.flame} lit={2.2} seg={6} />
        </group>
      )}
      {/* head & hair cap */}
      <Cyl r={0.16} h={0.28} pos={[0, 0.99 + dy, 0]} color={skin} seg={12} />
      <Cyl r={0.175} h={0.16} pos={[0, 1.09 + dy, -0.02]} color={hair} seg={12} />
    </group>
  )
}

/** The cathedral nave, inside: pink sandstone walls, glowing rose window, stone columns, altar, pews and votive candle rack. */
export function StrasbourgCathedralRoom() {
  return (
    <AnnexRoom x0={-4.2} x1={4.2} z0={-3.6} z1={3.6} floor={P.stoneShade} wall={P.clayLight} trim={P.clay} open={['x1', 'z1']}>
      {/* central red carpet runner (top y = 0.10, well clear of floor top y = 0.06) and gold centre stripe (top y = 0.12) */}
      <Box size={[1.5, 0.04, 6.2]} pos={[0, 0.08, 0.3]} color={P.red} kind="paper" receive />
      <Box size={[0.16, 0.02, 6.0]} pos={[0, 0.11, 0.3]} color={P.gold} kind="paper" />

      {/* sandstone rose-window wall at the north (-z) end */}
      <Box size={[6.8, 3.6, 0.18]} pos={[0, 1.8, -3.45]} color={P.clayLight} receive />
      {[-3.4, -2.0, 2.0, 3.4].map((px) => (
        <Box key={px} size={[0.26, 3.7, 0.28]} pos={[px, 1.85, -3.42]} color={P.clay} />
      ))}
      <Box size={[7.2, 0.18, 0.3]} pos={[0, 3.62, -3.42]} color={P.clay} />

      {/* glowing rose-window light disc with stone ring and radial spokes */}
      <Cyl r={1.25} h={0.14} pos={[0, 2.35, -3.34]} rot={[Math.PI / 2, 0, 0]} color={P.stone} seg={24} />
      <Cyl r={1.06} h={0.08} pos={[0, 2.35, -3.3]} rot={[Math.PI / 2, 0, 0]} color={P.warmLight} lit={1.8} seg={24} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} size={[2.12, 0.07, 0.06]} pos={[0, 2.35, -3.24]} rot={[0, 0, (i * Math.PI) / 4]} color={P.stone} />
      ))}
      <Cyl r={0.28} h={0.09} pos={[0, 2.35, -3.23]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} lit={1.4} seg={16} />

      {/* crimson & gold banners flanking the rose window */}
      {[-2.7, 2.7].map((bx) => (
        <group key={bx}>
          <Box size={[0.56, 1.65, 0.04]} pos={[bx, 2.05, -3.32]} color={P.red} kind="paper" />
          <Box size={[0.42, 0.08, 0.05]} pos={[bx, 2.72, -3.31]} color={P.gold} />
          <Box size={[0.42, 0.08, 0.05]} pos={[bx, 1.4, -3.31]} color={P.gold} />
        </group>
      ))}

      {/* stepped dais and high altar */}
      <Box size={[3.6, 0.16, 1.9]} pos={[0, 0.14, -2.35]} color={P.stone} receive />
      <Box size={[2.8, 0.12, 1.35]} pos={[0, 0.28, -2.4]} color={P.stoneShade} receive />
      <Box size={[2.1, 0.72, 0.85]} pos={[0, 0.7, -2.45]} color={P.stone} />
      <Box size={[2.18, 0.08, 0.92]} pos={[0, 1.1, -2.45]} color={P.cream} kind="paper" />
      <Box size={[2.18, 0.24, 0.04]} pos={[0, 0.96, -1.99]} color={P.cream} kind="paper" />
      {/* golden cross and altar candlesticks */}
      <Box size={[0.08, 0.72, 0.08]} pos={[0, 1.5, -2.55]} color={P.gold} />
      <Box size={[0.42, 0.08, 0.08]} pos={[0, 1.62, -2.55]} color={P.gold} />
      {[-0.72, 0.72].map((cx) => (
        <group key={cx} position={[cx, 1.14, -2.45]}>
          <Cyl r={0.09} h={0.06} pos={[0, 0.03, 0]} color={P.gold} seg={10} />
          <Cyl r={0.035} h={0.28} pos={[0, 0.19, 0]} color={P.gold} seg={8} />
          <Cyl r={0.03} h={0.14} pos={[0, 0.38, 0]} color={P.cream} seg={8} />
          <Cyl r={0.035} h={0.07} pos={[0, 0.48, 0]} color={P.flame} lit={2.1} seg={6} />
        </group>
      ))}
      <Cyl r={0.09} h={0.22} pos={[0.32, 1.25, -2.3]} color={P.goldLight} seg={10} />

      {/* stone columns down both sides of the nave (shorter on the camera side so the view stays open) */}
      {COLUMN_ZS.map((cz) => (
        <group key={cz}>
          <group position={[-3.05, 0, cz]}>
            <Box size={[0.56, 0.22, 0.56]} pos={[0, 0.17, 0]} color={P.stoneShade} />
            <Cyl r={0.2} h={2.25} pos={[0, 1.4, 0]} color={P.stone} seg={12} />
            <Box size={[0.5, 0.18, 0.5]} pos={[0, 2.58, 0]} color={P.clay} />
          </group>
          <group position={[3.05, 0, cz]}>
            <Box size={[0.5, 0.2, 0.5]} pos={[0, 0.16, 0]} color={P.stoneShade} />
            <Cyl r={0.16} h={1.85} pos={[0, 1.18, 0]} color={P.stone} seg={12} />
            <Box size={[0.44, 0.16, 0.44]} pos={[0, 2.16, 0]} color={P.clay} />
          </group>
        </group>
      ))}

      {/* two banks of wooden pews */}
      {PEW_ZS.map((pz) => (
        <group key={pz}>
          <Pew pos={[-1.95, 0.06, pz]} />
          <Pew pos={[1.95, 0.06, pz]} />
        </group>
      ))}

      {/* glowing votive candle rack on the west aisle */}
      <group position={[-3.45, 0.06, 1.1]} rotation={[0, Math.PI / 2, 0]}>
        <Box size={[1.18, 0.08, 0.42]} pos={[0, 0.78, -0.1]} color={P.iron} />
        <Box size={[1.18, 0.08, 0.42]} pos={[0, 0.54, 0.14]} color={P.iron} />
        {[-0.52, 0.52].map((lx) => (
          <Box key={lx} size={[0.06, 0.82, 0.06]} pos={[lx, 0.41, -0.18]} color={P.iron} />
        ))}
        {[-0.52, 0.52].map((lx) => (
          <Box key={`f${lx}`} size={[0.06, 0.58, 0.06]} pos={[lx, 0.29, 0.24]} color={P.iron} />
        ))}
        {CANDLE_OFFSETS.map((c, i) => (
          <group key={i} position={[c.x, c.y, c.z]}>
            <Cyl r={0.04} h={c.h} pos={[0, 0, 0]} color={P.cream} seg={8} />
            <Cyl r={0.032} h={0.065} pos={[0, c.h / 2 + 0.04, 0]} color={P.flame} lit={2.3} seg={6} />
          </group>
        ))}
      </group>

      {/* warm hanging sanctuary lamps */}
      {[-1.55, 1.55].map((lx) => (
        <group key={lx}>
          <Box size={[0.03, 0.65, 0.03]} pos={[lx, 2.35, -1.25]} color={P.iron} />
          <Cyl r={0.18} h={0.28} pos={[lx, 1.9, -1.25]} color={P.warmLight} lit={2.0} seg={10} />
        </group>
      ))}

      {/* Chibi figure 1: verger tending the votive candle rack */}
      <ChibiFigure
        pos={[-2.75, 0.06, 1.55]}
        rotY={-Math.PI / 2 - 0.3}
        coat={P.coatBlue}
        trim={P.cream}
        skin={P.skin}
        hair={P.woodDark}
        withTaper
      />

      {/* Chibi figure 2: visitor seated on the east pew facing the altar */}
      <ChibiFigure
        pos={[1.8, 0.28, 1.38]}
        rotY={Math.PI}
        coat={P.coatGreen}
        trim={P.scarf}
        skin={P.skinTan}
        hair={P.cocoa}
        seated
      />
    </AnnexRoom>
  )
}

/** Side-chapel / organ loft annex on local +x, kept open on x0, x1 and z1 so the default (+x, +z) view stays wide open. */
export function StrasbourgCathedralAnnex() {
  return (
    <AnnexRoom x0={4.2} x1={8.6} z0={-2.8} z1={2.8} floor={P.stone} wall={P.clayLight} trim={P.clay} open={['x0', 'x1', 'z1']}>
      {/* red carpet runner leading in from the nave (top y = 0.10, gold stripe top y = 0.12) */}
      <Box size={[3.0, 0.04, 1.1]} pos={[5.8, 0.08, 0]} color={P.red} kind="paper" receive />
      <Box size={[2.8, 0.02, 0.14]} pos={[5.8, 0.11, 0]} color={P.gold} kind="paper" />

      {/* pipe organ against the -z back wall */}
      <group position={[6.4, 0.06, -2.2]}>
        {/* wooden organ case and base */}
        <Box size={[2.9, 1.05, 0.78]} pos={[0, 0.525, 0]} color={P.woodDark} receive />
        <Box size={[2.98, 0.08, 0.86]} pos={[0, 1.08, 0.02]} color={P.wood} />
        {/* keyboard manual facing +z */}
        <Box size={[1.15, 0.14, 0.28]} pos={[0, 0.88, 0.44]} color={P.wood} />
        <Box size={[1.0, 0.06, 0.16]} pos={[0, 0.96, 0.48]} color={P.cream} />
        {/* side sandstone pilasters framing the pipes */}
        {[-1.38, 1.38].map((px) => (
          <group key={px}>
            <Box size={[0.24, 2.35, 0.28]} pos={[px, 2.25, -0.1]} color={P.clay} />
            <Box size={[0.3, 0.12, 0.34]} pos={[px, 3.45, -0.1]} color={P.stone} />
          </group>
        ))}
        {/* golden organ pipes */}
        {ORGAN_PIPES.map((p, i) => (
          <group key={i} position={[p.dx, 1.12, -0.06]}>
            <Cyl r={p.r} h={p.h} pos={[0, p.h / 2, 0]} color={i % 2 === 0 ? P.gold : P.goldLight} seg={10} />
            <Box size={[p.r * 2.1, 0.05, p.r * 2.1]} pos={[0, 0.06, 0]} color={P.woodDark} />
          </group>
        ))}
        {/* warm back glow behind the pipes */}
        <Box size={[2.4, 1.6, 0.05]} pos={[0, 2.0, -0.32]} color={P.warmLight} lit={1.1} />
      </group>

      {/* small wooden organ bench */}
      <group position={[6.4, 0.06, -1.25]}>
        <Box size={[1.1, 0.08, 0.36]} pos={[0, 0.46, 0]} color={P.wood} receive />
        {[-0.46, 0.46].map((dx) => (
          <Box key={dx} size={[0.08, 0.44, 0.3]} pos={[dx, 0.22, 0]} color={P.woodDark} />
        ))}
      </group>

      {/* side-chapel prayer table / lectern with open hymnbook and single candle */}
      <group position={[7.65, 0.06, 1.25]} rotation={[0, -0.4, 0]}>
        <Box size={[0.85, 0.07, 0.52]} pos={[0, 0.72, 0]} color={P.wood} receive />
        {[-0.34, 0.34].map((dx) => (
          <Box key={dx} size={[0.07, 0.7, 0.4]} pos={[dx, 0.35, 0]} color={P.woodDark} />
        ))}
        <Box size={[0.38, 0.05, 0.26]} pos={[-0.12, 0.78, 0.02]} rot={[0.12, 0.1, 0]} color={P.cream} kind="paper" />
        <Cyl r={0.04} h={0.18} pos={[0.26, 0.84, -0.06]} color={P.cream} seg={8} />
        <Cyl r={0.032} h={0.065} pos={[0.26, 0.96, -0.06]} color={P.flame} lit={2.1} seg={6} />
      </group>

      {/* small hanging lamp over the organ loft */}
      <Box size={[0.03, 0.55, 0.03]} pos={[6.4, 2.55, -0.6]} color={P.iron} />
      <Cyl r={0.17} h={0.26} pos={[6.4, 2.15, -0.6]} color={P.warmLight} lit={1.9} seg={10} />

      {/* Chibi figure 3: visitor / organist seated at the organ bench facing the pipes */}
      <ChibiFigure
        pos={[6.4, 0.24, -1.25]}
        rotY={Math.PI}
        coat={P.coatRed}
        trim={P.beige}
        skin={P.skin}
        hair={P.cocoa}
        seated
      />
    </AnnexRoom>
  )
}
