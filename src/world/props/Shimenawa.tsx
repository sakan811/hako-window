import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { spreadOrder } from '../core/quality'
import { Dots, boxGeo } from './parts'
import type { V3 } from './parts'

const SHIDE_GEO = boxGeo([0.11, 0.3, 0.012])

/**
 * Shimenawa (twisted straw rope) for the New Year (Oshogatsu): a sagging rope of straw beads between x0 and x1 at height y,
 * a few zigzag paper shide hanging from it and a bitter orange (daidai) in the middle. Local frame of its parent, the rope
 * runs along x at z. Beads are one instanced mesh thinned at low quality tiers (spread so the rope stays even), shide one more.
 */
export function Shimenawa({ x0, x1, y, z = 0, sag = 0.18 }: { x0: number; x1: number; y: number; z?: number; sag?: number }) {
  const { beads, shide, orange } = useMemo(() => {
    const len = x1 - x0
    const n = Math.max(6, Math.ceil(len / 0.13))
    const at = (t: number): V3 => [x0 + len * t, y - sag * 4 * t * (1 - t), z]
    const beads = spreadOrder(Array.from({ length: n + 1 }, (_, i) => at(i / n)))
    const hang = [0.14, 0.3, 0.7, 0.86]
    const shide = hang.flatMap((t) => {
      const [px, py] = at(t)
      return [-1, 1].map((s) => ({ p: [px + s * 0.035, py - 0.2, z] as V3, r: s * 0.22 }))
    })
    return { beads, shide, orange: [at(0.5).map((v, i) => (i === 1 ? v - 0.1 : v)) as V3] }
  }, [x0, x1, y, z, sag])

  const shideRef = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = shideRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const one = new THREE.Vector3(1, 1, 1)
    shide.forEach(({ p, r }, i) => {
      q.setFromEuler(new THREE.Euler(0, 0, r))
      m.compose(new THREE.Vector3(...p), q, one)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [shide])

  return (
    <group>
      <Dots points={beads} material={pencil(P.kraft)} radius={0.07} tiered />
      <Dots points={orange} material={pencil(P.carrot)} radius={0.11} />
      <instancedMesh ref={shideRef} args={[SHIDE_GEO, pencil(P.beige, { kind: 'paper' }), shide.length]} castShadow />
    </group>
  )
}
