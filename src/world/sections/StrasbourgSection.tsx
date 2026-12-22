import { StrasbourgStreet } from '../scenery/StrasbourgStreet'
import { StrasbourgCathedral } from '../props/Cathedral'
import { PetiteFrance } from '../props/PetiteFrance'
import { StrasbourgMarket } from '../props/AlsaceStalls'
import { StrasbourgTree } from '../props/StrasbourgTree'
import { NativityCrib } from '../props/NativityCrib'
import { sectionDef } from '../core/sections'
import { NorthStreet } from '../scenery/NorthStreet'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Boundary } from '../scenery/Boundary'
import { BurstEffects } from '../interact/BurstEffects'
import { StaticBatch } from '../scenery/StaticBatch'

const BOUNDS = sectionDef('strasbourg')

export default function StrasbourgSection() {
  return (
    <group name="section-strasbourg">
      <StaticBatch>
        <StrasbourgStreet />
        <PetiteFrance />
        <StrasbourgMarket />
        <NativityCrib />
        <NorthStreet />
        <Boundary bounds={BOUNDS} />
        <StrasbourgCathedral />
        <StrasbourgTree />
      </StaticBatch>
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
