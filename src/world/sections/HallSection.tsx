import { Ground } from '../scenery/Ground'
import { Hallway } from '../scenery/Hallway'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Sparkle } from '../scenery/Sparkle'
import { MarketHall } from '../props/MarketHall'
import { Sleigh } from '../props/Sleigh'
import { Bells } from '../props/Bells'
import { LightTree } from '../props/LightTree'
import { Statue } from '../props/Statue'
import { SnowGlobeMaker } from '../props/SnowGlobeMaker'
import { BurstEffects } from '../interact/BurstEffects'

const HALL_RANGE = [-8, 8] as const
const HALL_BOUNDS = { minX: -8, maxX: 8, minZ: -15, maxZ: 44 }

export default function HallSection() {
  return (
    <group name="section-hall">
      <Ground xRange={HALL_RANGE} />
      <Hallway />
      <Lamps bounds={HALL_BOUNDS} />
      <Festoon bounds={HALL_BOUNDS} />
      <LightPools />
      <MarketHall />
      <Sleigh />
      <Bells />
      <LightTree />
      <Statue />
      <SnowGlobeMaker />
      <Sparkle />
      <BurstEffects />
    </group>
  )
}
