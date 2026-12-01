import { Ground } from './Ground'
import { River } from './River'
import { Bridge } from './Bridge'
import { Lamps } from './Lamps'
import { Trees } from './Trees'
import { Snow } from './Snow'
import { Festoon } from './Festoon'
import { Boundary } from './Boundary'
import { DomedHall } from './DomedHall'

export function Scenery() {
  return (
    <group>
      <Ground />
      <River />
      <Bridge />
      <DomedHall />
      <Lamps />
      <Festoon />
      <Trees />
      <Boundary />
      <Snow />
    </group>
  )
}
