import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { coneRadiusAt, faceted, instanced, rng, spiral, xf, type Tier } from '../scenery/util'
import { useFlicker } from '../scenery/flicker'
import { Box, Collide, Cyl, starGeometry } from './parts'

// The giant Christmas tree of Strasbourg ("Capital of Christmas"), ~14 m, standing on a stone planter in the middle of the cobbled
// square. Local frame: the tree's foot at the origin.
const TIERS: readonly Tier[] = [
  { y: 0.9, h: 4.2, r: 3.6 },
  { y: 3.3, h: 3.7, r: 3.0 },
  { y: 5.4, h: 3.3, r: 2.5 },
  { y: 7.3, h: 3.0, r: 2.05 },
  { y: 9.0, h: 2.7, r: 1.65 },
  { y: 10.5, h: 2.5, r: 1.25 },
  { y: 11.8, h: 2.2, r: 0.88 },
  { y: 12.8, h: 1.4, r: 0.5 },
]
const TOP = 14.2
const radiusAt = (y: number) => coneRadiusAt(TIERS, y)
const BAUBLE_COLS = [P.gold, P.clay, P.tangerine, P.cream, P.teal, P.goldLight]
const PRESENT_COLS = [P.clay, P.teal, P.gold, P.cream, P.tangerine]

/** The giant tree: faceted pine tiers, a spiral of warm bulbs, baubles, a glowing star, presents on the planter. */
export function StrasbourgTree() {
  const { x, z } = LAYOUT.strasbourg.tree
  const tierGeos = useMemo(() => TIERS.map((t, i) => faceted(new THREE.ConeGeometry(t.r, t.h, 8, 1, false), 0.2, 700 + i)), [])
  const starGeo = useMemo(() => starGeometry(0.85, 0.38, 0.18), [])
  const { bulbs, baubles, presents } = useMemo(() => {
    const r = rng(909)
    const bm: THREE.Matrix4[] = []
    const bc: string[] = []
    for (let i = 0; i < 150; i++) {
      const y = 1.4 + r() * 11.6
      const a = r() * Math.PI * 2
      const rad = radiusAt(y) + 0.06
      if (rad < 0.2) continue
      bm.push(xf(Math.cos(a) * rad, y, Math.sin(a) * rad, { s: 0.8 + r() * 0.5 }))
      bc.push(BAUBLE_COLS[Math.floor(r() * BAUBLE_COLS.length)] ?? P.gold)
    }
    const pm: THREE.Matrix4[] = []
    const pc: string[] = []
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3
      const d = 1.35 + r() * 0.5
      const s = 0.35 + r() * 0.3
      pm.push(xf(Math.cos(a) * d, 0.45 + s / 2, Math.sin(a) * d, { ry: r() * Math.PI, sx: s, sy: s, sz: s * (0.8 + r() * 0.4) }))
      pc.push(PRESENT_COLS[i % PRESENT_COLS.length] ?? P.clay)
    }
    return {
      bulbs: instanced(new THREE.SphereGeometry(0.085, 6, 4), glow(P.warmLight, 3), spiral(380, 1.2, 13.2, 22, radiusAt, 0.07, 5)),
      baubles: instanced(new THREE.SphereGeometry(0.17, 8, 6), pencil(P.white), bm, bc),
      presents: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.white), pm, pc, true),
    }
  }, [])
  useFlicker(useMemo(() => [bulbs], [bulbs]), 0.16, 2.8)

  return (
    <group position={[x, 0, z]}>
      <Cyl r={2.3} h={0.45} pos={[0, 0.225, 0]} color={P.stone} seg={20} receive />
      <Cyl r={2.38} h={0.08} pos={[0, 0.47, 0]} color={P.stoneShade} seg={20} />
      <Cyl r={2.05} h={0.04} pos={[0, 0.5, 0]} color={P.snow} seg={20} />
      <Cyl r={0.35} h={1.2} pos={[0, 0.9, 0]} color={P.woodDark} seg={8} />
      {TIERS.map((t, i) => (
        <mesh key={i} geometry={tierGeos[i]} material={pencil(i % 2 === 0 ? P.pine : P.pineLight, { kind: 'foliage' })} position={[0, t.y + t.h / 2, 0]} castShadow receiveShadow />
      ))}
      <mesh geometry={starGeo} material={glow(P.goldLight, 2.8)} position={[0, TOP - 0.1, 0]} rotation={[0, Math.PI / 4, 0]} />
      <primitive object={bulbs} />
      <primitive object={baubles} />
      <primitive object={presents} />
      <Box size={[0.08, 0.5, 0.08]} pos={[0, TOP - 0.55, 0]} color={P.gold} />
      <Collide x={x} z={z} r={2.3} />
    </group>
  )
}
