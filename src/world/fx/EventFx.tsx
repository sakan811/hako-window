import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { day } from '../core/daycycle'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { syncMarketClock } from '../core/phase'
import { eventSignals, tickEvents } from '../core/events'
import { tickSights } from '../core/sights'
import { tickTour } from '../core/tour'
import { chime } from '../../audio/ambience'
import { debug } from '../core/debug'
import { tierShare } from '../core/quality'
import { rabbit } from '../core/rabbit'
import { inBounds, sectionDef } from '../core/sections'

/** Lamp lantern height (scenery/Lamps.tsx LANTERN_Y). */
const LAMP_Y = 2.95
const WAVE_SPEED = 9 // m/s the light wave runs down the hallway from the river
const HALO_LIFE = 1.6

/** Firework shells per show, sparks per shell. Kept over the river (z ~ -16.5), well under the glass top. */
const SHELLS = 5
const SPARKS = 32
const SHELL_TIMES = [0, 1.7, 3.1, 4.9, 7.2] as const
const RISE = 1.5
const BURST_LIFE = 2.6
/** Room a shell needs to every side (m): the burst radius plus the scatter of its launch point. */
const BURST_REACH = 5.5
const SHELL_COLORS = [P.goldLight, P.tangerine, P.beige, P.sageMist, P.goldLight] as const

/**
 * Draws the evening event clock (core/events.ts): runs `tickEvents` each frame, a warm light wave that runs down the lamp
 * rows when a phase turns, and a short, soft firework show over the river in the late phase. Honours motion.reduced.
 */
