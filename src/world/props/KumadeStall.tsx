import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Local frame: the stall is 3 m wide (x) and 1.6 m deep (z), the counter faces +z.
// Tall kumade (lucky bamboo rakes, sold at the year-end Tori-no-ichi fairs) stand along the back as the silhouette.
const POST_H = 2.5

/** A rake head: a flat bamboo fan (sector) in the XY plane, pivot at the origin, opening upward; a little thick so it reads from behind. */
function fanGeometry(r: number, spread: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  const n = 10
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 - spread / 2 + (spread * i) / n
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02)
}
const BIG_FAN = fanGeometry(0.62, 1.7)
const SMALL_FAN = fanGeometry(0.26, 1.6)

type Rake = { x: number; y: number; z: number; big: boolean }
// three tall rakes on the back frame, four small ones standing on the counter
const RAKES: Rake[] = [
  { x: -1.0, y: 1.75, z: -0.55, big: true },
  { x: 0.0, y: 1.9, z: -0.55, big: true },
  { x: 1.0, y: 1.75, z: -0.55, big: true },
  { x: -1.1, y: 1.05, z: 0.45, big: false },
  { x: -0.4, y: 1.05, z: 0.5, big: false },
  { x: 0.4, y: 1.05, z: 0.5, big: false },
  { x: 1.1, y: 1.05, z: 0.45, big: false },
]
// decorations on each fan, in fan-local units (scaled by the fan radius): gold coins, pine sprigs, a beige mask
const COIN_SPOTS: [number, number][] = [
  [-0.45, 0.45],
  [0.45, 0.45],
  [-0.2, 0.75],
  [0.2, 0.75],
  [0.0, 0.88],
]
const PINE_SPOTS: [number, number][] = [
  [-0.6, 0.25],
  [0.6, 0.25],
  [-0.3, 0.55],
  [0.3, 0.55],
]
const fanPts = (spots: [number, number][], front: number): V3[] =>
  RAKES.flatMap((k) => {
    const r = k.big ? 0.62 : 0.26
    return spots.map(([u, v]) => [k.x + u * r, k.y + v * r, k.z + front] as V3)
  })
const COINS = fanPts(COIN_SPOTS, 0.05)
const PINE = fanPts(PINE_SPOTS, 0.04)
const MASK_CHEEKS: V3[] = RAKES.filter((k) => k.big).flatMap((k) => [
  [k.x - 0.06, k.y + 0.3, k.z + 0.09] as V3,
  [k.x + 0.06, k.y + 0.3, k.z + 0.09] as V3,
])
const LANTERN_XS = [-1.05, -0.35, 0.35, 1.05]

/** Kumade year-end stall: a timber frame hung with tall decorated bamboo rakes, a counter of small ones and paper lanterns. */
export function KumadeStall() {
  const { x, z, rotY } = LAYOUT.kumadeStall
  const cols = [-1, 0, 1].map((lx) => localToWorld(x, z, rotY, lx, 0))
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* counter: a low timber stand with a beige skirt */}
      <Box size={[3, 0.85, 0.6]} pos={[0, 0.425, 0.45]} color={P.wood} receive />
      <Box size={[3.06, 0.06, 0.66]} pos={[0, 0.88, 0.45]} color={P.woodDark} receive />
      <Box size={[2.9, 0.5, 0.02]} pos={[0, 0.5, 0.765]} color={P.beige} kind="paper" />
      <Box size={[2.9, 0.06, 0.03]} pos={[0, 0.72, 0.785]} color={P.tangerine} kind="paper" />
      {/* back frame: posts, cross beam and a clay cloth backdrop behind the rakes */}
      {[-1.45, 1.45].map((px) => (
        <group key={px}>
          <Box size={[0.1, POST_H, 0.1]} pos={[px, POST_H / 2, -0.7]} color={P.woodDark} />
          <Box size={[0.08, POST_H - 0.2, 0.08]} pos={[px, (POST_H - 0.2) / 2, 0.72]} color={P.woodDark} />
          <Box size={[0.08, 0.08, 1.5]} pos={[px, POST_H - 0.25, 0.0]} color={P.woodDark} />
        </group>
      ))}
      <Box size={[3.0, 0.1, 0.1]} pos={[0, POST_H, -0.7]} color={P.woodDark} />
      <Box size={[3.0, 0.08, 0.08]} pos={[0, POST_H - 0.25, 0.72]} color={P.woodDark} />
      <Box size={[2.8, 1.4, 0.03]} pos={[0, 1.05, -0.74]} color={P.clayDeep} kind="paper" />
      {/* a low back shelf the tall rakes stand on */}
      <Box size={[2.8, 0.5, 0.4]} pos={[0, 0.25, -0.5]} color={P.wood} />
      {/* rakes: bamboo handles and fan heads */}
      {RAKES.map((k, i) => (
        <group key={i}>
          <Cyl r={k.big ? 0.035 : 0.02} h={k.big ? k.y - 0.5 : 0.25} pos={[k.x, k.big ? (k.y + 0.5) / 2 : k.y - 0.1, k.z]} color={P.bamboo} seg={6} />
          <mesh geometry={k.big ? BIG_FAN : SMALL_FAN} material={pencil(P.bamboo)} position={[k.x, k.y, k.z]} castShadow />
        </group>
      ))}
      {/* masks on the big fans (beige faces, tangerine cheeks), gold coins and pine sprigs on every fan */}
      {RAKES.filter((k) => k.big).map((k, i) => (
        <Cyl key={`m${i}`} r={0.13} h={0.03} pos={[k.x, k.y + 0.3, k.z + 0.04]} rot={[Math.PI / 2, 0, 0]} color={P.beige} seg={14} />
      ))}
      <Dots points={MASK_CHEEKS} material={pencil(P.tangerine)} radius={0.025} />
      <Dots points={COINS} material={glow(P.goldLight, 1.3)} radius={0.045} />
      <Dots points={PINE} material={pencil(P.pine, { kind: 'foliage' })} radius={0.06} />
      {/* paper lanterns hanging from the front beam */}
      {LANTERN_XS.map((lx) => (
        <group key={lx} position={[lx, POST_H - 0.5, 0.72]}>
          <Cyl r={0.01} h={0.14} pos={[0, 0.18, 0]} color={P.iron} seg={4} />
          <Cyl r={0.12} h={0.24} pos={[0, 0, 0]} color={P.tangerine} lit={2.0} seg={10} />
          <Cyl r={0.1} h={0.03} pos={[0, 0.13, 0]} color={P.iron} seg={10} />
          <Cyl r={0.1} h={0.03} pos={[0, -0.13, 0]} color={P.iron} seg={10} />
        </group>
      ))}
      {/* beige banner over the beam */}
      <Box size={[1.4, 0.26, 0.03]} pos={[0, POST_H - 0.02, 0.76]} color={P.beige} kind="paper" />
      <Box size={[1.2, 0.05, 0.03]} pos={[0, POST_H - 0.02, 0.785]} color={P.clay} kind="paper" />
      {cols.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.75} />
      ))}
    </group>
  )
}
