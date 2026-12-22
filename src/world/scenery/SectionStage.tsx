import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { sectionDef, type SectionId } from '../core/sections'
import { Box } from '../props/parts'

/** Where the water lies: from the embankment wall to a little inside the far bank's slope. */
const CHANNEL = { minZ: LAYOUT.north.waterZ[0], maxZ: LAYOUT.embankmentZ - 0.2 }

/**
 * Tailored wooden museum plinth shown underneath a district when entered on Layer 1. Only the overview has the full
 * DisplayCase; the wall behind a district follows the time of day instead (fx/Lighting.tsx).
 * Under the river district the deck is cut open for the channel, and the water shows its cut face at both ends.
 */
export function SectionStage({ section }: { section: SectionId }) {
  const def = sectionDef(section)
  if (!def) return null
  const w = def.maxX - def.minX + 6
  const z0 = def.minZ - 3
  const z1 = def.maxZ + 3
  const cx = (def.minX + def.maxX) / 2
  const cut = z0 < CHANNEL.minZ && z1 > CHANNEL.maxZ
  const decks: [number, number][] = cut ? [[z0, CHANNEL.minZ], [CHANNEL.maxZ, z1]] : [[z0, z1]]

  return (
    <group name="section-stage">
      {decks.map(([a, b]) => {
        // the skirt stands 0.7 m proud of the deck, but not into the channel
        const s0 = a === z0 ? a - 0.7 : a
        const s1 = b === z1 ? b + 0.7 : b
        return (
          <group key={a}>
            {/* Dark wood plinth skirt */}
            <Box size={[w + 1.4, 2.2, s1 - s0]} pos={[cx, -1.25, (s0 + s1) / 2]} color={P.woodDark} />
            {/* Warm paper / snow deck sitting flush just below y = 0 so district street meshes sit cleanly on top */}
            <Box size={[w, 0.3, b - a]} pos={[cx, -0.155, (a + b) / 2]} color={P.snow} kind="snow" receive />
          </group>
        )
      })}
      {cut && (
        <>
          <Box size={[w + 1.4, 1.35, CHANNEL.maxZ - CHANNEL.minZ]} pos={[cx, -1.675, (CHANNEL.minZ + CHANNEL.maxZ) / 2]} color={P.woodDark} />
          <Box size={[w, 0.36, CHANNEL.maxZ - CHANNEL.minZ]} pos={[cx, -0.82, (CHANNEL.minZ + CHANNEL.maxZ) / 2]} color={P.water} />
        </>
      )}
    </group>
  )
}
