import { useMemo } from 'react'
import * as THREE from 'three'
import { useFlicker } from './flicker'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, xf } from './util'

type End = { x: number; z: number; y: number }

const SAG = 0.5

/** A point on a sagging wire between a and b (t in 0..1). */
function wirePoint(a: End, b: End, t: number, sag: number): THREE.Vector3 {
  return new THREE.Vector3(
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t),
    a.z + (b.z - a.z) * t,
  )
}

function wireGeometry(a: End, b: End, sag: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => wirePoint(a, b, i / 8, sag)))
  return new THREE.TubeGeometry(curve, 32, 0.012, 4, false)
}

// A three-sided prism, point down: reads as a pennant from every angle.
const FLAG_GEO = new THREE.ConeGeometry(0.17, 0.38, 3).rotateX(Math.PI).scale(1, 1, 0.35)
const BUNTING_COLORS = [P.red, P.snow, P.roofBlue]
const FLAG_SPACING = 0.42

/** Red, white and blue pennant strings for the British half. Ends come from LAYOUT.bunting. */
export function Bunting() {
  const { wires, flags } = useMemo(() => {
    const wires = LAYOUT.bunting.map(([a, b]) => wireGeometry(a, b, SAG))
    const ms: THREE.Matrix4[] = []
    const cols: string[] = []
    for (const [a, b] of LAYOUT.bunting) {
      const len = Math.hypot(b.x - a.x, b.z - a.z)
      const n = Math.max(2, Math.round(len / FLAG_SPACING))
      for (let i = 1; i < n; i++) {
        const p = wirePoint(a, b, i / n, SAG)
        ms.push(xf(p.x, p.y - 0.18, p.z, { ry: Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2 }))
        cols.push(BUNTING_COLORS[i % BUNTING_COLORS.length] ?? P.red)
      }
    }
    return { wires, flags: instanced(FLAG_GEO, pencil('#ffffff'), ms, cols) }
  }, [])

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

/** Wooden poles carrying strings of red and white paper lanterns over the yatai aisle (LAYOUT.lanternRuns). */
export function LanternRuns() {
  const { wires, lanternsRed, lanternsWhite, caps, poles } = useMemo(() => {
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
    return {
      wires,
      lanternsRed: instanced(LANTERN_GEO, glow(P.red, 2.4), redMs),
      lanternsWhite: instanced(LANTERN_GEO, glow(P.cream, 2.0), whiteMs),
      caps: instanced(CAP_GEO, pencil(P.iron), capMs),
      poles: [...seen.values()],
    }
  }, [])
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
