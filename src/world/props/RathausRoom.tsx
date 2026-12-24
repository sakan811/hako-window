import * as THREE from 'three'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { AnnexRoom } from './Annex'
import { Box, Cyl } from './parts'
import type { V3 } from './parts'

// Rooms for the Vienna Rathaus rabbit hole (see Rathaus.tsx).
// Rathaus-local frame: main block front faces +z, Festsaal spans x: -5.4..4.6, z: -3.1..3.1,
// and the Kaffeehaus foyer annex attaches seamlessly on +x (x: 4.6..9.8, z: -3.1..3.1).
// Max corner distance from (0, 0) is hypot(9.8, 3.1) ~= 10.28 m, well inside STAGE_RADIUS (12.5 m).
// Scenery only: no colliders, no activities.

/** Exact local centre of the Viennese Kaffeehaus foyer annex (used by core/interiors.ts ANNEX_AT). */
export const RATHAUS_ANNEX_AT: [number, number] = [7.2, 0]

/** Pointed Gothic arch in XY: unit width, unit height; depth 1 along +z. */
const UNIT_ARCH = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0.5, 0.65)
  s.quadraticCurveTo(0.42, 0.88, 0, 1)
  s.quadraticCurveTo(-0.42, 0.88, -0.5, 0.65)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
})()

/** Small stylized standing chibi figure built from Box/Cyl primitives using P.* tokens. */
function StandingChibi({
  pos,
  rotY = 0,
  coat,
  scarf,
  skin = P.skin,
  hair = P.woodDark,
  apron,
}: {
  pos: V3
  rotY?: number
  coat: string
  scarf?: string
  skin?: string
  hair?: string
  apron?: string
}) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* boots / lower legs */}
      <Box size={[0.11, 0.22, 0.14]} pos={[-0.08, 0.11, 0]} color={P.iron} />
      <Box size={[0.11, 0.22, 0.14]} pos={[0.08, 0.11, 0]} color={P.iron} />
      {/* coat body */}
      <Cyl r={0.18} h={0.5} pos={[0, 0.46, 0]} color={coat} seg={10} />
      {apron && <Box size={[0.26, 0.42, 0.06]} pos={[0, 0.42, 0.16]} color={apron} />}
      {/* scarf */}
      {scarf && <Cyl r={0.15} h={0.09} pos={[0, 0.72, 0]} color={scarf} seg={10} />}
      {/* arms */}
      <Box size={[0.09, 0.26, 0.1]} pos={[-0.2, 0.54, 0.02]} rot={[0.12, 0, 0.18]} color={coat} />
      <Box size={[0.09, 0.26, 0.1]} pos={[0.2, 0.54, 0.02]} rot={[0.12, 0, -0.18]} color={coat} />
      {/* head & hair */}
      <Cyl r={0.165} h={0.29} pos={[0, 0.91, 0]} color={skin} seg={12} />
      <Cyl r={0.18} h={0.15} pos={[0, 1.0, -0.02]} color={hair} seg={12} />
    </group>
  )
}

/** Small stylized seated chibi guest for the Viennese café tables. */
function SeatedChibi({
  pos,
  rotY = 0,
  coat,
  scarf,
  skin = P.skin,
  hair = P.woodDark,
}: {
  pos: V3
  rotY?: number
  coat: string
  scarf?: string
  skin?: string
  hair?: string
}) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* seated thighs / legs extending forward (+z) */}
      <Box size={[0.28, 0.14, 0.26]} pos={[0, 0.48, 0.08]} color={coat} />
      <Box size={[0.09, 0.34, 0.1]} pos={[-0.08, 0.24, 0.2]} color={P.iron} />
      <Box size={[0.09, 0.34, 0.1]} pos={[0.08, 0.24, 0.2]} color={P.iron} />
      {/* torso */}
      <Cyl r={0.165} h={0.36} pos={[0, 0.68, 0]} color={coat} seg={10} />
      {scarf && <Cyl r={0.14} h={0.08} pos={[0, 0.87, 0]} color={scarf} seg={10} />}
      {/* arms resting toward the table */}
      <Box size={[0.085, 0.22, 0.09]} pos={[-0.18, 0.72, 0.1]} rot={[-0.7, 0, 0.15]} color={coat} />
      <Box size={[0.085, 0.22, 0.09]} pos={[0.18, 0.72, 0.1]} rot={[-0.7, 0, -0.15]} color={coat} />
      {/* head & hair */}
      <Cyl r={0.16} h={0.28} pos={[0, 1.04, 0]} color={skin} seg={12} />
      <Cyl r={0.175} h={0.14} pos={[0, 1.13, -0.02]} color={hair} seg={12} />
    </group>
  )
}

