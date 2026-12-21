import { NurembergStreet } from '../scenery/NurembergStreet'
import { NurembergMarket } from '../props/NurembergMarket'
import { NurembergHouses } from '../props/PetiteFrance'
import { SchoenerBrunnen } from '../props/SchoenerBrunnen'
import { Frauenkirche } from '../props/Frauenkirche'
import { Kaiserburg } from '../props/Kaiserburg'
import { BurstEffects } from '../interact/BurstEffects'

export default function NurembergSection() {
  return (
    <group name="section-nuremberg">
      <NurembergStreet />
      <NurembergMarket />
      <NurembergHouses />
      <SchoenerBrunnen />
      <Frauenkirche />
      <Kaiserburg />
      <BurstEffects />
    </group>
  )
}
