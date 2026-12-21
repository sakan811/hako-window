import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { day } from '../core/daycycle'
import { lampCue, lampGoal } from '../sim/lamplight'
import { motion } from '../core/motion'
import { useFlicker } from './flicker'
import { instanced, xf } from './util'

interface LampSpot {
  x: number
  z: number
  /** only a few lamps get a real point light, for performance */
  light: boolean
}

// Lamp rows down both sides of the hallway, plus the chalet street on the west side.
// (The east yatai street is lit by paper lanterns instead, see Strings.tsx.)
// Only a few lamps get a real point light; the rest rely on glow + bloom.
const HALLWAY_LIT = new Set(['-4.4,-1.5', '4.4,12.2', '-4.4,25'])

const LAMPS: LampSpot[] = [
  ...LAYOUT.riversideLamps.map((l) => ({ x: l.x, z: l.z, light: l.x === -9 || l.x === 21 })),
  ...LAYOUT.hallwayLamps.map((l) => ({ x: l.x, z: l.z, light: HALLWAY_LIT.has(`${l.x},${l.z}`) })),
  ...LAYOUT.streetLamps.map((l) => ({ x: l.x, z: l.z, light: l.light })),
  ...LAYOUT.strasbourg.lamps.map((l) => ({ x: l.x, z: l.z, light: false })),
  ...LAYOUT.nuremberg.lamps.map((l) => ({ x: l.x, z: l.z, light: false })),
  ...LAYOUT.south.lamps.map((l) => ({ x: l.x, z: l.z, light: false })),
  ...LAYOUT.prague.lamps.map((l) => ({ x: l.x, z: l.z, light: false })),
  ...LAYOUT.vienna.lamps.map((l) => ({ x: l.x, z: l.z, light: false })),
]

const LANTERN_Y = 2.95
/** Brightness of a lamp the lamplighter has not reached yet (the post and lantern stay, only the glow is low). */
const UNLIT = 0.28
/** Lit factor per lamp, in LAMPS order; read by useFlicker, eased each frame below. */
const GAIN = new Float32Array(LAMPS.length).fill(1)
const FLICKER_OPTS = { gain: GAIN }
const RIVER_N = LAYOUT.riversideLamps.length

/** Victorian iron street lamps. Posts are instanced; optionally filtered to a city section's bounds. */
export function Lamps({ bounds }: { bounds?: { minX: number; maxX: number; minZ: number; maxZ: number } }) {
  const activeLamps = useMemo(
    () =>
      bounds
        ? LAMPS.filter((l) => l.x >= bounds.minX && l.x <= bounds.maxX && l.z >= bounds.minZ && l.z <= bounds.maxZ)
        : LAMPS,
    [bounds],
  )
  const built = useMemo(() => {
    const iron: Array<{ geo: THREE.BufferGeometry; local: THREE.Matrix4 }> = [
      { geo: new THREE.CylinderGeometry(0.22, 0.26, 0.3, 8), local: xf(0, 0.15, 0) },
      { geo: new THREE.CylinderGeometry(0.06, 0.07, 2.4, 6), local: xf(0, 1.5, 0) },
      { geo: new THREE.CylinderGeometry(0.11, 0.11, 0.1, 8), local: xf(0, 2.7, 0) },
      { geo: new THREE.CylinderGeometry(0.2, 0.14, 0.42, 4), local: xf(0, LANTERN_Y, 0, { ry: Math.PI / 4 }) },
      { geo: new THREE.ConeGeometry(0.27, 0.22, 4), local: xf(0, 3.2, 0, { ry: Math.PI / 4 }) },
      { geo: new THREE.SphereGeometry(0.05, 6, 4), local: xf(0, 3.36, 0) },
    ]
    const place = (geo: THREE.BufferGeometry, local: THREE.Matrix4, material: THREE.Material) =>
      instanced(
        geo,
        material,
        activeLamps.map((l) => new THREE.Matrix4().makeTranslation(l.x, 0, l.z).multiply(local)),
      )

    const out: THREE.Object3D[] = iron.map((p) => place(p.geo, p.local, pencil(P.iron)))
    const lit = place(new THREE.BoxGeometry(0.2, 0.3, 0.2), xf(0, LANTERN_Y, 0), glow(P.warmLight, 2.2)) as THREE.InstancedMesh
    out.push(lit)
    return { out, lit }
  }, [activeLamps])
  const objects = built.out
  // riverside lamps (the first RIVER_N instances) ease toward lampGoal, which the lamplighter sets one lamp at a time
  useFlicker([built.lit], 0.1, 3, FLICKER_OPTS)
  useFrame((_, dt) => {
    lampCue.day = day.lamp
    const k = motion.reduced ? 1 : 1 - Math.exp(-2.2 * Math.min(dt, 0.1))
    for (let i = 0; i < RIVER_N; i++) {
      const target = lampGoal[i] ? 1 : UNLIT
      GAIN[i] = (GAIN[i] ?? 1) + (target - (GAIN[i] ?? 1)) * k
    }
  })

  return (
    <group>
      {objects.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
      {activeLamps.map((l, i) => (
        <Collide key={`c${i}`} x={l.x} z={l.z} r={0.25} />
      ))}
    </group>
  )
}