/** Low warm candelabra / lantern stand for the Festsaal. */
function Candelabra({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.06, z]}>
      {/* stepped base */}
      <Cyl r={0.24} h={0.06} pos={[0, 0.03, 0]} color={P.iron} seg={10} />
      <Cyl r={0.15} h={0.08} pos={[0, 0.1, 0]} color={P.gold} seg={10} />
      {/* slender brass stem */}
      <Cyl r={0.04} h={1.25} pos={[0, 0.76, 0]} color={P.gold} seg={8} />
      <Cyl r={0.08} h={0.06} pos={[0, 1.38, 0]} color={P.goldLight} seg={8} />
      {/* cross-arm and three glowing candles */}
      <Box size={[0.52, 0.045, 0.045]} pos={[0, 1.4, 0]} color={P.gold} />
      {[-0.22, 0, 0.22].map((dx, i) => (
        <group key={dx} position={[dx, i === 1 ? 1.52 : 1.46, 0]}>
          <Cyl r={0.055} h={0.03} pos={[0, -0.03, 0]} color={P.goldLight} seg={8} />
          <Cyl r={0.032} h={0.14} pos={[0, 0.05, 0]} color={P.cream} seg={8} />
          <Box size={[0.045, 0.08, 0.045]} pos={[0, 0.16, 0]} color={P.warmLight} lit={2.1} />
        </group>
      ))}
    </group>
  )
}

/** Thonet-style bentwood café stool. */
function BentwoodStool({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.06, z]}>
      <Cyl r={0.22} h={0.05} pos={[0, 0.42, 0]} color={P.woodDark} seg={12} />
      <Cyl r={0.18} h={0.025} pos={[0, 0.455, 0]} color={P.clay} seg={12} />
      <Cyl r={0.14} h={0.03} pos={[0, 0.18, 0]} color={P.woodDark} seg={10} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        return <Cyl key={i} r={0.022} h={0.42} pos={[Math.cos(a) * 0.14, 0.21, Math.sin(a) * 0.14]} color={P.woodDark} seg={6} />
      })}
    </group>
  )
}

/** Round marble-top Viennese café table with optional cups and cake plate. */
function CafeTable({ x, z, r = 0.56, withService = false }: { x: number; z: number; r?: number; withService?: boolean }) {
  return (
    <group position={[x, 0.06, z]}>
      {/* cast-iron pedestal */}
      <Cyl r={0.28} h={0.05} pos={[0, 0.025, 0]} color={P.iron} seg={12} />
      <Cyl r={0.045} h={0.62} pos={[0, 0.36, 0]} color={P.iron} seg={8} />
      {/* brass collar + cream marble top */}
      <Cyl r={r + 0.025} h={0.035} pos={[0, 0.675, 0]} color={P.gold} seg={20} />
      <Cyl r={r} h={0.045} pos={[0, 0.705, 0]} color={P.cream} seg={20} receive />
      {/* tiny brass candle lamp in centre */}
      <Cyl r={0.045} h={0.03} pos={[0, 0.742, 0]} color={P.gold} seg={8} />
      <Box size={[0.045, 0.09, 0.045]} pos={[0, 0.79, 0]} color={P.warmLight} lit={1.9} />
      {withService && (
        <>
          {/* two Melange coffee cups on saucers */}
          {[-0.28, 0.28].map((dx) => (
            <group key={dx} position={[dx, 0.735, -0.05]}>
              <Cyl r={0.075} h={0.018} pos={[0, 0.009, 0]} color={P.snow} kind="default" seg={10} />
              <Cyl r={0.042} h={0.06} pos={[0, 0.045, 0]} color={P.snow} kind="default" seg={10} />
              <Cyl r={0.036} h={0.012} pos={[0, 0.072, 0]} color={P.cocoa} seg={10} />
            </group>
          ))}
          {/* shared slice of Sachertorte on a cream plate */}
          <Cyl r={0.095} h={0.02} pos={[0.02, 0.738, 0.22]} color={P.snow} kind="default" seg={12} />
          <Box size={[0.11, 0.065, 0.09]} pos={[0.02, 0.778, 0.22]} color={P.cocoa} />
          <Box size={[0.115, 0.015, 0.095]} pos={[0.02, 0.812, 0.22]} color={P.clayDeep} />
        </>
      )}
    </group>
  )
}

