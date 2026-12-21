import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { wireGeometry, wirePoint } from '../props/parts'
import { useFlicker } from './flicker'
import { instanced, xf } from './util'
import { useWindUniforms, withWindSway } from './windSway'

type V3 = readonly [number, number, number]
const BULB_GEO = new THREE.SphereGeometry(0.06, 8, 6)

// Hung just under the lamp lanterns so the wire reads as tied to the post.
const HANG_Y = 2.62
const SAG = 0.55
const BULB_SPACING = 0.45
const WAVE = { wave: { amp: 0.22, speed: 0.9, k: 1.0 } }

/** Strings of warm and tangerine festoon bulbs looping between lamp posts. */
export function Festoon({ bounds }: { bounds?: { minX: number; maxX: number; minZ: number; maxZ: number } }) {
  useWindUniforms()
  const { wires, warmMesh, redMesh, mats } = useMemo(() => {
    const wires: THREE.TubeGeometry[] = []
    const warm: V3[] = []
    const red: V3[] = []
    for (const [a, b] of LAYOUT.festoons) {
      if (
        bounds &&
        (a.x < bounds.minX ||
          a.x > bounds.maxX ||
          b.x < bounds.minX ||
          b.x > bounds.maxX ||
          a.z < bounds.minZ ||
          a.z > bounds.maxZ ||
          b.z < bounds.minZ ||
          b.z > bounds.maxZ)
      ) {
        continue
      }
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      wires.push(wireGeometry(a, b, SAG, HANG_Y))
      const n = Math.max(2, Math.round(len / BULB_SPACING))
      for (let i = 1; i < n; i++) {
        const p = wirePoint(a, b, i / n, SAG, HANG_Y)
        ;(i % 3 === 0 ? red : warm).push([p.x, p.y - 0.06, p.z])
      }
    }
    const sway = { heightScale: -0.6, freq: 2.8, amp: 0.7 }
    const warmMat = withWindSway(glow(P.warmLight, 2.4), sway)
    const redMat = withWindSway(glow(P.tangerine, 2.6), sway)
    const mk = (pts: V3[], mat: THREE.Material) => instanced(BULB_GEO, mat, pts.map((p) => xf(p[0], p[1], p[2])))
    return { wires, warmMesh: mk(warm, warmMat), redMesh: mk(red, redMat), mats: [warmMat, redMat] }
  }, [bounds])
  useEffect(
    () => () => {
      wires.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
    [wires, mats],
  )
  // slow twinkle, a touch livelier than the lamps
  // plus a slow swell travelling along the strings (steady in calm motion / lowest quality tier)
  useFlicker([warmMesh, redMesh], 0.18, 2.6, WAVE)

  return (
    <group>
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(P.iron)} />
      ))}
      <primitive object={warmMesh} />
      <primitive object={redMesh} />
    </group>
  )
}
