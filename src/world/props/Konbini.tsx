import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, boxGeo, localToWorld } from './parts'
import type { V3 } from './parts'

// Konbini-local frame: 7 m wide (x) x 4.5 m deep (z), glowing shop front at +z, floor at y = 0.
const SHELF_YS = [0.7, 1.3, 1.9] as const
const STOCK_COLORS = [P.red, P.coatBlue, P.bamboo, P.carrot, P.cream, P.teal, P.gold, P.pink] as const
const SIGN_STRIPES = [
  { y: 2.72, c: P.bamboo },
  { y: 2.98, c: P.carrot },
  { y: 3.24, c: P.coatBlue },
] as const

interface Item {
  p: V3
  s: V3
  c: string
}

// Rows of small goods on the three shelves, visible through the glowing window.
const SHELF_ITEMS: Item[] = SHELF_YS.flatMap((sy, row) =>
  Array.from({ length: 13 }, (_, i): Item | null => {
    if ((i + row * 2) % 5 === 0) return null
    const h = 0.16 + ((i + row) % 3) * 0.05
    const w = 0.24 + ((i * 3 + row) % 3) * 0.03
    return {
      p: [-2.9 + i * 0.48, sy + 0.02 + h / 2, 2.3],
      s: [w, h, 0.12],
      c: STOCK_COLORS[(i * 3 + row) % STOCK_COLORS.length] ?? P.cream,
    }
  }).filter((it): it is Item => it !== null),
)
const STOCK_GROUPS = STOCK_COLORS.map((c) => ({ c, items: SHELF_ITEMS.filter((it) => it.c === c) }))

/** Goods of one colour as a single instancedMesh of unit boxes, scaled per item. */
function BoxSet({ boxes, color }: { boxes: Item[]; color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const p = new THREE.Vector3()
    const s = new THREE.Vector3()
    boxes.forEach((b, i) => {
      m.compose(p.set(...b.p), q, s.set(...b.s))
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [boxes])
  return <instancedMesh ref={ref} args={[boxGeo([1, 1, 1]), pencil(color), boxes.length]} />
}

/** Convenience store from LAYOUT.konbini: glowing window, sign band, double sliding door, outside clutter. */
export function Konbini() {
  const { x, z, rotY } = LAYOUT.konbini
  const colliders = [
    ...[-2.4, -0.8, 0.8, 2.4].flatMap((lx) => [
      { at: localToWorld(x, z, rotY, lx, -1.0), r: 1.2 },
      { at: localToWorld(x, z, rotY, lx, 1.15), r: 1.15 },
    ]),
    // outside bench, bin and crates on the +z apron
    { at: localToWorld(x, z, rotY, -2.0, 3.1), r: 0.55 },
    { at: localToWorld(x, z, rotY, 2.2, 2.9), r: 0.35 },
    { at: localToWorld(x, z, rotY, 3.4, 3.2), r: 0.65 },
  ]
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[7.0, 0.12, 4.5]} pos={[0, 0.06, 0]} color={P.stone} receive />

      {/* walls */}
      <Box size={[7.0, 3.6, 0.15]} pos={[0, 1.8, -2.2]} color={P.stone} />
      <Box size={[0.15, 3.6, 4.5]} pos={[-3.42, 1.8, 0]} color={P.stone} />
      <Box size={[0.15, 3.6, 4.5]} pos={[3.42, 1.8, 0]} color={P.stone} />

      {/* bright window with shelf rows and goods in front of the glow */}
      <Box size={[6.4, 2.3, 0.05]} pos={[0, 1.27, 2.2]} color={P.coolLight} lit={1.8} />
      {[-3.2, 3.2].map((px) => (
        <Box key={px} size={[0.12, 2.42, 0.14]} pos={[px, 1.27, 2.25]} color={P.iron} />
      ))}
      {SHELF_YS.map((sy) => (
        <Box key={sy} size={[6.4, 0.05, 0.1]} pos={[0, sy, 2.26]} color={P.woodDark} />
      ))}
      {STOCK_GROUPS.map(({ c, items }) => (
        <BoxSet key={c} boxes={items} color={c} />
      ))}

      {/* double glass sliding door in the middle */}
      {[-0.66, 0.66].map((dx) => (
        <group key={dx}>
          <Box size={[1.3, 2.3, 0.1]} pos={[dx, 1.27, 2.28]} color={P.iron} />
          <Box size={[1.1, 2.0, 0.04]} pos={[dx, 1.27, 2.34]} color={P.coolLight} lit={1.2} />
        </group>
      ))}

      {/* sign band across the top with three glowing stripes */}
      <Box size={[7.0, 1.1, 0.15]} pos={[0, 3.05, 2.25]} color={P.cream} />
      {SIGN_STRIPES.map((s) => (
        <Box key={s.y} size={[6.9, 0.14, 0.04]} pos={[0, s.y, 2.33]} color={s.c} lit={1.5} />
      ))}

      {/* flat roof with snow */}
      <Box size={[7.2, 0.18, 4.7]} pos={[0, 3.69, 0]} color={P.roof} />
      <Box size={[7.1, 0.06, 4.6]} pos={[0, 3.81, 0]} color={P.snow} />

      {/* outside: doormat, bench, bin and a stack of snowy crates */}
      <Box size={[1.5, 0.02, 0.8]} pos={[0, 0.01, 2.9]} color={P.cocoa} />
      <Box size={[1.6, 0.08, 0.4]} pos={[-2.0, 0.45, 3.1]} color={P.wood} receive />
      <Box size={[1.5, 0.03, 0.36]} pos={[-2.0, 0.5, 3.1]} color={P.snow} />
      {[-2.6, -1.4].map((bx) => (
        <Box key={bx} size={[0.08, 0.45, 0.4]} pos={[bx, 0.22, 3.1]} color={P.woodDark} />
      ))}
      <Cyl r={0.25} h={0.8} pos={[2.2, 0.4, 2.9]} color={P.teal} seg={10} />
      <Cyl r={0.27} h={0.06} pos={[2.2, 0.83, 2.9]} color={P.iron} seg={10} />
      <Box size={[0.7, 0.5, 0.7]} pos={[3.0, 0.25, 3.2]} color={P.wood} />
      <Box size={[0.62, 0.45, 0.62]} pos={[3.0, 0.72, 3.2]} color={P.woodDark} />
      <Box size={[0.66, 0.04, 0.66]} pos={[3.0, 0.97, 3.2]} color={P.snow} />
      <Box size={[0.7, 0.5, 0.7]} pos={[3.8, 0.25, 3.2]} color={P.woodDark} />

      {colliders.map(({ at: [cx, cz], r }, i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </group>
  )
}
