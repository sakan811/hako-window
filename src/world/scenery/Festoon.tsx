import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Dots } from '../props/parts'
import type { V3 } from '../props/parts'

// Hung just under the lamp lanterns so the wire reads as tied to the post.
const HANG_Y = 2.62
const SAG = 0.55
const BULB_SPACING = 0.45

/** A point on a sagging wire between a and b (t in 0..1). */
function wirePoint(a: { x: number; z: number }, b: { x: number; z: number }, t: number): THREE.Vector3 {
  return new THREE.Vector3(a.x + (b.x - a.x) * t, HANG_Y - SAG * 4 * t * (1 - t), a.z + (b.z - a.z) * t)
}

/** Strings of warm and red festoon bulbs looping between lamp posts. */
export function Festoon() {
  const { wires, warm, red } = useMemo(() => {
    const wires: THREE.TubeGeometry[] = []
    const warm: V3[] = []
    const red: V3[] = []
    for (const [a, b] of LAYOUT.festoons) {
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => wirePoint(a, b, i / 8)))
      wires.push(new THREE.TubeGeometry(curve, 32, 0.012, 4, false))
      const n = Math.max(2, Math.round(len / BULB_SPACING))
      for (let i = 1; i < n; i++) {
        const p = wirePoint(a, b, i / n)
        ;(i % 3 === 0 ? red : warm).push([p.x, p.y - 0.06, p.z])
      }
    }
    return { wires, warm, red }
  }, [])

  return (
    <group>
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(P.iron)} />
      ))}
      <Dots points={warm} material={glow(P.warmLight, 2.4)} radius={0.06} />
      <Dots points={red} material={glow(P.red, 2.6)} radius={0.06} />
    </group>
  )
}
