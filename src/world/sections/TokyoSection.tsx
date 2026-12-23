import { Ground } from '../scenery/Ground'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LanternRuns } from '../scenery/Strings'
import { YukitsuriPines } from '../scenery/YukitsuriPines'
import { BambooGroves } from '../scenery/BambooGroves'
import { GoldTrees } from '../scenery/GoldTrees'
import { Fireflies } from '../scenery/Fireflies'
import { LightPools } from '../scenery/LightPools'
import { Sparkle } from '../scenery/Sparkle'
import { CocoaHut, StandingTables } from '../props/CocoaHut'
import { StarFlyer } from '../props/StarFlyer'
import { ToriiGates } from '../props/ToriiGate'
import { YataiStalls } from '../props/Yatai'
import { ShrineQuarter } from '../props/Shrine'
import { KoiPond } from '../props/KoiPond'
import { Kadomatsu } from '../props/Kadomatsu'
import { Kaminarimon } from '../props/Kaminarimon'
import { Izakayas } from '../props/Izakaya'
import { VendingMachines } from '../props/VendingMachines'
import { Konbini } from '../props/Konbini'
import { TeaPavilion } from '../props/TeaPavilion'
import { IlluminationTunnel } from '../props/IlluminationTunnel'
import { EmaWall } from '../props/EmaWall'
import { ImagawayakiCart } from '../props/ImagawayakiCart'
import { Pergola } from '../props/Pergola'
import { Temizuya } from '../props/Temizuya'
import { SnowLanterns } from '../props/SnowLanterns'
import { Ashiyu } from '../props/Ashiyu'
import { Omikuji } from '../props/Omikuji'
import { Kotatsu } from '../props/Kotatsu'
import { Mochitsuki } from '../props/Mochitsuki'
import { KumadeStall } from '../props/KumadeStall'
import { CakeStall } from '../props/CakeStall'
import { JoyaBell } from '../props/JoyaBell'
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
import { PathLanterns } from '../props/PathLanterns'
import { SnowGarden } from '../props/Streetscape'
import { CrateStalls } from '../props/CrateStalls'
import { BurstEffects } from '../interact/BurstEffects'
import { StaticBatch } from '../scenery/StaticBatch'

const TOKYO_RANGE = [5, 55] as const
const BOUNDS = sectionDef('tokyo')

export default function TokyoSection() {
  return (
    <group name="section-tokyo">
      <Ground xRange={TOKYO_RANGE} />
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <BambooGroves />
      <GoldTrees />
      <Fireflies />
      <LightPools bounds={BOUNDS} />
      <StaticBatch>
        <StandingTables />
        <ToriiGates />
        <YataiStalls />
        <ShrineQuarter />
        <Kadomatsu />
        <Kaminarimon />
        <Izakayas />
        <VendingMachines />
        <IlluminationTunnel />
        <EmaWall />
        <ImagawayakiCart />
        <Pergola />
        <Temizuya />
        <SnowLanterns />
        <Omikuji />
        <Kotatsu />
        <Mochitsuki />
        <KumadeStall />
        <CakeStall />
        <SnowGarden />
        <CrateStalls />
        <PathLanterns bounds={BOUNDS} />
        <EntranceGates bounds={BOUNDS} />
        <Boundary bounds={BOUNDS} />
        <Trees bounds={BOUNDS} />
        <PocketProps bounds={BOUNDS} />
        <LawnScenes bounds={BOUNDS} />
        <Pavilions bounds={BOUNDS} />
        <LanternRuns />
        <YukitsuriPines />
        <CocoaHut />
        <StarFlyer />
        <KoiPond />
        <Konbini />
        <TeaPavilion />
        <Ashiyu />
        <JoyaBell />
        <Vignettes bounds={BOUNDS} />
      </StaticBatch>
      <Sparkle bounds={BOUNDS} />
      <Smoke bounds={BOUNDS} />
      <Birds bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
