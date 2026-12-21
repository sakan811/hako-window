import { LAYOUT } from '../core/layout'
import { MarketStall } from './MarketStall'
import { FerrisWheel } from './FerrisWheel'
import { Carousel } from './Carousel'
import { MarketHall } from './MarketHall'
import { Sleigh } from './Sleigh'
import { Bells } from './Bells'
import { CocoaHut, StandingTables } from './CocoaHut'
import { Benches } from './Bench'
import { Snowman } from './Snowman'
import { IceRink } from './IceRink'
import { StarFlyer } from './StarFlyer'
import { FestiveArch } from './FestiveArch'
import { LightTree } from './LightTree'
import { Statue } from './Statue'
import { Pavilions } from './Pavilion'
import { PostalProps } from './PhoneBox'
import { DoubleDecker } from './DoubleDecker'
import { Pub } from './Pub'
import { ToriiGates } from './ToriiGate'
import { EntranceGates } from './EntranceGate'
import { YataiStalls } from './Yatai'
import { ShrineQuarter } from './Shrine'
import { KoiPond } from './KoiPond'
import { Kadomatsu } from './Kadomatsu'
import { ElizabethTower } from './ElizabethTower'
import { BlackCabs } from './BlackCab'
import { Kaminarimon } from './Kaminarimon'
import { Izakayas } from './Izakaya'
import { VendingMachines } from './VendingMachines'
import { Konbini } from './Konbini'
import { TeaPavilion } from './TeaPavilion'
import { IlluminationTunnel } from './IlluminationTunnel'
import { EmaWall } from './EmaWall'
import { Bandstand } from './Bandstand'
import { ReindeerPen } from './ReindeerPen'
import { Signboards } from './Signboards'
import { ImagawayakiCart } from './ImagawayakiCart'
import { WarmingHut } from './WarmingHut'
import { PathLanterns } from './PathLanterns'
import { Pergola } from './Pergola'
import { SnowmanFamily } from './SnowmanFamily'
import { Streetscape } from './Streetscape'
import { ChristmasHouse } from './ChristmasHouse'
import { Temizuya } from './Temizuya'
import { BrazierCart } from './BrazierCart'
import { SnowLanterns } from './SnowLanterns'
import { Ashiyu } from './Ashiyu'
import { CrateStalls } from './CrateStalls'
import { BarrelOrgan } from './BarrelOrgan'
import { TreeLot } from './TreeLot'
import { Omikuji } from './Omikuji'
import { Kotatsu } from './Kotatsu'
import { Mochitsuki } from './Mochitsuki'
import { FirePit } from './FirePit'
import { SkateHire } from './SkateHire'
import { ChestnutCart } from './ChestnutCart'
import { KumadeStall } from './KumadeStall'
import { JoyaBell } from './JoyaBell'
import { AdventStall } from './AdventStall'
import { SnowGlobeMaker } from './SnowGlobeMaker'
import { PocketProps } from './PocketProps'
import { LawnScenes } from './LawnScenes'
import { Vignettes } from './Vignettes'
import { StrasbourgCathedral } from './Cathedral'
import { PetiteFrance } from './PetiteFrance'
import { StrasbourgMarket } from './AlsaceStalls'
import { StrasbourgTree } from './StrasbourgTree'
import { NurembergMarket } from './NurembergMarket'
import { NurembergHouses, PragueHouses, ViennaHouses } from './PetiteFrance'
import { TynChurch } from './TynChurch'
import { TownHall } from './TownHall'
import { HusMonument } from './HusMonument'
import { PragueTree } from './PragueTree'
import { PragueMarket } from './PragueMarket'
import { PragueCrib } from './PragueCrib'
import { SchoenerBrunnen } from './SchoenerBrunnen'
import { Frauenkirche } from './Frauenkirche'
import { Kaiserburg } from './Kaiserburg'
import { NativityCrib } from './NativityCrib'
import { Rathaus } from './Rathaus'
import { ViennaMarket } from './ViennaMarket'
import { KinderchorStage } from './KinderchorStage'
import { ViennaCarousel } from './ViennaCarousel'
import { Riesenrad } from './Riesenrad'
import { BurstEffects } from '../interact/BurstEffects'

export function Props() {
  return (
    <group>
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
      <StrasbourgCathedral />
      <PetiteFrance />
      <StrasbourgMarket />
      <StrasbourgTree />
      <NativityCrib />
      <NurembergMarket />
      <NurembergHouses />
      <SchoenerBrunnen />
      <Frauenkirche />
      <Kaiserburg />
      <TynChurch />
      <TownHall />
      <PragueHouses />
      <HusMonument />
      <PragueTree />
      <PragueMarket />
      <PragueCrib />
      <Rathaus />
      <ViennaHouses />
      <ViennaMarket />
      <PragueTree at={LAYOUT.vienna.tree} scale={LAYOUT.vienna.tree.height / 12} />
      <NativityCrib at={LAYOUT.vienna.crib} />
      <KinderchorStage />
      <ViennaCarousel />
      <Riesenrad />
      <BurstEffects />
    </group>
  )
}