/** Grand neo-Gothic Festsaal inside the Vienna Rathaus (local frame, open on +x and +z camera sides). */
export function RathausRoom() {
  const windowXs = [-3.8, -2.0, -0.2, 1.6, 3.4]
  const pilasterXs = [-4.7, -2.9, -1.1, 0.7, 2.5, 4.3]
  return (
    <AnnexRoom x0={-5.4} x1={4.6} z0={-3.1} z1={3.1} floor={P.stone} wall={P.beige} trim={P.gold} open={['x1', 'z1']}>
      {/* tall neo-Gothic back wall (-z) with cornice, gilded pilasters and arched glowing windows */}
      <Box size={[9.9, 2.38, 0.14]} pos={[-0.4, 2.09, -3.0]} color={P.beige} receive />
      <Box size={[10.1, 0.14, 0.28]} pos={[-0.4, 3.34, -2.98]} color={P.gold} />
      <Box size={[10.1, 0.1, 0.34]} pos={[-0.4, 3.46, -2.98]} color={P.stoneShade} />

      {/* arched glowing windows along the -z back wall */}
      {windowXs.map((wx) => (
        <group key={wx} position={[wx, 0.96, -2.93]}>
          <mesh geometry={UNIT_ARCH} material={pencil(P.stoneShade)} position={[0, 0, -0.01]} scale={[1.18, 2.1, 0.07]} />
          <mesh geometry={UNIT_ARCH} material={glow(P.warmLight, 1.6)} position={[0, 0.04, 0.03]} scale={[0.92, 1.88, 0.05]} />
          {/* mullion & transom */}
          <Box size={[0.055, 1.84, 0.06]} pos={[0, 0.95, 0.06]} color={P.stoneShade} />
          <Box size={[0.9, 0.055, 0.06]} pos={[0, 0.85, 0.06]} color={P.stoneShade} />
          <Box size={[1.32, 0.1, 0.16]} pos={[0, -0.02, 0.05]} color={P.stoneShade} />
        </group>
      ))}

      {/* gilded pilasters between every window */}
      {pilasterXs.map((px) => (
        <group key={px} position={[px, 0.06, -2.86]}>
          <Box size={[0.36, 0.46, 0.28]} pos={[0, 0.23, 0]} color={P.stoneShade} />
          <Box size={[0.24, 2.66, 0.18]} pos={[0, 1.79, 0]} color={P.gold} />
          <Box size={[0.36, 0.16, 0.26]} pos={[0, 3.16, 0]} color={P.goldLight} />
        </group>
      ))}

      {/* crimson carpet runner with gold border strips (top y = 0.10, border top y = 0.12 -> >= 0.02 m apart) */}
      <Box size={[7.6, 0.04, 2.2]} pos={[0.7, 0.08, 0]} color={P.redDeep} receive />
      <Box size={[7.6, 0.02, 0.14]} pos={[0.7, 0.11, -1.03]} color={P.gold} />
      <Box size={[7.6, 0.02, 0.14]} pos={[0.7, 0.11, 1.03]} color={P.gold} />

      {/* ceremonial stone dais at the west end (-x) with crimson carpet and heraldic crest */}
      <Box size={[2.0, 0.16, 3.4]} pos={[-4.25, 0.14, 0]} color={P.stoneShade} receive />
      <Box size={[1.8, 0.04, 2.4]} pos={[-4.2, 0.24, 0]} color={P.red} receive />
      {/* low heraldic banner panel on the west wall */}
      <Box size={[0.14, 1.4, 2.2]} pos={[-5.25, 1.65, 0]} color={P.stoneShade} />
      <Box size={[0.06, 1.05, 0.85]} pos={[-5.16, 1.65, 0]} color={P.clay} />
      <Box size={[0.08, 0.18, 0.85]} pos={[-5.14, 1.65, 0]} color={P.goldLight} />
      <Box size={[0.08, 1.05, 0.18]} pos={[-5.14, 1.65, 0]} color={P.goldLight} />

      {/* small velvet ceremony bench on the dais edge */}
      <Box size={[0.55, 0.34, 1.4]} pos={[-4.55, 0.43, 0]} color={P.woodDark} />
      <Box size={[0.5, 0.08, 1.32]} pos={[-4.55, 0.63, 0]} color={P.red} />

      {/* four low warm candelabra stands flanking the crimson carpet */}
      {[-2.2, 1.9].flatMap((cx) =>
        [-1.75, 1.75].map((cz) => <Candelabra key={`${cx}${cz}`} x={cx} z={cz} />),
      )}

      {/* gilded doorway jambs framing the open pass-through to the Kaffeehaus annex */}
      {[-1.75, 1.75].map((dz) => (
        <group key={dz} position={[4.55, 0.06, dz]}>
          <Box size={[0.32, 0.45, 0.32]} pos={[0, 0.225, 0]} color={P.stoneShade} />
          <Box size={[0.24, 1.95, 0.24]} pos={[0, 1.42, 0]} color={P.gold} />
          <Box size={[0.32, 0.14, 0.32]} pos={[0, 2.42, 0]} color={P.goldLight} />
        </group>
      ))}

      {/* Chibi figure #1: visitor admiring the Festsaal windows & heraldic dais */}
      <StandingChibi pos={[-1.05, 0.1, 0.3]} rotY={-Math.PI * 0.72} coat={P.coatBlue} scarf={P.scarf} hair={P.woodDark} />
    </AnnexRoom>
  )
}

