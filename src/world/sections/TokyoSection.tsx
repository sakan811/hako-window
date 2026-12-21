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
import { JoyaBell } from '../props/JoyaBell'
import { BurstEffects } from '../interact/BurstEffects'

const TOKYO_RANGE = [5, 45] as const
const TOKYO_BOUNDS = { minX: 5, maxX: 45, minZ: -15, maxZ: 44 }

export default function TokyoSection() {
  return (
    <group name="section-tokyo">
      <Ground xRange={TOKYO_RANGE} />
      <Lamps bounds={TOKYO_BOUNDS} />
      <Festoon bounds={TOKYO_BOUNDS} />
      <LanternRuns />
      <YukitsuriPines />
      <BambooGroves />
      <GoldTrees />
      <Fireflies />
      <LightPools />
      <CocoaHut />
      <StandingTables />
      <StarFlyer />
      <ToriiGates />
      <YataiStalls />
      <ShrineQuarter />
      <KoiPond />
      <Kadomatsu />
      <Kaminarimon />
      <Izakayas />
      <VendingMachines />
      <Konbini />
      <TeaPavilion />
      <IlluminationTunnel />
      <EmaWall />
      <ImagawayakiCart />
      <Pergola />
      <Temizuya />
      <SnowLanterns />
      <Ashiyu />
      <Omikuji />
      <Kotatsu />
      <Mochitsuki />
      <KumadeStall />
      <JoyaBell />
      <Sparkle />
      <BurstEffects />
    </group>
  )
}
