import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { Collide } from './parts'

/** A field of snow lanterns: little beige snow domes, each with a glowing tangerine opening facing +z. Two instancedMeshes. */
export function SnowLanterns() {
  const { domes, holes } = useMemo(() => {
    const domeGeo = new THREE.SphereGeometry(0.5, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2)
    const holeGeo = new THREE.BoxGeometry(0.2, 0.22, 0.06)
    const L = LAYOUT.snowLanterns
    return {
      domes: instanced(domeGeo, pencil(P.beige), L.map((l) => xf(l.x, 0, l.z, { s: l.s })), undefined, true),
      holes: instanced(holeGeo, glow(P.tangerine, 2.4), L.map((l) => xf(l.x, 0.2 * l.s, l.z + 0.46 * l.s, { s: l.s })), undefined, false),
    }
  }, [])
  return (
    <group>
      <primitive object={domes} />
      <primitive object={holes} />
      {LAYOUT.snowLanterns.map((l, i) => (
        <Collide key={i} x={l.x} z={l.z} r={0.4 * l.s} />
      ))}
    </group>
  )
}