/** Viennese Kaffeehaus foyer annex on local +x (open on x0, x1, z1 so nothing blocks the default camera). */
export function RathausAnnex() {
  return (
    <AnnexRoom x0={4.6} x1={9.8} z0={-3.1} z1={3.1} floor={P.floorWood} wall={P.cream} trim={P.woodDark} open={['x0', 'x1', 'z1']}>
      {/* decorative warm carpet under the café seating area */}
      <Box size={[4.2, 0.02, 2.5]} pos={[7.2, 0.08, 1.2]} color={P.clayDeep} receive />
      <Box size={[3.9, 0.02, 2.2]} pos={[7.2, 0.1, 1.2]} color={P.beige} receive />

      {/* subtle chalkboard menu & two warm brass wall sconces on the north (-z) wall */}
      <Box size={[1.6, 0.76, 0.06]} pos={[6.6, 1.55, -2.96]} color={P.woodDark} />
      <Box size={[1.44, 0.62, 0.04]} pos={[6.6, 1.55, -2.93]} color={P.iron} />
      {[1.68, 1.52, 1.38].map((ly, i) => (
        <Box key={ly} size={[0.9 - i * 0.14, 0.035, 0.02]} pos={[6.56, ly, -2.9]} color={P.cream} />
      ))}
      {[5.35, 8.25].map((sx) => (
        <group key={sx} position={[sx, 1.5, -2.92]}>
          <Box size={[0.1, 0.24, 0.08]} pos={[0, 0, 0]} color={P.gold} />
          <Cyl r={0.09} h={0.18} pos={[0, 0.08, 0.12]} color={P.warmLight} lit={1.9} seg={8} />
        </group>
      ))}

      {/* pastry counter & coffee bar along the north half */}
      <Box size={[3.8, 0.84, 0.92]} pos={[7.35, 0.48, -1.65]} color={P.woodDark} />
      <Box size={[3.92, 0.06, 1.04]} pos={[7.35, 0.93, -1.65]} color={P.cream} receive />

      {/* glowing pastry vitrine on the west half of the counter */}
      <group position={[6.4, 0.96, -1.6]}>
        <Box size={[1.65, 0.04, 0.68]} pos={[0, 0.02, 0]} color={P.gold} />
        <Box size={[1.55, 0.05, 0.58]} pos={[0, 0.06, 0]} color={P.warmLight} lit={1.4} />
        {/* brass corner posts and top rail */}
        {[-0.78, 0.78].flatMap((vx) =>
          [-0.3, 0.3].map((vz) => <Box key={`${vx}${vz}`} size={[0.04, 0.52, 0.04]} pos={[vx, 0.28, vz]} color={P.gold} />),
        )}
        <Box size={[1.62, 0.04, 0.66]} pos={[0, 0.54, 0]} color={P.gold} />
        <Box size={[1.5, 0.03, 0.54]} pos={[0, 0.56, 0]} color={P.coolLight} lit={0.45} />
        {/* Viennese cakes & strudel inside the vitrine */}
        {/* Sachertorte */}
        <Cyl r={0.17} h={0.14} pos={[-0.48, 0.16, 0.02]} color={P.cocoa} seg={14} />
        <Cyl r={0.175} h={0.03} pos={[-0.48, 0.23, 0.02]} color={P.clayDeep} seg={14} />
        {/* Apfelstrudel loaf with powdered sugar top */}
        <Box size={[0.42, 0.12, 0.2]} pos={[0.02, 0.15, -0.02]} color={P.kraft} />
        <Box size={[0.38, 0.03, 0.16]} pos={[0.02, 0.22, -0.02]} color={P.snow} />
        {/* cream tarts / pastries */}
        {[0.44, 0.6].map((tx, i) => (
          <group key={tx} position={[tx, 0.13, i === 0 ? 0.08 : -0.09]}>
            <Cyl r={0.08} h={0.09} pos={[0, 0, 0]} color={P.beige} seg={10} />
            <Cyl r={0.065} h={0.05} pos={[0, 0.06, 0]} color={i === 0 ? P.tangerine : P.cream} seg={10} />
          </group>
        ))}
      </group>

      {/* coffee bar with brass espresso machine & espresso pots on the east half */}
      <group position={[8.3, 0.96, -1.68]}>
        <Box size={[0.78, 0.42, 0.46]} pos={[0, 0.21, 0]} color={P.gold} />
        <Box size={[0.82, 0.08, 0.5]} pos={[0, 0.44, 0]} color={P.goldLight} />
        <Box size={[0.56, 0.16, 0.12]} pos={[0, 0.22, 0.24]} color={P.iron} />
        {/* two brass espresso pots */}
        <Cyl r={0.085} h={0.22} pos={[0.54, 0.11, 0.08]} color={P.gold} seg={10} />
        <Cyl r={0.05} h={0.06} pos={[0.54, 0.24, 0.08]} color={P.goldLight} seg={8} />
        <Cyl r={0.07} h={0.18} pos={[0.72, 0.09, -0.04]} color={P.goldLight} seg={10} />
        {/* stacked porcelain cups */}
        {[-0.56, -0.72].map((cx) => (
          <group key={cx} position={[cx, 0.06, 0.12]}>
            <Cyl r={0.05} h={0.08} pos={[0, 0, 0]} color={P.snow} kind="default" seg={8} />
            <Cyl r={0.048} h={0.08} pos={[0, 0.085, 0]} color={P.cream} seg={8} />
          </group>
        ))}
      </group>

      {/* Chibi figure #2: barista standing behind the pastry/coffee counter, facing +z */}
      <StandingChibi pos={[7.35, 0.06, -2.42]} rotY={0} coat={P.beige} apron={P.iron} skin={P.skin} hair={P.woodDark} />

      {/* Table 1 with two seated guests enjoying Melange & Sachertorte */}
      <CafeTable x={6.2} z={1.1} r={0.56} withService />
      <BentwoodStool x={5.45} z={1.1} />
      <BentwoodStool x={6.95} z={1.1} />
      {/* Chibi figure #3: seated guest A */}
      <SeatedChibi pos={[5.45, 0.06, 1.1]} rotY={Math.PI / 2} coat={P.clay} scarf={P.cream} skin={P.skinTan} hair={P.woodDark} />
      {/* Chibi figure #4: seated guest B */}
      <SeatedChibi pos={[6.95, 0.06, 1.1]} rotY={-Math.PI / 2} coat={P.coatGreen} scarf={P.coatMustard} skin={P.skin} hair={P.gold} />

      {/* Table 2: smaller open marble bistro table */}
      <CafeTable x={8.55} z={1.4} r={0.48} />
      <BentwoodStool x={7.9} z={1.4} />
      <BentwoodStool x={9.2} z={1.4} />
    </AnnexRoom>
  )
}
