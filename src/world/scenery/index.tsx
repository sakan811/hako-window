import { Ground } from './Ground'
import { River } from './River'
import { Bridge } from './Bridge'
import { Lamps } from './Lamps'
import { Trees } from './Trees'
import { Snow } from './Snow'

export function Scenery() {
  return (
    <group>
      <Ground />
      <River />
      <Bridge />
      <Lamps />
      <Trees />
      <Snow />
    </group>
  )
}
