import { P } from '../core/palette'
import { sectionDef, type SectionId } from '../core/sections'
import { Box } from '../props/parts'

/**
 * Tailored wooden museum plinth shown underneath a district when entered on Layer 1. Only the overview has the full
 * DisplayCase; the wall behind a district follows the time of day instead (fx/Lighting.tsx).
 */
export function SectionStage({ section }: { section: SectionId }) {
  const def = sectionDef(section)
  if (!def) return null
  const w = def.maxX - def.minX + 6
  const d = def.maxZ - def.minZ + 6
  const cx = (def.minX + def.maxX) / 2
  const cz = (def.minZ + def.maxZ) / 2

  return (
    <group name="section-stage">
      {/* Dark wood plinth skirt */}
      <Box size={[w + 1.4, 2.2, d + 1.4]} pos={[cx, -1.25, cz]} color={P.woodDark} />
      {/* Warm paper / snow deck sitting flush just below y = 0 so district street meshes sit cleanly on top */}
      <Box size={[w, 0.3, d]} pos={[cx, -0.155, cz]} color={P.snow} kind="snow" receive />
    </group>
  )
}
