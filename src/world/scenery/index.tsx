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

export function Scenery() {
  return (
    <group>
      <Ground />
      <River />
      <Bridge />
      <DomedHall />
      <Pagoda />
      <Hallway />
      <Lamps />
      <Festoon />
      <Bunting />
      <LanternRuns />
      <YukitsuriPines />
      <BambooGroves />
      <Trees />
      <Boundary />
      <Snow />
    </group>
  )
}
