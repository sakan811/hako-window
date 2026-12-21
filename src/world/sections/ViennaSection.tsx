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
import { BurstEffects } from '../interact/BurstEffects'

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
      <BurstEffects />
    </group>
  )
}
