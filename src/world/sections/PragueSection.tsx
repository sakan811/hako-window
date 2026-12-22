import { LAYOUT } from '../core/layout'
import { PragueSquare } from '../scenery/PragueSquare'
import { TynChurch } from '../props/TynChurch'
import { TownHall } from '../props/TownHall'
import { PragueHouses } from '../props/PetiteFrance'
import { HusMonument } from '../props/HusMonument'
import { PragueTree } from '../props/PragueTree'
import { PragueMarket } from '../props/PragueMarket'
import { PragueCrib } from '../props/PragueCrib'
import { sectionDef } from '../core/sections'
import { SouthStreet } from '../scenery/SouthStreet'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Boundary } from '../scenery/Boundary'
import { BackdropPines } from '../scenery/Trees'
import { PocketProps } from '../props/PocketProps'
import { BurstEffects } from '../interact/BurstEffects'

const BOUNDS = sectionDef('prague')

export default function PragueSection() {
  return (
    <group name="section-prague">
      <PragueSquare />
      <TynChurch />
      <TownHall />
      <PragueHouses />
      <HusMonument />
      <PragueTree at={LAYOUT.prague.tree} />
      <PragueMarket />
      <PragueCrib />
      <SouthStreet bounds={BOUNDS} />
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={BOUNDS} />
      <Boundary bounds={BOUNDS} />
      <BackdropPines bounds={BOUNDS} />
      <PocketProps bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
