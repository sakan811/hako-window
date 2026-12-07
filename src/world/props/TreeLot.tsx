import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from '../scenery/util'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Sway } from './Motion'

// Local frame: a 3.2 m timber rail along x, cut firs leaning on its +z (front) side, netted firs lying behind it.
const RAIL_X = 1.6
const FIRS = 7
const FIR_R = 0.34
/** lean of the cut firs back onto the rail (top toward -z) */
const LEAN = -0.24
const NETTED = [
  { x: -0.8, z: -0.78, ry: 0.08 },
  { x: 0.75, z: -0.8, ry: -0.1 },
] as const
const NET_LEN = 1.4
const NET_R = 0.26
// stumps and the board sit at the -x end, away from the igloo doorstep beyond the +x end
const STUMPS = [
  { x: -1.95, z: -0.5, r: 0.2, h: 0.3 },
  { x: -2.4, z: -0.05, r: 0.17, h: 0.24 },
] as const
const BOARD = { x: -2.2, z: 0.75 }
const COLLIDER_XS = [-1, 0, 1] as const

/** A Christmas fir lot: rail of cut firs with twine and snow caps, two netted firs, a chalk price board, a lamp and stumps. */
export function TreeLot() {
  const { x, z, rotY } = LAYOUT.treeLot
  const { firs, twine, caps, nets, netBands } = useMemo(() => {
    const r = rng(4417)
    const firMs: THREE.Matrix4[] = []
    const firCols: string[] = []
    const twineMs: THREE.Matrix4[] = []
    const capMs: THREE.Matrix4[] = []
    const ay = Math.cos(LEAN)
    const az = Math.sin(LEAN)
    for (let i = 0; i < FIRS; i++) {
      const fx = -1.38 + (i * 2.76) / (FIRS - 1) + (r() - 0.5) * 0.08
      const h = 1.45 + r() * 0.4
      const bz = 0.42 + r() * 0.06
      const ry = r() * Math.PI
      // base sits on the ground in front of the rail, the top rests on it
      firMs.push(xf(fx, ay * (h / 2), bz + az * (h / 2), { rx: LEAN, ry, sx: 1, sy: h / 1.6, sz: 1 }))
      firCols.push(i % 2 === 0 ? P.pine : P.pineLight)
      for (const f of [0.3, 0.6]) {
        twineMs.push(xf(fx, ay * h * f, bz + az * h * f, { rx: LEAN, s: (1 - f) * 1.04 }))
      }
      capMs.push(xf(fx, ay * h * 0.7, bz + az * h * 0.7, { rx: LEAN, sx: 0.24, sy: 0.1, sz: 0.24 }))
    }
    const netMs: THREE.Matrix4[] = []
    const bandMs: THREE.Matrix4[] = []
    for (const n of NETTED) {
      // cone lying along x, tip toward +x
      netMs.push(xf(n.x, NET_R, n.z, { ry: n.ry, rz: -Math.PI / 2 }))
      for (const f of [-0.3, 0, 0.3]) {
        const along = f * NET_LEN
        const rad = NET_R * (0.5 - f) + 0.012
        bandMs.push(xf(n.x + Math.cos(n.ry) * along, NET_R, n.z - Math.sin(n.ry) * along, { ry: n.ry, rz: -Math.PI / 2, s: rad / FIR_R }))
      }
    }
    // unit cone of radius FIR_R and height 1.6, scaled per fir
    const coneGeo = new THREE.ConeGeometry(FIR_R, 1.6, 8)
    const ringGeo = new THREE.TorusGeometry(FIR_R, 0.018, 4, 12).rotateX(Math.PI / 2)
    return {
      firs: instanced(coneGeo, pencil(P.white, { kind: 'foliage' }), firMs, firCols, true),
      twine: instanced(ringGeo, pencil(P.kraft), twineMs),
      caps: instanced(new THREE.SphereGeometry(1, 8, 5), pencil(P.snow, { kind: 'snow' }), capMs),
      nets: instanced(new THREE.ConeGeometry(NET_R, NET_LEN, 8), pencil(P.pine, { kind: 'foliage' }), netMs, undefined, true),
      netBands: instanced(ringGeo, pencil(P.kraft), bandMs),
    }
  }, [])

  const colliders = [
    ...COLLIDER_XS.map((lx) => [...localToWorld(x, z, rotY, lx, 0), 0.7] as const),
    ...NETTED.map((n) => [...localToWorld(x, z, rotY, n.x, n.z), 0.35] as const),
    // one more at each end of the 1.4 m netted fir (it lies along its own rotated x axis)
    ...NETTED.flatMap((n) =>
      [-0.5, 0.5].map((e) => [...localToWorld(x, z, rotY, n.x + Math.cos(n.ry) * e, n.z - Math.sin(n.ry) * e), 0.3] as const),
    ),
    ...STUMPS.map((s) => [...localToWorld(x, z, rotY, s.x, s.z), s.r + 0.05] as const),
    [...localToWorld(x, z, rotY, BOARD.x, BOARD.z), 0.3] as const,
  ]

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* timber rail: posts, top and lower rails */}
      {[-RAIL_X, RAIL_X].map((px) => (
        <Cyl key={px} r={0.05} h={1.3} pos={[px, 0.65, 0]} color={P.woodDark} seg={8} />
      ))}
      <Box size={[RAIL_X * 2 + 0.2, 0.08, 0.08]} pos={[0, 1.22, 0]} color={P.wood} />
      <Box size={[RAIL_X * 2, 0.06, 0.06]} pos={[0, 0.5, 0]} color={P.wood} />
      <Box size={[RAIL_X * 2 + 0.1, 0.04, 0.12]} pos={[0, 1.28, 0]} color={P.snow} />

      <primitive object={firs} />
      <primitive object={twine} />
      <primitive object={caps} />
      <primitive object={nets} />
      <primitive object={netBands} />

      {/* sawn stumps with pale cut tops */}
      {STUMPS.map((s) => (
        <group key={s.x} position={[s.x, 0, s.z]}>
          <Cyl r={s.r} h={s.h} pos={[0, s.h / 2, 0]} color={P.woodDark} seg={10} />
          <Cyl r={s.r - 0.02} h={0.04} pos={[0, s.h + 0.01, 0]} color={P.kraft} seg={10} />
        </group>
      ))}

      {/* chalk price board on an A-frame, angled toward the front */}
      <group position={[BOARD.x, 0, BOARD.z]} rotation={[0, 0.5, 0]}>
        <Box size={[0.5, 0.62, 0.04]} pos={[0, 0.5, 0.08]} rot={[-0.22, 0, 0]} color={P.woodDark} />
        <Box size={[0.42, 0.52, 0.02]} pos={[0, 0.5, 0.105]} rot={[-0.22, 0, 0]} color={P.iron} />
        {[0.62, 0.52, 0.42].map((y, i) => (
          <Box key={y} size={[0.3 - i * 0.06, 0.025, 0.01]} pos={[0, y, 0.12 + (0.5 - y) * 0.22]} rot={[-0.22, 0, 0]} color={P.cream} />
        ))}
        <Box size={[0.5, 0.62, 0.04]} pos={[0, 0.5, -0.08]} rot={[0.22, 0, 0]} color={P.woodDark} />
      </group>

      {/* lamp post at the +x end with a hanging lantern */}
      <Cyl r={0.04} h={2.1} pos={[RAIL_X, 1.05, -0.12]} color={P.woodDark} seg={8} />
      <Box size={[0.05, 0.05, 0.55]} pos={[RAIL_X, 2.05, 0.12]} color={P.woodDark} />
      <Sway pivot={[RAIL_X, 2.03, 0.36]} rx={0.07} rz={0.05} gustRx={0.12} phase={1.3}>
        <Cyl r={0.006} h={0.16} pos={[RAIL_X, 1.95, 0.36]} color={P.iron} seg={4} />
        <Cyl r={0.09} h={0.04} pos={[RAIL_X, 1.85, 0.36]} color={P.iron} seg={8} />
        <mesh geometry={LAMP_GEO} material={glow(P.warmLight, 2.4)} position={[RAIL_X, 1.75, 0.36]} />
        <Cyl r={0.08} h={0.03} pos={[RAIL_X, 1.655, 0.36]} color={P.iron} seg={8} />
      </Sway>

      {colliders.map(([cx, cz, cr], i) => (
        <Collide key={i} x={cx} z={cz} r={cr} />
      ))}
    </group>
  )
}

const LAMP_GEO = new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8)
