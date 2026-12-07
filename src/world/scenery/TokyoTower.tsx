import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Cyl } from '../props/parts'
import type { V3 } from '../props/parts'
import { instanced } from './util'

// Tower-local frame: ground at y = 0, centred on (0, 0). Modelled 34 m tall, drawn at SCALE so the tip (~26.8 m)
// stays under the display case's glass top (LAYOUT.diorama.glassTop). A distant backdrop with no colliders.
const SCALE = 0.78
const BASE_HALF = 6 // legs start at the corners of a 12 m square
const TOP_HALF = 1.3 // legs converge to this half-width at TOP_Y
const TOP_Y = 22
const SEG = 2 // height of one red or white band of the lattice
const SEGS = TOP_Y / SEG
const LEG_T = 0.32
const RING_T = 0.22
const BRACE_T = 0.16

const LOWER_DECK = { y0: 12.4, h: 1.6, half: 3.5 }
const UPPER_DECK = { y0: 20.2, h: 1.4, half: 2.0 }
const MAST_Y0 = 21.6
const MAST_Y1 = 33.6
const TIP_Y = 34.15

const UP = new THREE.Vector3(0, 1, 0)

const halfAt = (y: number) => BASE_HALF + (TOP_HALF - BASE_HALF) * (y / TOP_Y)

/** Square corners of the lattice at band level k (the -x-z, +x-z, +x+z, -x+z order). */
function corners(k: number): THREE.Vector3[] {
  const y = k * SEG
  const h = halfAt(y)
  return [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ].map(([x, z]) => new THREE.Vector3(x, y, z))
}

/** Matrix for a unit box stretched to span from point a to point b, thickness t. */
function strut(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Matrix4 {
  const dir = new THREE.Vector3().subVectors(b, a)
  const len = dir.length()
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize())
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5)
  return new THREE.Matrix4().compose(mid, q, new THREE.Vector3(t, len, t))
}

/** Lattice struts split into the red and white band buckets (band k is red when k is even). */
function buildLattice(): { red: THREE.Matrix4[]; white: THREE.Matrix4[] } {
  const bands = { red: [] as THREE.Matrix4[], white: [] as THREE.Matrix4[] }
  for (let k = 0; k < SEGS; k++) {
    const out = k % 2 === 0 ? bands.red : bands.white
    const a = corners(k)
    const b = corners(k + 1)
    for (let c = 0; c < 4; c++) {
      const n = (c + 1) % 4
      const ac = a[c], an = a[n], bc = b[c], bn = b[n]
      if (!ac || !an || !bc || !bn) continue
      out.push(strut(ac, bc, LEG_T)) // leg segment
      out.push(strut(ac, an, RING_T)) // ring at the bottom of this band
      out.push(strut(ac, bn, BRACE_T)) // X bracing across the face c..n
      out.push(strut(an, bc, BRACE_T))
    }
  }
  const top = corners(SEGS)
  const topOut = SEGS % 2 === 0 ? bands.red : bands.white
  for (let c = 0; c < 4; c++) {
    const tc = top[c], tn = top[(c + 1) % 4]
    if (tc && tn) topOut.push(strut(tc, tn, RING_T))
  }
  return bands
}

interface WindowSpec {
  pos: V3
  size: V3
}

/** Two rows of three glowing windows on each side of a deck box. */
function deckWindows(half: number, yc: number): WindowSpec[] {
  const out: WindowSpec[] = []
  for (const s of [-1, 1]) {
    for (const u of [-1, 0, 1]) {
      for (const row of [-0.3, 0.3]) {
        const along = u * half * 0.55
        const y = yc + row
        out.push({ pos: [s * (half + 0.02), y, along], size: [0.05, 0.22, 0.6] })
        out.push({ pos: [along, y, s * (half + 0.02)], size: [0.6, 0.22, 0.05] })
      }
    }
  }
  return out
}

function Deck({ y0, h, half, roof = false }: { y0: number; h: number; half: number; roof?: boolean }) {
  const yc = y0 + h / 2
  const windows = deckWindows(half, yc)
  return (
    <group>
      <Box size={[half * 2, h, half * 2]} pos={[0, yc, 0]} color={P.cream} receive />
      {/* red trim slabs top and bottom */}
      <Box size={[half * 2 + 0.16, 0.16, half * 2 + 0.16]} pos={[0, y0 - 0.08, 0]} color={P.vermilion} />
      <Box size={[half * 2 + 0.16, 0.16, half * 2 + 0.16]} pos={[0, y0 + h + 0.08, 0]} color={P.vermilion} />
      {roof && <Box size={[half * 1.2, 0.5, half * 1.2]} pos={[0, y0 + h + 0.41, 0]} color={P.roof} />}
      {windows.map((w, i) => (
        <Box key={i} size={w.size} pos={w.pos} color={P.warmLight} lit={2.2} />
      ))}
    </group>
  )
}

/** Slim banded mast with a glowing aviation light at the tip. */
function Mast() {
  const n = Math.round((MAST_Y1 - MAST_Y0) / 2)
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <Cyl key={i} r={0.2} h={2} pos={[0, MAST_Y0 + i * 2 + 1, 0]} color={i % 2 === 0 ? P.vermilion : P.cream} seg={8} />
      ))}
      <Cyl r={0.05} h={0.5} pos={[0, MAST_Y1 + 0.25, 0]} color={P.iron} seg={4} />
      <mesh position={[0, TIP_Y, 0]} material={glow(P.red, 2.4)}>
        <sphereGeometry args={[0.2, 8, 6]} />
      </mesh>
    </group>
  )
}

/** Tokyo Tower: a distant red-and-white lattice tower with two observation decks. No colliders. */
export function TokyoTower() {
  const { x, z } = LAYOUT.tokyoTower
  const lattice = useMemo(() => {
    const { red, white } = buildLattice()
    const geo = new THREE.BoxGeometry(1, 1, 1)
    return {
      red: instanced(geo, pencil(P.vermilion), red),
      white: instanced(geo, pencil(P.cream), white),
    }
  }, [])

  return (
    <group position={[x, 0, z]} scale={SCALE}>
      <Box size={[13, 0.4, 13]} pos={[0, 0.2, 0]} color={P.stoneShade} receive />
      <primitive object={lattice.red} />
      <primitive object={lattice.white} />
      <Deck {...LOWER_DECK} />
      <Deck {...UPPER_DECK} roof />
      <Mast />
    </group>
  )
}
