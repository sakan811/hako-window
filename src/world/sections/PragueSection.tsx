import { LAYOUT } from '../core/layout'
import { PragueSquare } from '../scenery/PragueSquare'
import { TynChurch } from '../props/TynChurch'
import { TownHall } from '../props/TownHall'
import { PragueHouses } from '../props/PetiteFrance'
import { HusMonument } from '../props/HusMonument'
import { PragueTree } from '../props/PragueTree'
import { PragueMarket } from '../props/PragueMarket'
import { PragueCrib } from '../props/PragueCrib'
import { BurstEffects } from '../interact/BurstEffects'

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
      <BurstEffects />
    </group>
  )
}
