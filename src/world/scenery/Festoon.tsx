import { useEffect, useMemo } from 'react'
import type * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Dots, wireGeometry, wirePoint } from '../props/parts'
import type { V3 } from '../props/parts'

// Hung just under the lamp lanterns so the wire reads as tied to the post.
const HANG_Y = 2.62
const SAG = 0.55
const BULB_SPACING = 0.45

/** Strings of warm and red festoon bulbs looping between lamp posts. */
export function Festoon() {
  const { wires, warm, red } = useMemo(() => {
    const wires: THREE.TubeGeometry[] = []
    const warm: V3[] = []
    const red: V3[] = []
    for (const [a, b] of LAYOUT.festoons) {
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      wires.push(wireGeometry(a, b, SAG, HANG_Y))
      const n = Math.max(2, Math.round(len / BULB_SPACING))
      for (let i = 1; i < n; i++) {
        const p = wirePoint(a, b, i / n, SAG, HANG_Y)
        ;(i % 3 === 0 ? red : warm).push([p.x, p.y - 0.06, p.z])
      }
    }
    return { wires, warm, red }
  }, [])
  useEffect(() => () => wires.forEach((g) => g.dispose()), [wires])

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
