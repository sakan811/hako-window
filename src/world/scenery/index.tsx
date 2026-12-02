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
import { Bunting, LanternRuns } from './Strings'
import { Pagoda } from './Pagoda'
import { YukitsuriPines } from './YukitsuriPines'
import { BambooGroves } from './BambooGroves'
import { TokyoTower } from './TokyoTower'
import { GoldTrees } from './GoldTrees'
import { Fireflies } from './Fireflies'
import { Sparkle } from './Sparkle'

export function Scenery() {
  return (
    <group>
      <Ground />
      <River />
      <Bridge />
      <DomedHall />
      <Pagoda />
      <TokyoTower />
      <Hallway />
      <Lamps />
      <Festoon />
      <Bunting />
      <LanternRuns />
      <YukitsuriPines />
      <BambooGroves />
      <GoldTrees />
      <Trees />
      <Boundary />
      <Fireflies />
      <Snow />
      <Sparkle />
    </group>
  )
}
