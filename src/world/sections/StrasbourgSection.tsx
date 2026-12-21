import { StrasbourgStreet } from '../scenery/StrasbourgStreet'
import { StrasbourgCathedral } from '../props/Cathedral'
import { PetiteFrance } from '../props/PetiteFrance'
import { StrasbourgMarket } from '../props/AlsaceStalls'
import { StrasbourgTree } from '../props/StrasbourgTree'
import { NativityCrib } from '../props/NativityCrib'
import { BurstEffects } from '../interact/BurstEffects'

export default function StrasbourgSection() {
  return (
    <group name="section-strasbourg">
      <StrasbourgStreet />
      <StrasbourgCathedral />
      <PetiteFrance />
      <StrasbourgMarket />
      <StrasbourgTree />
      <NativityCrib />
      <BurstEffects />
    </group>
  )
}
