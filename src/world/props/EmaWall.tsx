import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, localToWorld } from './parts'

const COLS = 10
/** Rod heights (local y) for the two rows of hanging plaques. */
const ROD_YS = [1.3, 0.72] as const
const PLAQUE_DROP = 0.28 // rod to plaque centre
const PLAQUE_R = 0.15
const PLAQUE_T = 0.025
const PLAQUE_Z = 0.08 // plaques hang just in front of the rods
const STRING_R = 0.008
const POST_INSET = 0.035

interface EmaInstances {
  wood: THREE.Matrix4[]
  cream: THREE.Matrix4[]
  strings: THREE.Matrix4[]
}

/** Lays out plaques and their strings in local space. Strings are unit-height, scaled to length. */
function buildEma(width: number): EmaInstances {
  const out: EmaInstances = { wood: [], cream: [], strings: [] }
  const span = width - 0.4
  const step = span / (COLS - 1)
  const pos = new THREE.Vector3()
  const quat = new THREE.Quaternion()
  const scale = new THREE.Vector3()
  const euler = new THREE.Euler()
  const put = (list: THREE.Matrix4[], px: number, py: number, pz: number, rz: number, sy: number) => {
    pos.set(px, py, pz)
    quat.setFromEuler(euler.set(0, 0, rz))
    scale.set(1, sy, 1)
    list.push(new THREE.Matrix4().compose(pos, quat, scale))
  }

  ROD_YS.forEach((rodY, r) => {
    for (let i = 0; i < COLS; i++) {
      const px = -span / 2 + i * step
      // deterministic hand-hung tilt so the rows do not look machined
      const tilt = Math.sin(i * 1.7 + r * 3.1) * 0.12
      const cy = rodY - PLAQUE_DROP
      const cream = (i + r) % 3 === 1
      put(cream ? out.cream : out.wood, px, cy, PLAQUE_Z, tilt, 1)
      if ((i + r) % 4 === 0) {
        const top = cy + PLAQUE_R
        put(out.strings, px, (rodY + top) / 2, PLAQUE_Z, 0, rodY - top)
      }
    }
  })
  return out
}

/** Pentagonal ema tablet, facing +z with a point at the top. */
function emaGeometry(): THREE.CylinderGeometry {
  const g = new THREE.CylinderGeometry(PLAQUE_R, PLAQUE_R, PLAQUE_T, 5)
  g.rotateX(Math.PI / 2)
  g.rotateZ(Math.PI)
  return g
}

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(mats.length, 1))
  mats.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.count = mats.length
  mesh.instanceMatrix.needsUpdate = true
  mesh.castShadow = true
  return mesh
}

/** Votive ema rack with a prayer bell at its west end (LAYOUT.emaWall). */
export function EmaWall() {
  const { x, z, width, rotY } = LAYOUT.emaWall
  const half = width / 2
  const bellX = -half - 0.45

  const instances = useMemo(() => buildEma(width), [width])
  const emaGeo = useMemo(() => emaGeometry(), [])
  const stringGeo = useMemo(() => new THREE.CylinderGeometry(STRING_R, STRING_R, 1, 4), [])
  const woodMat = pencil(P.wood)
  const creamMat = pencil(P.cream)
  const stringMat = pencil(P.vermilion)

  const woodMesh = useMemo(() => instanced(emaGeo, woodMat, instances.wood), [emaGeo, woodMat, instances])
  const creamMesh = useMemo(() => instanced(emaGeo, creamMat, instances.cream), [emaGeo, creamMat, instances])
  const stringMesh = useMemo(() => instanced(stringGeo, stringMat, instances.strings), [stringGeo, stringMat, instances])

  const [westX, westZ] = localToWorld(x, z, rotY, bellX, 0)
  const [eastX, eastZ] = localToWorld(x, z, rotY, half - POST_INSET, 0)

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* frame */}
      <Box size={[0.07, 1.55, 0.07]} pos={[-half + POST_INSET, 0.775, 0]} color={P.wood} />
      <Box size={[0.07, 1.55, 0.07]} pos={[half - POST_INSET, 0.775, 0]} color={P.wood} />
      <Box size={[width, 0.1, 0.1]} pos={[0, 1.5, 0]} color={P.wood} />
      <Box size={[width, 0.08, 0.1]} pos={[0, 0.12, 0]} color={P.woodDark} />
      <Box size={[width + 0.05, 0.05, 0.2]} pos={[0, 1.575, 0.02]} color={P.snow} />

      {/* hanging rods */}
      {ROD_YS.map((rodY) => (
        <Cyl key={rodY} r={0.02} h={width - 0.14} pos={[0, rodY, 0]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={6} />
      ))}

      {/* ema */}
      <primitive object={woodMesh} />
      <primitive object={creamMesh} />
      <primitive object={stringMesh} />

      {/* prayer bell on a short post at the west end */}
      <Cyl r={0.1} h={0.06} pos={[bellX, 0.03, 0]} color={P.stone} seg={10} />
      <Cyl r={0.035} h={1.1} pos={[bellX, 0.55, 0]} color={P.woodDark} seg={8} />
      <Box size={[0.26, 0.04, 0.04]} pos={[bellX, 1.1, 0]} color={P.woodDark} />
      <Cyl r={0.02} h={0.06} pos={[bellX, 1.07, 0]} color={P.iron} seg={6} />
      <Cyl r={0.14} h={0.025} pos={[bellX, 0.915, 0]} color={P.gold} seg={10} />
      <Cyl r={0.12} h={0.12} pos={[bellX, 0.98, 0]} color={P.gold} seg={10} />
      {/* red rope and tassel hanging in front of the bell */}
      <Cyl r={0.012} h={0.5} pos={[bellX, 0.65, 0.13]} color={P.red} seg={6} />
      <Cyl r={0.03} h={0.08} pos={[bellX, 0.36, 0.13]} color={P.red} seg={8} />

      {/* colliders at the two ends only */}
      <Collide x={westX} z={westZ} r={0.2} />
      <Collide x={eastX} z={eastZ} r={0.2} />
    </group>
  )
}