export function EventFx() {
  const lamps = useMemo(() => [...LAYOUT.hallwayLamps, ...LAYOUT.riversideLamps], [])
  const haloRef = useRef<THREE.InstancedMesh>(null)
  const fwRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const haloGeo = useMemo(() => new THREE.SphereGeometry(0.34, 10, 8), [])
  const sparkGeo = useMemo(() => new THREE.SphereGeometry(0.28, 6, 5), [])
  useEffect(() => () => haloGeo.dispose(), [haloGeo])
  useEffect(() => () => sparkGeo.dispose(), [sparkGeo])
  // unit burst directions, an even spread over the sphere (fixed, so no per-frame maths beyond scaling)
  const dirs = useMemo(() => {
    const out = new Float32Array(SPARKS * 3)
    for (let i = 0; i < SPARKS; i++) {
      const y = 1 - (2 * (i + 0.5)) / SPARKS
      const r = Math.sqrt(1 - y * y)
      const a = i * 2.39996
      out[i * 3] = Math.cos(a) * r
      out[i * 3 + 1] = y
      out[i * 3 + 2] = Math.sin(a) * r
    }
    return out
  }, [])
  const show = useRef({ seen: 0, placed: 0, t0: -1e9, x: new Float32Array(SHELLS), z: new Float32Array(SHELLS), y: new Float32Array(SHELLS), popped: new Uint8Array(SHELLS), active: false, section: '' })
  const haloOn = useRef(false)

  // per-instance colours for the sparks (set once)
  useEffect(() => {
    const m = fwRef.current
    if (!m) return
    const c = new THREE.Color()
    for (let s = 0; s < SHELLS; s++) {
      c.set(SHELL_COLORS[s] ?? P.goldLight)
      for (let k = 0; k <= SPARKS; k++) m.setColorAt(s * (SPARKS + 1) + k, c)
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.visible = false
  }, [])

  // App's frameloop switch (hidden tab) makes R3F restart its clock at 0. Keyframes and the sim hold render-clock
  // timestamps, so keep it only going forward, before any other useFrame reads it (a negative priority leaves rendering to R3F).
  const lastClock = useRef(0)
  useFrame(({ clock }, delta) => {
    if (clock.elapsedTime < lastClock.current) clock.elapsedTime = lastClock.current + delta
    lastClock.current = clock.elapsedTime
  }, -10)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    debug.clockT = t
    syncMarketClock(t)
    tickEvents(t)
    tickSights(t)
    tickTour(Math.min(delta, 0.3))

    const section = sectionDef(rabbit.section)

    // ---- lamp light wave: each lamp swells and fades as the wave front (from the river, z -11) passes it ----
    const hm = haloRef.current
    if (hm) {
      const age = t - eventSignals.pulseAt
      const span = (LAYOUT.hallway.maxZ - LAYOUT.hallway.minZ) / WAVE_SPEED + HALO_LIFE
      const on = age >= 0 && age < span
      if (on || haloOn.current) {
        const amp = motion.reduced ? 0.6 : 1
        for (let i = 0; i < lamps.length; i++) {
          const l = lamps[i]
          if (!l) continue
          const lit = on && (section === undefined || inBounds(section, l.x, l.z))
          const local = age - (l.z - LAYOUT.hallway.minZ) / WAVE_SPEED - Math.abs(l.x) * 0.012
          const k = lit && local > 0 && local < HALO_LIFE ? Math.sin((local / HALO_LIFE) * Math.PI) : 0
          dummy.position.set(l.x, LAMP_Y, l.z)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.setScalar(Math.max(0.0001, k * amp))
          dummy.updateMatrix()
          hm.setMatrixAt(i, dummy.matrix)
        }
        hm.instanceMatrix.needsUpdate = true
        hm.visible = on
        haloOn.current = on
      }
    }

    // ---- fireworks ----
    const fm = fwRef.current
    const sh = show.current
    if (!fm) return
    if (sh.seen !== eventSignals.fireworks) {
      sh.seen = eventSignals.fireworks
      sh.t0 = eventSignals.fireworksAt
      sh.active = true
      sh.popped.fill(0)
    }
    if (!sh.active) return
    // the show waits behind a loading card, and goes along to the layer that opens (the whisper about it leads to the river)
    // and for a visitor indoors, like the sleigh: they see it when they step out
    if (rabbit.id !== '' || rabbit.phase === 'closing' || rabbit.phase === 'loading') sh.t0 += delta
    if (rabbit.id !== '') {
      fm.visible = false
      // fireworks are for the dark (core/events.ts): a show that has waited until daylight is over
      if (day.lamp < 0.5) sh.active = false
      return
    }
    if (sh.placed !== eventSignals.fireworks || sh.section !== rabbit.section) {
      sh.placed = eventSignals.fireworks
      sh.section = rabbit.section
      // over the river on the hub; inside a section, over the edge of its slab nearest the river
      const { minX, maxX, minZ, maxZ } = section ?? LAYOUT.diorama
      const spread = Math.min(16, (maxX - minX) / 2 - BURST_REACH)
      const z = THREE.MathUtils.clamp(LAYOUT.river.z, minZ + BURST_REACH, maxZ - BURST_REACH)
      for (let s = 0; s < SHELLS; s++) {
        sh.x[s] = (minX + maxX) / 2 + (s / (SHELLS - 1) - 0.5) * 2 * spread * 0.8 + (Math.random() - 0.5) * 3
        sh.z[s] = z + (Math.random() - 0.5) * 2
        sh.y[s] = 13 + Math.random() * 4
      }
    }
    if (debug.hold?.fireworks !== undefined) sh.t0 = t - debug.hold.fireworks
    const reduced = motion.reduced
    const shells = reduced ? 3 : SHELLS
    // fewer sparks per shell at low tiers, picked evenly from the sphere spiral (tier 2 uses all)
    const sparkN = Math.max(8, Math.ceil(SPARKS * tierShare()))
    let alive = false
    for (let s = 0; s < SHELLS; s++) {
      const base = s * (SPARKS + 1)
      const st = SHELL_TIMES[s] ?? 0
      const a = s < shells ? t - sh.t0 - st * (reduced ? 1.6 : 1) : -1
      const x = sh.x[s] as number
      const z = sh.z[s] as number
      const peak = sh.y[s] as number
      const rise = reduced ? 0 : RISE
      if (a >= 0 && a < rise + BURST_LIFE) alive = true
      // the rising shell: a single spark climbing from the water (skipped with reduced motion)
      if (a >= 0 && a < rise) {
        const u = a / rise
        dummy.position.set(x, 1 + (peak - 1) * (1 - (1 - u) * (1 - u)), z)
        dummy.scale.setScalar(0.7)
      } else dummy.scale.setScalar(0.0001)
      dummy.updateMatrix()
      fm.setMatrixAt(base, dummy.matrix)
      // the burst: sparks ease outward, sag a little and shrink away
      const b = a - rise
      if (b >= 0 && !sh.popped[s]) {
        sh.popped[s] = 1
        chime([1318.5 - s * 60, 1567.98 - s * 60])
      }
      for (let k = 0; k < SPARKS; k++) {
        if (k < sparkN && b >= 0 && b < BURST_LIFE) {
          const d = Math.floor((k * SPARKS) / sparkN)
          const u = b / BURST_LIFE
          const rr = (reduced ? 2.8 : 4) * (1 - (1 - Math.min(1, u * 1.6)) ** 3)
          dummy.position.set(x + (dirs[d * 3] as number) * rr, peak + (dirs[d * 3 + 1] as number) * rr - 0.9 * u * u, z + (dirs[d * 3 + 2] as number) * rr)
          dummy.scale.setScalar(Math.max(0.0001, (1 - u) * (reduced ? 0.8 : 1)))
        } else dummy.scale.setScalar(0.0001)
        dummy.updateMatrix()
        fm.setMatrixAt(base + 1 + k, dummy.matrix)
      }
    }
    fm.instanceMatrix.needsUpdate = true
    // between two shells nothing may be alight (calm motion spaces them out): only the last one ends the show
    const over = t - sh.t0 > Math.max(...SHELL_TIMES.slice(0, shells)) * (reduced ? 1.6 : 1) + RISE + BURST_LIFE
    fm.visible = alive
    if (over) sh.active = false
  })

  return (
    // the group is what a visit indoors hides (core/rabbit.ts); the frame loop only switches the meshes in it
    <group>
      <instancedMesh ref={haloRef} args={[haloGeo, glow(P.warmLight, 3.2), lamps.length]} frustumCulled={false} visible={false} />
      <instancedMesh ref={fwRef} args={[sparkGeo, glow(P.white, 3), SHELLS * (SPARKS + 1)]} frustumCulled={false} visible={false} />
    </group>
  )
}
