import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { chime } from '../../audio/ambience'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { eventSignals } from '../core/events'
import { clamp01 } from '../core/math'
import { motion } from '../core/motion'
import { phaseClock } from '../core/phase'
import { rabbit } from '../core/rabbit'
import type { SectionId } from '../core/sections'
import { useWorld } from '../core/store'
import { Box, Cyl } from '../props/parts'
import { Reindeer } from '../props/ReindeerPen'

/** Seconds one flight takes. */
const FLIGHT_S = 18
/** Turns round the district per flight. */
const TURNS = 1.15
/** Flight height (m): over the roofs, under the glass (LAYOUT.diorama top, y 30). Towers are taller, so each loop goes round them. */
const HEIGHT = 15
/**
 * The loop flown over each layer ('' = the overview): centre and radii (m), at least 4 m clear of everything above y 12
 * (measured by raycast). Check it again after adding a tower. The hallway is too narrow for a loop (`rx` 0): a straight
 * pass down its length.
 */
const LOOPS: Readonly<Record<SectionId | '', { x: number; z: number; rx: number; rz: number }>> = {
  '': { x: 0, z: 19, rx: 40, rz: 88 },
  london: { x: -30, z: 20.5, rx: 18, rz: 18 },
  hall: { x: 0, z: 13.5, rx: 0, rz: 21 },
  tokyo: { x: 30, z: 14.5, rx: 18, rz: 20 },
  strasbourg: { x: -14.5, z: -60.5, rx: 16, rz: 14 },
  nuremberg: { x: 18.5, z: -60.5, rx: 20, rz: 12 },
  river: { x: 8, z: -25.2, rx: 14, rz: 12 },
  prague: { x: -18.5, z: 74, rx: 20, rz: 12 },
  vienna: { x: 16.5, z: 72, rx: 18, rz: 14 },
  grove: { x: 0, z: 108.2, rx: 22, rz: 11 },
}
/** The team is tiny on the overview, so it is drawn larger there. */
const HUB_SCALE = 2.6
const SCALE = 1.25
const TRAIL = 56
const JINGLES = [0.6, 3.4, 6.2, 9, 11.8, 14.6] as const

const at = new THREE.Vector3()
const ahead = new THREE.Vector3()

/** Where the sleigh is at `u` (0..1) of its flight over the layer on screen. */
function pathAt(u: number, section: SectionId | '', out: THREE.Vector3): THREE.Vector3 {
  const { x: cx, z: cz, rx, rz } = LOOPS[section]
  const y = HEIGHT + Math.sin(u * 19) * 0.45
  if (rx === 0) return out.set(cx, y, cz + rz * (1 - 2 * u))
  const a = Math.PI * 0.9 + u * TURNS * Math.PI * 2
  return out.set(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz)
}

/** Santa's sleigh: now and then (core/events.ts 'sleigh') it circles the district on screen, trailing gold sparks. */
export function SleighFlight() {
  const flight = useRef<THREE.Group>(null)
  const team = useRef<THREE.Group>(null)
  const trail = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const sparkGeo = useMemo(() => new THREE.SphereGeometry(0.13, 6, 5), [])
  useEffect(() => () => sparkGeo.dispose(), [sparkGeo])
  const run = useRef({ seen: eventSignals.sleigh, skips: phaseClock.skips, age: -1, rung: 0 })

  useFrame((_, delta) => {
    const g = flight.current
    const tm = team.current
    const tr = trail.current
    if (!g || !tm || !tr) return
    const r = run.current
    if (r.seen !== eventSignals.sleigh) {
      r.seen = eventSignals.sleigh
      // already in the air: let it finish its round, unless the visitor jumped to another moment to see it
      if (r.age < 0 || r.skips !== phaseClock.skips) {
        r.age = 0
        r.rung = 0
      }
      r.skips = phaseClock.skips
    }
    // it waits behind a loading card, a paused photo and a visit indoors
    const waiting = rabbit.id !== '' || rabbit.phase === 'closing' || rabbit.phase === 'loading'
    if (r.age < 0 || waiting) {
      g.visible = false
      return
    }
    if (!useWorld.getState().photoPaused) r.age += Math.min(delta, 0.05) * (motion.reduced ? 0.6 : 1)
    const u = r.age / FLIGHT_S
    if (u >= 1) {
      r.age = -1
      g.visible = false
      return
    }
    g.visible = true
    if (r.rung < JINGLES.length && r.age >= (JINGLES[r.rung] ?? 0)) {
      r.rung++
      chime([2093, 2349.3, 2093])
    }
    const size = rabbit.section === '' ? HUB_SCALE : SCALE
    // grows out of the snowfall at the start and fades back into it at the end
    const grow = Math.max(0.0001, Math.min(1, u * 9, (1 - u) * 9))
    pathAt(u, rabbit.section, at)
    pathAt(u + 0.004, rabbit.section, ahead)
    tm.position.copy(at)
    tm.rotation.set(Math.sin(r.age * 2.1) * 0.06, Math.atan2(ahead.x - at.x, ahead.z - at.z), 0)
    tm.scale.setScalar(size * grow)
    for (let i = 0; i < TRAIL; i++) {
      const back = u - 0.012 - i * 0.0026
      const fade = 1 - i / TRAIL
      if (back > 0) {
        pathAt(back, rabbit.section, at)
        const s = i * 2.39996
        const spread = (0.25 + (1 - fade) * 0.9) * size
        dummy.position.set(at.x + Math.cos(s) * spread * 0.6, at.y - (1 - fade) * 1.6 * size + Math.sin(s * 1.7) * spread * 0.4, at.z + Math.sin(s) * spread * 0.6)
        dummy.scale.setScalar(clamp01(fade * (0.75 + 0.25 * Math.sin(r.age * 9 + i * 1.9))) * size * grow)
      } else dummy.scale.setScalar(0.0001)
      dummy.updateMatrix()
      tr.setMatrixAt(i, dummy.matrix)
    }
    tr.instanceMatrix.needsUpdate = true
  })

  return (
    // the outer group is the one a visit indoors hides (core/rabbit.ts); the flight only switches the inner one
    <group>
      <group ref={flight} visible={false}>
        <group ref={team}>
          <Team />
        </group>
        <instancedMesh ref={trail} args={[sparkGeo, glow(P.goldLight, 3), TRAIL]} frustumCulled={false} />
      </group>
    </group>
  )
}

