import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { faceted, instanced, rng, xf } from './util'

const UP = new THREE.Vector3(0, 1, 0)
const POLE_H = 4.6
const ROPES = 10

// Cloud-pruned foliage pads: [y, radius, x offset, z offset]
const PADS: ReadonlyArray<readonly [number, number, number, number]> = [
  [1.55, 1.45, 0.0, 0.0],
  [2.35, 1.15, -0.15, 0.1],
  [3.05, 0.8, 0.1, -0.05],
]

/** Pine tree with cloud-pruned pads and a tent of snow-ropes from a tall pole (yukitsuri). */
function YukitsuriPine({ x, z, seed }: { x: number; z: number; seed: number }) {
  const padGeos = useMemo(
    () => PADS.map(([, r], i) => faceted(new THREE.SphereGeometry(r, 9, 6), 0.18, seed * 10 + i).scale(1, 0.42, 1)),
    [seed],
  )
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.12, 0.2, 2.6, 7), [])
  const poleGeo = useMemo(() => new THREE.CylinderGeometry(0.04, 0.06, POLE_H, 6), [])
  const ropes = useMemo(() => {
    const r = rng(seed * 131)
    const ropeGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0)
    const q = new THREE.Quaternion()
    const dir = new THREE.Vector3()
    const ms: THREE.Matrix4[] = []
    const top = new THREE.Vector3(0, POLE_H - 0.1, 0)
    for (let i = 0; i < ROPES; i++) {
      const a = (i / ROPES) * Math.PI * 2 + r() * 0.2
      const end = new THREE.Vector3(Math.cos(a) * 1.75, 1.45 + r() * 0.15, Math.sin(a) * 1.75)
      dir.copy(end).sub(top)
      const len = dir.length()
      q.setFromUnitVectors(UP, dir.normalize())
      ms.push(new THREE.Matrix4().compose(top, q, new THREE.Vector3(1, len, 1)))
    }
    return instanced(ropeGeo, pencil(P.cream), ms)
  }, [seed])
  const snow = useMemo(
    () =>
      instanced(
        new THREE.SphereGeometry(1, 8, 5).scale(1, 0.18, 1),
        pencil(P.snow, { kind: 'snow' }),
        PADS.map(([y, rad, dx, dz]) => xf(dx, y + rad * 0.36, dz, { s: rad * 0.8 })),
      ),
    [],
  )

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={trunkGeo} material={pencil(P.woodDark)} position={[0, 1.3, 0]} castShadow />
      <mesh geometry={poleGeo} material={pencil(P.wood)} position={[0, POLE_H / 2, 0]} castShadow />
      {PADS.map(([y, , dx, dz], i) => (
        <mesh key={i} geometry={padGeos[i]} material={pencil(i % 2 === 0 ? P.pine : P.pineLight, { kind: 'foliage' })} position={[dx, y, dz]} castShadow receiveShadow />
      ))}
      <primitive object={snow} />
      <primitive object={ropes} />
      <Collide x={x} z={z} r={0.5} />
    </group>
  )
}

/** The snow-roped pines from LAYOUT.yukitsuriPines. */
export function YukitsuriPines() {
  return (
    <group>
      {LAYOUT.yukitsuriPines.map((p, i) => (
        <YukitsuriPine key={i} x={p.x} z={p.z} seed={i + 1} />
      ))}
    </group>
  )
}
