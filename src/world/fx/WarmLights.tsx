import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import { LIGHT_SOURCES } from '../core/lightSources'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { quality } from '../core/quality'
import { rabbit } from '../core/rabbit'
import { inSection } from '../core/sections'
import { useWorld } from '../core/store'
import { activeInteriorAt } from '../core/view'
import { PM_LIGHTS, pencilSurface } from '../core/materials'

/**
 * Fake warm point lights for the pencil surface pass (core/materials.ts): no real pointLights, just a uniform
 * array of the nearest light sources to the camera focus. Each frame the nearest PM_LIGHTS (fewer on low
 * quality) are copied into `pencilSurface.uPmLightPos` / `uPmLightCol`; the shader adds a quantised warm wash
 * to every pencil() surface in reach, so stalls, walls and faces near lamps pick up the glow that
 * scenery/LightPools.tsx paints on the ground. Both read core/lightSources.ts. Inside a section only its own sources
 * count, so lamps of a neighbour that is not drawn neither light this slab nor take up a slot.
 */

interface WarmSource {
  x: number
  y: number
  z: number
  /** reach in metres; the wash falls off as (1 - d / r)^2 */
  r: number
  /** colour pre-multiplied by strength */
  col: Color
  phase: number
  /** optional matching interior id from core/view.ts; boosted when zoomed into that cutaway */
  interiorId: string | undefined
  /** open flames keep burning by day; lamps and lanterns follow the day / night cycle */
  fire: boolean
}

const SOURCES: WarmSource[] = LIGHT_SOURCES.flatMap((s) => {
  if (!s.wash) return []
  const { y, r, strength } = s.wash
  const x = s.wash.x ?? s.x
  const z = s.wash.z ?? s.z
  return [{ x, y, z, r, col: new Color(s.color).multiplyScalar(strength), phase: (x * 0.73 + z * 1.19) % 6.283, interiorId: s.interiorId, fire: s.color === P.ember }]
})
/** Light slots used per quality level (PerformanceMonitor in App sets quality.level). */
const SLOTS_BY_QUALITY = [8, 14, PM_LIGHTS] as const
// scratch, reused every frame
const dist = new Float32Array(SOURCES.length)
const order = SOURCES.map((_, i) => i)
// (Infinity - Infinity is NaN, so sources of other sections compare as equal through the ||)
const byDist = (a: number, b: number) => (dist[a] ?? 0) - (dist[b] ?? 0) || 0
/** How many sources belong to the active section (all of them on the hub). */
let usable = SOURCES.length
let lastFx = NaN
let lastFz = NaN
let lastSection = ''

/** Feeds the nearest warm sources to the pencil surface pass each frame. Renders nothing. */
export function WarmLights() {
  useFrame(({ camera, clock }) => {
    const f = useWorld.getState().focus
    const active = activeInteriorAt(f.x, f.z, camera.zoom)
    // only recompute distances and re-sort when the focus has moved meaningfully
    const dxF = f.x - lastFx
    const dzF = f.z - lastFz
    if (Number.isNaN(lastFx) || rabbit.section !== lastSection || dxF * dxF + dzF * dzF > 0.0625) {
      lastFx = f.x
      lastFz = f.z
      lastSection = rabbit.section
      let near = 0
      for (let i = 0; i < SOURCES.length; i++) {
        const s = SOURCES[i]
        if (!s) continue
        const dx = s.x - f.x
        const dz = s.z - f.z
        // rank by the near edge of the light's reach, so big sources win over small ones at the same distance
        const mine = lastSection === '' || inSection(lastSection, s.x, s.z)
        dist[i] = mine ? Math.sqrt(dx * dx + dz * dz) - s.r : Infinity
        if (mine) near++
      }
      order.sort(byDist)
      usable = near
    }
    const n = Math.min(SLOTS_BY_QUALITY[quality.level] ?? PM_LIGHTS, usable)
    // fade the farthest picks out instead of popping them when the focus moves
    // (nothing is left out when the whole section fits in the slots)
    const edge = n < usable ? (dist[order[n - 1] ?? 0] ?? 0) : Infinity
    const fadeFrom = edge - 6
    const t = clock.elapsedTime
    const pos = pencilSurface.uPmLightPos.value
    const col = pencilSurface.uPmLightCol.value
    for (let k = 0; k < n; k++) {
      const i = order[k] ?? 0
      const s = SOURCES[i]
      const p = pos[k]
      const c = col[k]
      if (!s || !p || !c) continue
      const d = dist[i] ?? 0
      const fade = d <= fadeFrom ? 1 : Math.max(0, 1 - (d - fadeFrom) / (edge - fadeFrom + 1e-3))
      const flicker = motion.reduced ? 1 : 0.98 + 0.02 * Math.sin(t * 0.8 + s.phase)
      const boost = active && s.interiorId === active.id ? active.weight : 0
      p.set(s.x, s.y, s.z, s.r * (1 + 0.35 * boost))
      const gain = s.fire ? 0.35 + 0.65 * day.lamp : day.lamp
      c.copy(s.col).multiplyScalar(fade * flicker * gain * (1 + 0.45 * boost))
    }
    pencilSurface.uPmLightN.value = n
  })
  return null
}
