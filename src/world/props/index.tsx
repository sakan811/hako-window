import { LAYOUT } from '../core/layout'
import { MarketStall } from './MarketStall'
import { FerrisWheel } from './FerrisWheel'
import { Carousel } from './Carousel'
import { MarketHall } from './MarketHall'
import { Sleigh } from './Sleigh'
import { Bells } from './Bells'

export function Props() {
  return (
    <group>
      {LAYOUT.marketStalls.map((s, i) => (
        <MarketStall key={`market-${i}`} x={s.x} z={s.z} rotY={s.rotY} variant={i} />
      ))}
      {LAYOUT.fairStalls.map((s, i) => (
        <MarketStall key={`fair-${i}`} x={s.x} z={s.z} rotY={s.rotY} variant={i + 2} fair />
      ))}
      <FerrisWheel />
      <Carousel />
      <MarketHall />
      <Sleigh />
      <Bells />
    </group>
  )
}
