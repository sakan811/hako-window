import { Ground } from '../scenery/Ground'
import { Hallway } from '../scenery/Hallway'
import { SouthRamp } from '../scenery/NorthPromenade'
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
import { StaticBatch } from '../scenery/StaticBatch'

const HALL_RANGE = [-10, 10] as const
const BOUNDS = sectionDef('hall')
/** Without the side strips, whose lights stand on props of London and Tokyo. */
const LIT = BOUNDS && { ...BOUNDS, minX: -8, maxX: 8 }

export default function HallSection() {
  return (
    <group name="section-hall">
      <Ground xRange={HALL_RANGE} />
      <StaticBatch>
        <Hallway />
        <SouthRamp />
        <Sleigh />
        <LightTree />
        <Statue />
        <SnowGlobeMaker />
        <PlazaTrees />
        <Benches />
        <Signboards />
        <PathLanterns bounds={BOUNDS} />
        <EntranceGates bounds={BOUNDS} />
        <Boundary bounds={BOUNDS} />
        <MarketHall />
        <Bells />
      </StaticBatch>
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={LIT} />
      <Sparkle bounds={BOUNDS} />
      <Birds bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
