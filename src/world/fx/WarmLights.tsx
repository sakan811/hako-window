import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import { LAYOUT } from '../core/layout'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { quality } from '../core/quality'
import { useWorld } from '../core/store'
import { activeInteriorAt } from '../core/view'
import { PM_LIGHTS, pencilSurface } from '../core/materials'

/**
 * Fake warm point lights for the pencil surface pass (core/materials.ts): no real pointLights, just a uniform
 * array of the nearest light sources to the camera focus. Each frame the nearest PM_LIGHTS (fewer on low
 * quality) are copied into `pencilSurface.uPmLightPos` / `uPmLightCol`; the shader adds a quantised warm wash
 * to every pencil() surface in reach, so stalls, walls and faces near lamps pick up the glow that
 * scenery/LightPools.tsx paints on the ground. The sources mirror LightPools' list, lifted to the height of
 * the actual lamp / lantern, plus walk-in interiors and open fires.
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
  interiorId?: string
  /** open flames keep burning by day; lamps and lanterns follow the day / night cycle */
  fire: boolean
}

function buildSources(): WarmSource[] {
  const list: WarmSource[] = []
  const add = (x: number, y: number, z: number, r: number, color: string, strength: number, interiorId?: string) => {
    list.push({
      x,
      y,
      z,
      r,
      col: new Color(color).multiplyScalar(strength),
      phase: (x * 0.73 + z * 1.19) % 6.283,
      interiorId,
      fire: color === P.ember,
    })
  }
  // Victorian lamp heads (scenery/Lamps.tsx LANTERN_Y 2.95)
  for (const l of LAYOUT.riversideLamps) add(l.x, 2.95, l.z, 5.2, P.warmLight, 1)
  for (const l of LAYOUT.hallwayLamps) add(l.x, 2.95, l.z, 5.2, P.warmLight, 1)
  for (const l of LAYOUT.streetLamps) add(l.x, 2.95, l.z, 5.2, P.warmLight, 1)
  // low lanterns
  for (const l of LAYOUT.pathLanterns) add(l.x, 1.1, l.z, 3.0, P.warmLight, 0.9)
  for (const l of LAYOUT.stoneLanterns) add(l.x, 1.1, l.z, 3.0, P.warmLight, 0.8)
  // stall and shop fronts
  for (const s of LAYOUT.marketStalls) add(s.x + Math.sin(s.rotY) * 1.3, 2.0, s.z + Math.cos(s.rotY) * 1.3, 3.6, P.warmLight, 0.85)
  for (const y of LAYOUT.yatai) add(y.x + Math.sin(y.rotY) * 1.2, 2.0, y.z + Math.cos(y.rotY) * 1.2, 3.4, P.tangerine, 0.9)
  for (const iz of LAYOUT.izakayas) add(iz.x + Math.sin(iz.rotY) * 1.5, 2.1, iz.z + Math.cos(iz.rotY) * 1.5, 3.6, P.tangerine, 0.9)
  // chōchin runs over the Nakamise lane: two sources per run, at the thirds
  for (const run of LAYOUT.lanternRuns) {
    const a = run[0]
    const b = run[1]
    if (!a || !b) continue
    for (const t of [1 / 3, 2 / 3]) add(a.x + (b.x - a.x) * t, a.y - 0.5, a.z + (b.z - a.z) * t, 4.4, P.tangerine, 1)
  }
  // festive trees and big lanterns
  add(LAYOUT.bigTree.x, 3.0, LAYOUT.bigTree.z, 7.0, P.goldLight, 0.8)
  add(LAYOUT.lightTree.x, 3.0, LAYOUT.lightTree.z, 6.0, P.goldLight, 0.75)
  add(LAYOUT.kaminarimon.x, 2.6, LAYOUT.kaminarimon.z, 4.0, P.tangerine, 0.8)
  const tun = LAYOUT.illuminationTunnel
  for (let i = 0; i < 3; i++) add(tun.x0 + ((i + 0.5) / 3) * (tun.x1 - tun.x0), 2.6, tun.z, 4.6, P.goldLight, 0.7)
  add(LAYOUT.cocoaHut.x, 1.9, LAYOUT.cocoaHut.z + 0.3, 3.6, P.warmLight, 0.9, 'cocoaHut')
  add(LAYOUT.shrine.x, 2.2, LAYOUT.shrine.z + 2.4, 4.2, P.warmLight, 0.8)
  add(LAYOUT.warmingHut.x, 1.8, LAYOUT.warmingHut.z, 3.8, P.ember, 0.85, 'warmingHut')
  // walk-in interiors: a pendant-height source in the room (walls facing away from it get no wash)
  add(LAYOUT.pub.x, 2.1, LAYOUT.pub.z, 4.8, P.warmLight, 0.85, 'pub')
  add(LAYOUT.konbini.x, 2.3, LAYOUT.konbini.z, 4.6, P.coolLight, 0.75, 'konbini')
  add(LAYOUT.christmasHouse.x, 2.0, LAYOUT.christmasHouse.z, 5.2, P.warmLight, 0.8, 'christmasHouse')
  add(LAYOUT.flagshipIzakaya.x, 2.0, LAYOUT.flagshipIzakaya.z, 4.6, P.tangerine, 0.9, 'flagshipIzakaya')
  add(LAYOUT.doubleDecker.x, 2.2, LAYOUT.doubleDecker.z, 4.4, P.warmLight, 0.85, 'doubleDecker')
  add(LAYOUT.marketHall.x, 3.0, LAYOUT.marketHall.z, 7.2, P.warmLight, 0.75, 'marketHall')
  const teaPavilion = (LAYOUT as { teaPavilion?: { x: number; z: number } }).teaPavilion
  if (teaPavilion) add(teaPavilion.x, 2.0, teaPavilion.z, 4.4, P.warmLight, 0.85, 'teaPavilion')
  // open fires and braziers: low and ember-coloured
  add(LAYOUT.firePit.x, 0.7, LAYOUT.firePit.z, 4.0, P.ember, 1.0)
  add(LAYOUT.brazierCart.x, 1.2, LAYOUT.brazierCart.z + 0.6, 3.0, P.ember, 0.9)
  add(LAYOUT.chestnutCart.x, 1.2, LAYOUT.chestnutCart.z + 0.6, 3.0, P.ember, 0.9)
  add(LAYOUT.imagawayakiCart.x + 0.8, 1.4, LAYOUT.imagawayakiCart.z, 3.0, P.warmLight, 0.8)
  return list
}

