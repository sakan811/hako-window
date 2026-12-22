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
import { StaticBatch } from '../scenery/StaticBatch'

const BOUNDS = sectionDef('vienna')

export default function ViennaSection() {
  return (
    <group name="section-vienna">
      <StaticBatch>
        <ViennaSquare />
        <ViennaHouses />
        <ViennaMarket />
        <NativityCrib at={LAYOUT.vienna.crib} />
        <SouthStreet bounds={BOUNDS} />
        <Boundary bounds={BOUNDS} />
        <PocketProps bounds={BOUNDS} />
        <Rathaus />
        <PragueTree at={LAYOUT.vienna.tree} scale={LAYOUT.vienna.tree.height / 12} />
        <KinderchorStage />
        <ViennaCarousel />
        <Riesenrad />
      </StaticBatch>
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={BOUNDS} />
      <BackdropPines bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
