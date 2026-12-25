import { RiverBanks } from '../scenery/Ground'
import { River } from '../scenery/River'
import { RiverFx } from '../scenery/RiverFx'
import { RiverMist } from '../scenery/RiverMist'
import { Bridge } from '../scenery/Bridge'
import { NorthPromenade } from '../scenery/NorthPromenade'
import { FarBankRocks } from '../scenery/FarBankRocks'
import { FarBankSkyline } from '../scenery/FarBankSkyline'
import { Pagoda } from '../scenery/Pagoda'
import { TokyoTower } from '../scenery/TokyoTower'
import { Boundary } from '../scenery/Boundary'
import { Lamps } from '../scenery/Lamps'
import { Festoon } from '../scenery/Festoon'
import { LightPools } from '../scenery/LightPools'
import { Sparkle } from '../scenery/Sparkle'
import { Birds } from '../scenery/Birds'
import { StaticBatch } from '../scenery/StaticBatch'
import { FarBankSetPieces, RiversideFurniture } from '../props/Streetscape'
import { ChestnutCart } from '../props/ChestnutCart'
import { JoyaBell } from '../props/JoyaBell'
import { StarCorner } from '../props/StarCorner'
import { EntranceGates } from '../props/EntranceGate'
import { Vignettes } from '../props/Vignettes'
import { BurstEffects } from '../interact/BurstEffects'
import { LAYOUT } from '../core/layout'
import { sectionDef } from '../core/sections'

const BOUNDS = sectionDef('river')
/** No fence on the far bank: nobody walks there. */
const SOUTH_BANK = BOUNDS && { ...BOUNDS, minZ: LAYOUT.embankmentZ - 1 }
/** Only the hidden scenes on the bridge piers: the ones on the south bank hide behind London's and Tokyo's buildings. */
const PIERS = BOUNDS && { ...BOUNDS, maxZ: LAYOUT.embankmentZ }

export default function RiverSection() {
  return (
    <group name="section-river">
      <RiverBanks />
      <StaticBatch>
        <Bridge />
        <NorthPromenade />
        <FarBankRocks />
        <FarBankSkyline />
        <FarBankSetPieces />
        <Pagoda />
        <TokyoTower />
        <RiversideFurniture bounds={BOUNDS} />
        <ChestnutCart />
        <JoyaBell />
        <StarCorner />
        <EntranceGates bounds={BOUNDS} />
        <Boundary bounds={SOUTH_BANK} />
        <Vignettes bounds={PIERS} />
      </StaticBatch>
      <River />
      <RiverFx />
      <RiverMist />
      <Lamps bounds={BOUNDS} />
      <Festoon bounds={BOUNDS} />
      <LightPools bounds={BOUNDS} />
      <Sparkle bounds={BOUNDS} />
      <Birds bounds={BOUNDS} />
      <BurstEffects />
    </group>
  )
}