const SOURCES = buildSources()
/** Light slots used per quality level (PerformanceMonitor in App sets quality.level). */
const SLOTS_BY_QUALITY = [8, 14, PM_LIGHTS] as const
// scratch, reused every frame
const dist = new Float32Array(SOURCES.length)
const order = SOURCES.map((_, i) => i)
const byDist = (a: number, b: number) => (dist[a] ?? 0) - (dist[b] ?? 0)
let lastFx = NaN
let lastFz = NaN

/** Feeds the nearest warm sources to the pencil surface pass each frame. Renders nothing. */
export function WarmLights() {
  useFrame(({ camera, clock }) => {
    const f = useWorld.getState().focus
    const active = activeInteriorAt(f.x, f.z, camera.zoom)
    // only recompute distances and re-sort when the focus has moved meaningfully
    const dxF = f.x - lastFx
    const dzF = f.z - lastFz
    if (Number.isNaN(lastFx) || dxF * dxF + dzF * dzF > 0.0625) {
      lastFx = f.x
      lastFz = f.z
      for (let i = 0; i < SOURCES.length; i++) {
        const s = SOURCES[i]
        if (!s) continue
        const dx = s.x - f.x
        const dz = s.z - f.z
        // rank by the near edge of the light's reach, so big sources win over small ones at the same distance
        dist[i] = Math.sqrt(dx * dx + dz * dz) - s.r
      }
      order.sort(byDist)
    }
    const n = Math.min(SLOTS_BY_QUALITY[quality.level] ?? PM_LIGHTS, SOURCES.length)
    // fade the farthest picks out instead of popping them when the focus moves
    const edge = dist[order[n - 1] ?? 0] ?? 0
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
