import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { coneRadiusAt, faceted, instanced, rng, spiral, xf, type Tier } from '../scenery/util'
import { useFlicker } from '../scenery/flicker'
import { Box, Collide, Cyl, starGeometry } from './parts'

// The Old Town Square's Christmas tree: a slim ~12 m spruce on a round wooden base, strung with warm bulbs, red-and-gold
// baubles and wooden stars, with a gold star on top. Local frame: the tree's foot at the origin.
const TIERS: readonly Tier[] = [
  { y: 1.0, h: 3.8, r: 3.0 },
  { y: 3.0, h: 3.4, r: 2.5 },
  { y: 4.9, h: 3.0, r: 2.05 },
  { y: 6.6, h: 2.7, r: 1.65 },
  { y: 8.1, h: 2.4, r: 1.25 },
  { y: 9.4, h: 2.1, r: 0.9 },
  { y: 10.5, h: 1.6, r: 0.55 },
]
const TOP = 12.2
const radiusAt = (y: number) => coneRadiusAt(TIERS, y)
const BAUBLE_COLS = [P.clay, P.gold, P.cream, P.tangerine, P.goldLight, P.red]

/** The square's tree (Vienna's park tree is the same spruce, `scale`d down): faceted spruce tiers, a spiral of warm bulbs, baubles, a glowing star and a ring of presents. */
export function PragueTree({ at = LAYOUT.prague.tree, scale = 1 }: { at?: { x: number; z: number }; scale?: number }) {
  const { x, z } = at
  const tierGeos = useMemo(() => TIERS.map((t, i) => faceted(new THREE.ConeGeometry(t.r, t.h, 8, 1, false), 0.2, 410 + i)), [])
  const starGeo = useMemo(() => starGeometry(0.7, 0.32, 0.16), [])
  const { bulbs, baubles, presents } = useMemo(() => {
    const r = rng(1313)
    const bm: THREE.Matrix4[] = []
    const bc: string[] = []
    for (let i = 0; i < 110; i++) {
      const y = 1.5 + r() * 9.8
      const a = r() * Math.PI * 2
      const rad = radiusAt(y) + 0.06
      if (rad < 0.2) continue
      bm.push(xf(Math.cos(a) * rad, y, Math.sin(a) * rad, { s: 0.8 + r() * 0.5 }))
      bc.push(BAUBLE_COLS[Math.floor(r() * BAUBLE_COLS.length)] ?? P.gold)
    }
    const pm: THREE.Matrix4[] = []
    const pc: string[] = []
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.5
      const d = 1.3 + r() * 0.35
      const s = 0.32 + r() * 0.25
      pm.push(xf(Math.cos(a) * d, 0.4 + s / 2, Math.sin(a) * d, { ry: r() * Math.PI, sx: s, sy: s, sz: s * (0.8 + r() * 0.4) }))
      pc.push([P.clay, P.teal, P.gold, P.cream, P.tangerine][i % 5] ?? P.clay)
    }
    return {
      bulbs: instanced(new THREE.SphereGeometry(0.08, 6, 4), glow(P.warmLight, 3), spiral(300, 1.3, 11.4, 18, radiusAt, 0.07, 3)),
      baubles: instanced(new THREE.SphereGeometry(0.16, 8, 6), pencil(P.white), bm, bc),
      presents: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.white), pm, pc, true),
    }
  }, [])
  useFlicker(useMemo(() => [bulbs], [bulbs]), 0.16, 2.8)

  return (
    <group position={[x, 0, z]} scale={scale}>
      <Cyl r={1.75} h={0.4} pos={[0, 0.2, 0]} color={P.woodDark} seg={18} receive />
      <Cyl r={1.85} h={0.08} pos={[0, 0.42, 0]} color={P.wood} seg={18} />
      <Cyl r={1.55} h={0.04} pos={[0, 0.48, 0]} color={P.snow} seg={18} />
      <Cyl r={0.3} h={1.2} pos={[0, 0.9, 0]} color={P.woodDark} seg={8} />
      {TIERS.map((t, i) => (
        <mesh key={i} geometry={tierGeos[i]} material={pencil(i % 2 === 0 ? P.pine : P.pineLight, { kind: 'foliage' })} position={[0, t.y + t.h / 2, 0]} castShadow receiveShadow />
      ))}
      <mesh geometry={starGeo} material={glow(P.goldLight, 2.8)} position={[0, TOP - 0.1, 0]} rotation={[0, Math.PI / 4, 0]} />
      <primitive object={bulbs} />
      <primitive object={baubles} />
      <primitive object={presents} />
      <Box size={[0.08, 0.45, 0.08]} pos={[0, TOP - 0.5, 0]} color={P.gold} />
      <Collide x={x} z={z} r={1.9 * scale} />
    </group>
  )
}
