import { sectionDef } from '../core/sections'
import { GreatTree } from '../props/GreatTree'
import { TreeTrain } from '../props/TreeTrain'
import { GroveProps } from '../props/GroveProps'
import { TallinnCorner } from '../props/TallinnCorner'
import { GroveGround, GroveWood } from '../scenery/GroveClearing'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Boundary } from '../scenery/Boundary'
import { StaticBatch } from '../scenery/StaticBatch'
import { BurstEffects } from '../interact/BurstEffects'

const BOUNDS = sectionDef('grove')

export default function GroveSection() {
  return (
    <group name="section-grove">
      <StaticBatch>
        <GroveGround />
        <GreatTree />
        <TreeTrain />
        <GroveProps />
        <TallinnCorner />
        <Boundary bounds={BOUNDS} />
      </StaticBatch>
      <GroveWood />
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
