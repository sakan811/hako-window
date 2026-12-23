import { LAYOUT } from '../core/layout'
import { Ground } from '../scenery/Ground'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { Bunting } from '../scenery/Strings'
import { LightPools } from '../scenery/LightPools'
import { Sparkle } from '../scenery/Sparkle'
import { MarketStall } from '../props/MarketStall'
import { FerrisWheel } from '../props/FerrisWheel'
import { Carousel } from '../props/Carousel'
import { IceRink } from '../props/IceRink'
import { FestiveArch } from '../props/FestiveArch'
import { PostalProps } from '../props/PhoneBox'
import { DoubleDecker } from '../props/DoubleDecker'
import { Pub } from '../props/Pub'
import { PragueTree } from '../props/PragueTree'
import { ElizabethTower } from '../props/ElizabethTower'
import { BlackCabs } from '../props/BlackCab'
import { Bandstand } from '../props/Bandstand'
import { ReindeerPen } from '../props/ReindeerPen'
import { WarmingHut } from '../props/WarmingHut'
import { Snowman } from '../props/Snowman'
import { SnowmanFamily } from '../props/SnowmanFamily'
import { ChristmasHouse } from '../props/ChristmasHouse'
import { BrazierCart } from '../props/BrazierCart'
import { BarrelOrgan } from '../props/BarrelOrgan'
import { TreeLot } from '../props/TreeLot'
import { FirePit } from '../props/FirePit'
import { SkateHire } from '../props/SkateHire'
import { ChestnutCart } from '../props/ChestnutCart'
import { AdventStall } from '../props/AdventStall'
import { sectionDef } from '../core/sections'
import { EntranceGates } from '../props/EntranceGate'
import { Boundary } from '../scenery/Boundary'
import { Trees } from '../scenery/Trees'
import { PocketProps } from '../props/PocketProps'
import { LawnScenes } from '../props/LawnScenes'
import { Vignettes } from '../props/Vignettes'
import { Pavilions } from '../props/Pavilion'
import { Smoke } from '../scenery/Smoke'
import { Birds } from '../scenery/Birds'
import { DomedHall } from '../scenery/DomedHall'
import { RiversideFurniture } from '../props/Streetscape'
import { BurstEffects } from '../interact/BurstEffects'
import { StaticBatch } from '../scenery/StaticBatch'

const LONDON_RANGE = [-55, -5] as const
const BOUNDS = sectionDef('london')

export default function LondonSection() {
  return (
    <group name="section-london">
      <Ground xRange={LONDON_RANGE} />
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <Bunting />
      <LightPools bounds={BOUNDS} />
      <StaticBatch>
        {LAYOUT.marketStalls.map((s, i) => (
          <MarketStall key={`market-${i}`} x={s.x} z={s.z} rotY={s.rotY} variant={i} />
        ))}
        <Snowman />
        <IceRink />
        <FestiveArch />
        <PostalProps />
        <BlackCabs />
        <Bandstand />
        <ReindeerPen />
        <SnowmanFamily />
        <BrazierCart />
        <AdventStall />
        <TreeLot />
        <SkateHire />
        <ChestnutCart />
        <DomedHall />
        <RiversideFurniture />
        <EntranceGates bounds={BOUNDS} />
        <Boundary bounds={BOUNDS} />
        <Trees bounds={BOUNDS} />
        <PocketProps bounds={BOUNDS} />
        <LawnScenes bounds={BOUNDS} />
        <Pavilions bounds={BOUNDS} />
        <FerrisWheel />
        <Carousel />
        <Pub />
        <ElizabethTower />
        <PragueTree at={LAYOUT.londonTree} scale={0.75} />
        <WarmingHut />
        <BarrelOrgan />
        <FirePit />
        <Vignettes bounds={BOUNDS} />
        <DoubleDecker />
        <ChristmasHouse />
      </StaticBatch>
      <Sparkle bounds={BOUNDS} />
      <Smoke bounds={BOUNDS} />
      <Birds bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
