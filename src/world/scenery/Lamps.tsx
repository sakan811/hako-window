import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { Collider } from './Collider'
import { instanced, xf } from './util'

interface LampSpot {
  x: number
  z: number
  /** only a few lamps get a real point light, for performance */
  light: boolean
}

const PLAZA_R = LAYOUT.plazaRadius + 0.6
const plazaLamps: LampSpot[] = [60, 150, 240, 330].map((deg, i) => {
  const a = (deg * Math.PI) / 180
  return {
    x: LAYOUT.bigTree.x + Math.cos(a) * PLAZA_R,
    z: LAYOUT.bigTree.z + Math.sin(a) * PLAZA_R,
    light: i === 0 || i === 2,
  }
})

// Extra lamps for the south plaza and market street. These live here rather than in
// LAYOUT (kept to the expansion's own list): the aisle between the two chalet rows
// (z = 23, x 11..25), and lamps either side of the light tree and benches.
const SOUTH_LAMPS: Array<{ x: number; z: number; light?: boolean }> = [
  { x: 15.25, z: 23, light: true }, // market aisle, between stalls
  { x: 21.75, z: 23 },
  { x: -4, z: 18.5 }, // south plaza, either side of the benches
  { x: 4, z: 18.5 },
  { x: -2.5, z: 27.5 }, // south plaza, between the pavilions
  { x: 2.5, z: 27.5 },
]

const LAMPS: LampSpot[] = [
  ...LAYOUT.riversideLamps.map((l, i) => ({ x: l.x, z: l.z, light: i === 1 || i === 3 })),
  ...plazaLamps,
  ...LAYOUT.pathLamps.map((l, i) => ({ x: l.x, z: l.z, light: i === 0 || i === 3 })),
  ...SOUTH_LAMPS.map((l) => ({ x: l.x, z: l.z, light: l.light ?? false })),
]

const LANTERN_Y = 2.95

/** Victorian iron street lamps. Posts are instanced; a few carry warm point lights. */
export function Lamps() {
  const objects = useMemo(() => {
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
    out.push(place(new THREE.BoxGeometry(0.2, 0.3, 0.2), xf(0, LANTERN_Y, 0), glow(P.warmLight, 2.2)))
    return out
  }, [])

  return (
    <group>
      {objects.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
      {LAMPS.filter((l) => l.light).map((l, i) => (
        <pointLight
          key={`pl${i}`}
          position={[l.x, LANTERN_Y, l.z]}
          color={P.warmLight}
          intensity={4}
          distance={6}
          decay={2}
        />
      ))}
      {LAMPS.map((l, i) => (
        <Collider key={`c${i}`} x={l.x} z={l.z} r={0.25} />
      ))}
    </group>
  )
}
