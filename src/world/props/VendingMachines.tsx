import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { Box, Collide, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

type Bank = (typeof LAYOUT.vendingMachines)[number]

// Vending-bank-local frame: three machines side by side at lx = -0.8, 0, 0.8; fronts face +z; floor at y = 0.
const BODIES = [P.clay, P.coatBlue, P.beige] as const
const PANELS = [P.warmLight, P.coolLight, P.warmLight] as const

// Drinks behind the front glass: four rows of four, each row a different colour.
const DOT_COLS = [-0.22, -0.07, 0.08, 0.23]
const DOT_YS = [0.8, 0.95, 1.1, 1.25]
const DOT_COLORS = [P.carrot, P.teal, P.pink, P.gold] as const
const CAN_ROWS = DOT_YS.map((y, r) => ({
  color: DOT_COLORS[r] ?? P.carrot,
  points: DOT_COLS.map((x) => [x, y, 0.4] as V3),
}))

/** One vending machine, centred at local x = lx. */
function Machine({ lx, body, panel }: { lx: number; body: string; panel: string }) {
  return (
    <group position={[lx, 0, 0]}>
      <Box size={[0.78, 1.62, 0.7]} pos={[0, 0.91, 0]} color={body} />
      {/* top cap with a snow layer */}
      <Box size={[0.8, 0.08, 0.72]} pos={[0, 1.76, 0]} color={P.iron} />
      <Box size={[0.76, 0.04, 0.68]} pos={[0, 1.82, 0]} color={P.snow} />
      {/* glowing front display with rows of drinks */}
      <Box size={[0.6, 0.9, 0.03]} pos={[0, 1.1, 0.36]} color={panel} lit={1.7} />
      {CAN_ROWS.map((row, r) => (
        <Dots key={r} points={row.points} material={glow(row.color, 1.1)} radius={0.045} />
      ))}
      {/* dark dispensing slot and a glowing coin panel */}
      <Box size={[0.5, 0.12, 0.03]} pos={[0, 0.35, 0.36]} color={P.iron} />
      <Box size={[0.14, 0.12, 0.03]} pos={[0.2, 0.55, 0.36]} color={P.warmLight} lit={1.2} />
    </group>
  )
}

/** A bank of three vending machines from LAYOUT.vendingMachines. */
function VendingBank({ x, z, rotY }: Bank) {
  const colliders = [-0.8, 0, 0.8].map((lx) => localToWorld(x, z, rotY, lx, 0))
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[2.5, 0.1, 0.8]} pos={[0, 0.05, 0]} color={P.iron} receive />
      {BODIES.map((body, i) => (
        <Machine key={i} lx={(i - 1) * 0.8} body={body} panel={PANELS[i] ?? P.warmLight} />
      ))}
      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.5} />
      ))}
    </group>
  )
}

export function VendingMachines() {
  return (
    <>
      {LAYOUT.vendingMachines.map((bank, i) => (
        <VendingBank key={i} {...bank} />
      ))}
    </>
  )
}