/** Sleigh and reindeer, facing +z. */
function Team() {
  return (
    <>
      {[1.6, 2.9].flatMap((z) => [-0.45, 0.45].map((x) => <Reindeer key={`${x}${z}`} pos={[x, z]} rotY={0} coat={P.kraft} />))}
      <Reindeer pos={[0, 4.2]} rotY={0} coat={P.kraft} nose />
      {/* reins */}
      {[-0.2, 0.2].map((x) => (
        <Box key={x} size={[0.03, 0.03, 4.2]} pos={[x, 0.95, 1.9]} color={P.gold} />
      ))}
      <group position={[0, 0, -1.2]}>
        {[-0.5, 0.5].map((x) => (
          <group key={x}>
            <Box size={[0.08, 0.08, 2.3]} pos={[x, 0.1, 0]} color={P.gold} />
            <Box size={[0.08, 0.5, 0.08]} pos={[x, 0.3, 1.12]} rot={[0.4, 0, 0]} color={P.gold} />
            <Box size={[0.08, 0.6, 1.7]} pos={[x, 0.72, 0]} color={P.red} />
            <Box size={[0.12, 0.07, 1.76]} pos={[x, 1.04, 0]} color={P.gold} />
          </group>
        ))}
        <Box size={[1.05, 0.1, 1.8]} pos={[0, 0.42, 0]} color={P.redDeep} />
        <Box size={[1.05, 0.55, 0.08]} pos={[0, 0.7, 0.85]} color={P.red} />
        <Box size={[1.05, 0.95, 0.08]} pos={[0, 0.9, -0.85]} color={P.red} />
        {/* Santa, and the sack behind him */}
        <Cyl r={0.36} h={0.7} pos={[0, 0.95, 0.2]} color={P.red} seg={14} />
        <Cyl r={0.37} h={0.1} pos={[0, 0.72, 0.2]} color={P.snow} seg={14} />
        <mesh position={[0, 1.5, 0.22]} material={pencil(P.skin)}>
          <sphereGeometry args={[0.27, 14, 10]} />
        </mesh>
        <mesh position={[0, 1.38, 0.33]} material={pencil(P.snow)}>
          <sphereGeometry args={[0.23, 12, 9]} />
        </mesh>
        <Cyl r={0.29} h={0.1} pos={[0, 1.66, 0.2]} color={P.snow} seg={14} />
        <mesh position={[0, 1.92, 0.14]} rotation={[-0.25, 0, 0]} material={pencil(P.red)}>
          <coneGeometry args={[0.26, 0.5, 14]} />
        </mesh>
        <mesh position={[0, 1.12, -0.42]} scale={[1, 1.1, 0.85]} material={pencil(P.tangerine)}>
          <sphereGeometry args={[0.46, 14, 10]} />
        </mesh>
      </group>
    </>
  )
}
