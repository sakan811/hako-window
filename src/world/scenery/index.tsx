import { Ground } from './Ground'
import { River } from './River'
import { Bridge } from './Bridge'
import { Lamps } from './Lamps'
import { Trees } from './Trees'
import { Snow } from './Snow'
import { Festoon } from './Festoon'
import { Boundary } from './Boundary'
import { DomedHall } from './DomedHall'
import { Hallway } from './Hallway'
import { NorthPromenade } from './NorthPromenade'
import { StrasbourgStreet } from './StrasbourgStreet'
import { NurembergStreet } from './NurembergStreet'
import { SouthStreet } from './SouthStreet'
import { PragueSquare } from './PragueSquare'
import { ViennaSquare } from './ViennaSquare'
import { Bunting, LanternRuns } from './Strings'
import { Pagoda } from './Pagoda'
import { YukitsuriPines } from './YukitsuriPines'
import { BambooGroves } from './BambooGroves'
import { TokyoTower } from './TokyoTower'
import { FarBankRocks } from './FarBankRocks'
import { FarBankSkyline } from './FarBankSkyline'
import { GoldTrees } from './GoldTrees'
import { Fireflies } from './Fireflies'
import { Sparkle } from './Sparkle'
import { LightPools } from './LightPools'
import { Birds } from './Birds'
import { Smoke } from './Smoke'
import { RiverMist } from './RiverMist'
import { RiverFx } from './RiverFx'
import { DisplayCase } from './DisplayCase'

export function Scenery() {
  return (
    <group>
      <DisplayCase />
      <Ground />
      <River />
      <Bridge />
      <DomedHall />
      <Pagoda />
      <TokyoTower />
      <Hallway />
      <NorthPromenade />
      <StrasbourgStreet />
      <NurembergStreet />
      <SouthStreet />
      <PragueSquare />
      <ViennaSquare />
      <Lamps />
      <Festoon />
      <Bunting />
      <LanternRuns />
      <YukitsuriPines />
      <BambooGroves />
      <FarBankRocks />
      <FarBankSkyline />
      <GoldTrees />
      <Trees />
      <Boundary />
      <LightPools />
      <Birds />
      <Smoke />
      <RiverMist />
      <RiverFx />
      <Fireflies />
      <Snow />
      <Sparkle />
    </group>
  )
}
