import { NurembergStreet } from '../scenery/NurembergStreet'
import { NurembergMarket } from '../props/NurembergMarket'
import { NurembergHouses } from '../props/PetiteFrance'
import { SchoenerBrunnen } from '../props/SchoenerBrunnen'
import { Frauenkirche } from '../props/Frauenkirche'
import { Kaiserburg } from '../props/Kaiserburg'
import { sectionDef } from '../core/sections'
import { NorthStreet } from '../scenery/NorthStreet'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Boundary } from '../scenery/Boundary'
import { BurstEffects } from '../interact/BurstEffects'
import { StaticBatch } from '../scenery/StaticBatch'

const BOUNDS = sectionDef('nuremberg')

export default function NurembergSection() {
  return (
    <group name="section-nuremberg">
      <StaticBatch>
        <NurembergStreet />
        <NurembergMarket />
        <NurembergHouses />
        <SchoenerBrunnen />
        <Kaiserburg />
        <NorthStreet />
        <Boundary bounds={BOUNDS} />
        <Frauenkirche />
      </StaticBatch>
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
