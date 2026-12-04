import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { motion } from '../core/motion'
import { gust } from '../core/wind'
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
  ...LAYOUT.riversideLamps.map((l, i) => ({ x: l.x, z: l.z, light: i === 4 || i === 9 })),
  ...LAYOUT.hallwayLamps.map((l) => ({ x: l.x, z: l.z, light: HALLWAY_LIT.has(`${l.x},${l.z}`) })),
  ...LAYOUT.streetLamps.map((l) => ({ x: l.x, z: l.z, light: l.light })),
]

// Extra warm lights where the glow of a big building should spill onto the ground.
const SPILL_LIGHTS = [
  { x: LAYOUT.pub.x + 3.8, y: 2.4, z: LAYOUT.pub.z }, // pub door
  { x: LAYOUT.shrine.x, y: 2.2, z: LAYOUT.shrine.z + 3.2 }, // shrine steps
]

const LANTERN_Y = 2.95

/** Victorian iron street lamps. Posts are instanced; a few carry warm point lights. */
export function Lamps() {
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
        LAMPS.map((l) => new THREE.Matrix4().makeTranslation(l.x, 0, l.z).multiply(local)),
      )

    const out: THREE.Object3D[] = iron.map((p) => place(p.geo, p.local, pencil(P.iron)))
    const lit = place(new THREE.BoxGeometry(0.2, 0.3, 0.2), xf(0, LANTERN_Y, 0), glow(P.warmLight, 2.2)) as THREE.InstancedMesh
    out.push(lit)
    return { out, lit }
  }, [])
  const objects = built.out
  useFlicker([built.lit], 0.1, 3)
  const lights = useRef<Array<THREE.PointLight | null>>([])
  // lamps breathe slowly, and gutter a little when a gust passes
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const g = gust(t)
    const amp = motion.reduced ? 0.03 : 0.12
    lights.current.forEach((l, i) => {
      if (l) l.intensity = 4 * (1 + amp * Math.sin(t * 0.8 + i * 1.7) - g * 0.1 * Math.sin(t * 5 + i))
    })
  })

  return (
    <group>
      {objects.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
      {LAMPS.filter((l) => l.light).map((l, i) => (
        <pointLight
          key={`pl${i}`}
          ref={(el) => {
            lights.current[i] = el
          }}
          position={[l.x, LANTERN_Y, l.z]}
          color={P.warmLight}
          intensity={4}
          distance={6}
          decay={2}
        />
      ))}
      {SPILL_LIGHTS.map((l, i) => (
        <pointLight key={`sp${i}`} position={[l.x, l.y, l.z]} color={P.warmLight} intensity={4} distance={7} decay={2} />
      ))}
      {LAMPS.map((l, i) => (
        <Collide key={`c${i}`} x={l.x} z={l.z} r={0.25} />
      ))}
    </group>
  )
}
