import { LAYOUT } from '../core/layout'
import { ViennaSquare } from '../scenery/ViennaSquare'
import { Rathaus } from '../props/Rathaus'
import { ViennaHouses } from '../props/PetiteFrance'
import { ViennaMarket } from '../props/ViennaMarket'
import { PragueTree } from '../props/PragueTree'
import { NativityCrib } from '../props/NativityCrib'
import { KinderchorStage } from '../props/KinderchorStage'
import { ViennaCarousel } from '../props/ViennaCarousel'
import { Riesenrad } from '../props/Riesenrad'
import { sectionDef } from '../core/sections'
import { SouthStreet } from '../scenery/SouthStreet'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Boundary } from '../scenery/Boundary'
import { BackdropPines } from '../scenery/Trees'
import { PocketProps } from '../props/PocketProps'
import { BurstEffects } from '../interact/BurstEffects'

const BOUNDS = sectionDef('vienna')

export default function ViennaSection() {
  return (
    <group name="section-vienna">
      <ViennaSquare />
      <Rathaus />
      <ViennaHouses />
      <ViennaMarket />
      <PragueTree at={LAYOUT.vienna.tree} scale={LAYOUT.vienna.tree.height / 12} />
      <NativityCrib at={LAYOUT.vienna.crib} />
      <KinderchorStage />
      <ViennaCarousel />
      <Riesenrad />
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
