import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Shimenawa } from './Shimenawa'

// Gate-local frame: you walk through along local z; the pillars stand at local x = ±span/2.
const PILLAR_H = 4.3
const NUKI_Y = 3.3 // lower tie beam
const KASAGI_Y = 4.55 // top lintel

function Torii({ x, z, rotY, span }: { x: number; z: number; rotY: number; span: number }) {
  const half = span / 2
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {[-half, half].map((px) => {
        const [cx, cz] = localToWorld(x, z, rotY, px, 0)
        return (
          <group key={px}>
            <Cyl r={0.32} h={0.3} pos={[px, 0.15, 0]} color={P.iron} seg={12} />
            <Cyl r={0.23} h={PILLAR_H} pos={[px, 0.3 + PILLAR_H / 2, 0]} color={P.vermilion} seg={12} />
            <Cyl r={0.27} h={0.12} pos={[px, 0.32 + 0.3, 0]} color={P.iron} seg={12} />
            <Collide x={cx} z={cz} r={0.32} />
          </group>
        )
      })}
      {/* nuki: tie beam running through both pillars, with a gold-framed plaque */}
      <Box size={[span + 0.9, 0.2, 0.2]} pos={[0, NUKI_Y, 0]} color={P.vermilion} />
      <Box size={[0.1, 0.8, 0.1]} pos={[0, (NUKI_Y + KASAGI_Y) / 2, 0]} color={P.vermilion} />
      <Box size={[0.62, 0.7, 0.07]} pos={[0, NUKI_Y + 0.55, 0]} color={P.gold} />
      <Box size={[0.5, 0.58, 0.09]} pos={[0, NUKI_Y + 0.55, 0]} color={P.iron} />
      {/* New Year shimenawa straw rope with shide under the tie beam */}
      <Shimenawa x0={-half + 0.25} x1={half - 0.25} y={NUKI_Y - 0.14} sag={0.22} />
      {/* shimaki under the black kasagi, whose ends sweep upward */}
      <Box size={[span + 0.9, 0.18, 0.3]} pos={[0, KASAGI_Y - 0.18, 0]} color={P.vermilion} />
      <Box size={[span + 1.4, 0.24, 0.42]} pos={[0, KASAGI_Y, 0]} color={P.iron} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.7, 0.22, 0.4]} pos={[s * (span / 2 + 0.85), KASAGI_Y + 0.1, 0]} rot={[0, 0, s * 0.28]} color={P.iron} />
      ))}
      <Box size={[span + 1.2, 0.07, 0.34]} pos={[0, KASAGI_Y + 0.15, 0]} color={P.snow} />
    </group>
  )
}

/** Vermilion torii gates from LAYOUT.toriiGates. */
export function ToriiGates() {
  return (
    <>
      {LAYOUT.toriiGates.map((g, i) => (
        <Torii key={i} {...g} />
      ))}
    </>
  )
}
