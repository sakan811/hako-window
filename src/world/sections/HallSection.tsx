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
import { sectionDef } from '../core/sections'
import { Benches } from '../props/Bench'
import { Signboards } from '../props/Signboards'
import { PathLanterns } from '../props/PathLanterns'
import { PlazaTrees } from '../scenery/Trees'
import { EntranceGates } from '../props/EntranceGate'
import { Boundary } from '../scenery/Boundary'
import { Birds } from '../scenery/Birds'
import { BurstEffects } from '../interact/BurstEffects'

const HALL_RANGE = [-10, 10] as const
const BOUNDS = sectionDef('hall')
/** Without the side strips, whose lights stand on props of London and Tokyo. */
const LIT = BOUNDS && { ...BOUNDS, minX: -8, maxX: 8 }

export default function HallSection() {
  return (
    <group name="section-hall">
      <Ground xRange={HALL_RANGE} />
      <Hallway />
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={LIT} />
      <MarketHall />
      <Sleigh />
      <Bells />
      <LightTree />
      <Statue />
      <SnowGlobeMaker />
      <Sparkle bounds={BOUNDS} />
      <PlazaTrees />
      <Benches />
      <Signboards />
      <PathLanterns bounds={BOUNDS} />
      <EntranceGates bounds={BOUNDS} />
      <Boundary bounds={BOUNDS} />
      <Birds bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
