import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFlicker } from './flicker'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide, wireGeometry, wirePoint } from '../props/parts'
import { instanced, xf } from './util'
import { useWindUniforms, withWindSway } from './windSway'

type End = { x: number; z: number; y: number }

const SAG = 0.5

// A three-sided prism, point down: reads as a pennant from every angle.
const FLAG_GEO = new THREE.ConeGeometry(0.17, 0.38, 3).rotateX(Math.PI).scale(1, 1, 0.35)
const BUNTING_COLORS = [P.tangerine, P.beige, P.clay]
const FLAG_SPACING = 0.42

/** Pastel Comfort pennant strings for the British half. Ends come from LAYOUT.bunting. */
export function Bunting() {
  useWindUniforms()
  const { wires, flags, flagMat } = useMemo(() => {
    const wires = LAYOUT.bunting.map(([a, b]) => wireGeometry(a, b, SAG))
    const ms: THREE.Matrix4[] = []
    const cols: string[] = []
    for (const [a, b] of LAYOUT.bunting) {
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      const n = Math.max(2, Math.round(len / FLAG_SPACING))
      for (let i = 1; i < n; i++) {
        const p = wirePoint(a, b, i / n, SAG)
        ms.push(xf(p.x, p.y - 0.18, p.z, { ry: Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2 }))
        cols.push(BUNTING_COLORS[i % BUNTING_COLORS.length] ?? P.tangerine)
      }
    }
    const flagMat = withWindSway(pencil(P.white, { kind: 'paper' }), { heightScale: -0.38, freq: 3.2, amp: 1.4 })
    return { wires, flags: instanced(FLAG_GEO, flagMat, ms, cols), flagMat }
  }, [])
  useEffect(
    () => () => {
      wires.forEach((g) => g.dispose())
      flagMat.dispose()
    },
    [wires, flagMat],
  )

  return (
    <group>
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(P.iron)} />
      ))}
      <primitive object={flags} />
    </group>
  )
}

const LANTERN_SPACING = 0.62
const LANTERN_GEO = new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.25, 1)
const CAP_GEO = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8)
const POLE_GEO = new THREE.CylinderGeometry(0.08, 0.11, 1, 8)

/** Wooden poles carrying strings of tangerine and beige paper lanterns over the yatai aisle (LAYOUT.lanternRuns). */
export function LanternRuns() {
  useWindUniforms()
  const { wires, lanternsRed, lanternsWhite, caps, poles, mats } = useMemo(() => {
    const wires = LAYOUT.lanternRuns.map(([a, b]) => wireGeometry(a, b, 0.4))
    const redMs: THREE.Matrix4[] = []
    const whiteMs: THREE.Matrix4[] = []
    const capMs: THREE.Matrix4[] = []
    const seen = new Map<string, End>()
    for (const [a, b] of LAYOUT.lanternRuns) {
      seen.set(`${a.x},${a.z}`, a)
      seen.set(`${b.x},${b.z}`, b)
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      const n = Math.max(2, Math.round(len / LANTERN_SPACING))
      for (let i = 1; i < n; i++) {
        const p = wirePoint(a, b, i / n, 0.4)
        ;(i % 5 === 0 ? whiteMs : redMs).push(xf(p.x, p.y - 0.34, p.z))
        capMs.push(xf(p.x, p.y - 0.1, p.z))
      }
    }
    const redMat = withWindSway(glow(P.tangerine, 2.4), { heightScale: -0.5, freq: 2.5, amp: 0.9 })
    const whiteMat = withWindSway(glow(P.beige, 2.0), { heightScale: -0.5, freq: 2.5, amp: 0.9 })
    return {
      wires,
      lanternsRed: instanced(LANTERN_GEO, redMat, redMs),
      lanternsWhite: instanced(LANTERN_GEO, whiteMat, whiteMs),
      caps: instanced(CAP_GEO, pencil(P.iron), capMs),
      poles: [...seen.values()],
      mats: [redMat, whiteMat],
    }
  }, [])
  useEffect(
    () => () => {
      wires.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
    [wires, mats],
  )
  useFlicker([lanternsRed, lanternsWhite], 0.07, 2.2)

  return (
    <group>
      {poles.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh geometry={POLE_GEO} material={pencil(P.woodDark)} position={[0, (p.y + 0.3) / 2, 0]} scale={[1, p.y + 0.3, 1]} castShadow />
          <Collide x={p.x} z={p.z} r={0.2} />
        </group>
      ))}
      {wires.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(P.iron)} />
      ))}
      <primitive object={caps} />
      <primitive object={lanternsRed} />
      <primitive object={lanternsWhite} />
    </group>
  )
}
