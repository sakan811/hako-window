import { LAYOUT } from '../core/layout'
import { Ground } from '../scenery/Ground'
import { River } from '../scenery/River'
import { Bridge } from '../scenery/Bridge'
import { Lamps } from '../scenery/Lamps'
import { Trees } from '../scenery/Trees'
import { Festoon } from '../scenery/Festoon'
import { Boundary } from '../scenery/Boundary'
import { DomedHall } from '../scenery/DomedHall'
import { Hallway } from '../scenery/Hallway'
import { NorthPromenade } from '../scenery/NorthPromenade'
import { Bunting, LanternRuns } from '../scenery/Strings'
import { Pagoda } from '../scenery/Pagoda'
import { YukitsuriPines } from '../scenery/YukitsuriPines'
import { BambooGroves } from '../scenery/BambooGroves'
import { TokyoTower } from '../scenery/TokyoTower'
import { FarBankRocks } from '../scenery/FarBankRocks'
import { FarBankSkyline } from '../scenery/FarBankSkyline'
import { GoldTrees } from '../scenery/GoldTrees'
import { Fireflies } from '../scenery/Fireflies'
import { Sparkle } from '../scenery/Sparkle'
import { LightPools } from '../scenery/LightPools'
import { Birds } from '../scenery/Birds'
import { Smoke } from '../scenery/Smoke'
import { RiverMist } from '../scenery/RiverMist'
import { RiverFx } from '../scenery/RiverFx'
import { MarketStall } from '../props/MarketStall'
import { FerrisWheel } from '../props/FerrisWheel'
import { Carousel } from '../props/Carousel'
import { MarketHall } from '../props/MarketHall'
import { Sleigh } from '../props/Sleigh'
import { Bells } from '../props/Bells'
import { CocoaHut, StandingTables } from '../props/CocoaHut'
import { Benches } from '../props/Bench'
import { Snowman } from '../props/Snowman'
import { IceRink } from '../props/IceRink'
import { StarFlyer } from '../props/StarFlyer'
import { FestiveArch } from '../props/FestiveArch'
import { LightTree } from '../props/LightTree'
import { Statue } from '../props/Statue'
import { Pavilions } from '../props/Pavilion'
import { PostalProps } from '../props/PhoneBox'
import { DoubleDecker } from '../props/DoubleDecker'
import { Pub } from '../props/Pub'
import { ToriiGates } from '../props/ToriiGate'
import { EntranceGates } from '../props/EntranceGate'
import { YataiStalls } from '../props/Yatai'
import { ShrineQuarter } from '../props/Shrine'
import { KoiPond } from '../props/KoiPond'
import { Kadomatsu } from '../props/Kadomatsu'
import { ElizabethTower } from '../props/ElizabethTower'
import { BlackCabs } from '../props/BlackCab'
import { Kaminarimon } from '../props/Kaminarimon'
import { Izakayas } from '../props/Izakaya'
import { VendingMachines } from '../props/VendingMachines'
import { Konbini } from '../props/Konbini'
import { TeaPavilion } from '../props/TeaPavilion'
import { IlluminationTunnel } from '../props/IlluminationTunnel'
import { EmaWall } from '../props/EmaWall'
import { Bandstand } from '../props/Bandstand'
import { ReindeerPen } from '../props/ReindeerPen'
import { Signboards } from '../props/Signboards'
import { ImagawayakiCart } from '../props/ImagawayakiCart'
import { WarmingHut } from '../props/WarmingHut'
import { PathLanterns } from '../props/PathLanterns'
import { Pergola } from '../props/Pergola'
import { SnowmanFamily } from '../props/SnowmanFamily'
import { Streetscape } from '../props/Streetscape'
import { ChristmasHouse } from '../props/ChristmasHouse'
import { Temizuya } from '../props/Temizuya'
import { BrazierCart } from '../props/BrazierCart'
import { SnowLanterns } from '../props/SnowLanterns'
import { Ashiyu } from '../props/Ashiyu'
import { CrateStalls } from '../props/CrateStalls'
import { BarrelOrgan } from '../props/BarrelOrgan'
import { TreeLot } from '../props/TreeLot'
import { Omikuji } from '../props/Omikuji'
import { Kotatsu } from '../props/Kotatsu'
import { Mochitsuki } from '../props/Mochitsuki'
import { FirePit } from '../props/FirePit'
import { SkateHire } from '../props/SkateHire'
import { ChestnutCart } from '../props/ChestnutCart'
import { KumadeStall } from '../props/KumadeStall'
import { JoyaBell } from '../props/JoyaBell'
import { AdventStall } from '../props/AdventStall'
import { SnowGlobeMaker } from '../props/SnowGlobeMaker'
import { PocketProps } from '../props/PocketProps'
import { LawnScenes } from '../props/LawnScenes'
import { Vignettes } from '../props/Vignettes'
import { BurstEffects } from '../interact/BurstEffects'

export default function FuyuSection() {
  return (
    <group name="section-fuyu">
      <Ground />
      <River />
      <Bridge />
      <DomedHall />
      <Pagoda />
      <TokyoTower />
      <Hallway />
      <NorthPromenade />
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
      {LAYOUT.marketStalls.map((s, i) => (
        <MarketStall key={`market-${i}`} x={s.x} z={s.z} rotY={s.rotY} variant={i} />
      ))}
      <FerrisWheel />
      <Carousel />
      <MarketHall />
      <Sleigh />
      <Bells />
      <CocoaHut />
      <StandingTables />
      <Benches />
      <Snowman />
      <IceRink />
      <StarFlyer />
      <FestiveArch />
      <LightTree />
      <Statue />
      <Pavilions />
      <PostalProps />
      <DoubleDecker />
      <Pub />
      <ToriiGates />
      <EntranceGates />
      <YataiStalls />
      <ShrineQuarter />
      <KoiPond />
      <Kadomatsu />
      <ElizabethTower />
      <BlackCabs />
      <Kaminarimon />
      <Izakayas />
      <VendingMachines />
      <Konbini />
      <TeaPavilion />
      <IlluminationTunnel />
      <EmaWall />
      <Bandstand />
      <ReindeerPen />
      <Signboards />
      <ImagawayakiCart />
      <WarmingHut />
      <PathLanterns />
      <Pergola />
      <SnowmanFamily />
      <Streetscape />
      <ChristmasHouse />
      <Temizuya />
      <BrazierCart />
      <AdventStall />
      <SnowGlobeMaker />
      <SnowLanterns />
      <Ashiyu />
      <CrateStalls />
      <BarrelOrgan />
      <TreeLot />
      <Omikuji />
      <Kotatsu />
      <Mochitsuki />
      <FirePit />
      <SkateHire />
      <ChestnutCart />
      <KumadeStall />
      <JoyaBell />
      <PocketProps />
      <LawnScenes />
      <Vignettes />
      <Sparkle />
      <BurstEffects />
    </group>
  )
}
