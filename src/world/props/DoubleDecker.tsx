import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// Bus-local frame: long axis along x (front of the bus at +x), the serving hatch faces +z.
const L = 9
const W = 2.5
const BODY_Y = 0.55 // underside of the body
const DECK_H = 1.45
const WIN_XS = [-3.4, -1.7, 0, 1.7, 3.4]
const ROOF_BULBS: V3[] = Array.from({ length: 18 }, (_, i) => [-4.4 + i * 0.52, 4.07, 1.22] as V3)
const STRIPES = 8

const UPPER_Y = BODY_Y + DECK_H + 0.12 // underside of the upper deck
// Little roof tree: a cone centred on (TREE_X, TREE_CY, 0), 1.2 m tall, base radius 0.6.
const TREE_X = -3
const TREE_CY = UPPER_Y + 2.1
const TREE_H = 1.2
const TREE_BASE_R = 0.6
const FAIRY_COUNT = 7
/** Fairy lights spiralling up the cone surface, a touch outside it (group-local space). */
const FAIRY_BULBS: V3[] = Array.from({ length: FAIRY_COUNT }, (_, i) => {
  const v = -0.45 + (i / (FAIRY_COUNT - 1)) * 0.85 // height on the cone, relative to its centre
  const r = (TREE_BASE_R * (TREE_H / 2 - v)) / TREE_H + 0.05 // cone radius at v, plus a bulb offset
  const a = i * 2.3
  return [TREE_X + r * Math.cos(a), TREE_CY + v, r * Math.sin(a)] as V3
})
const STAR_Y = TREE_CY + TREE_H / 2 + 0.08

/** Red double-decker bus parked as a hot-drinks café: serving hatch and striped awning on the +z side. */
export function DoubleDecker() {
  const { x, z, rotY } = LAYOUT.doubleDecker
  const upperY = UPPER_Y
  const treeGeo = useMemo(() => new THREE.ConeGeometry(TREE_BASE_R, TREE_H, 7), [])
  const starGeo = useMemo(() => new THREE.OctahedronGeometry(0.11, 0).scale(1, 1.4, 1), [])
  const starMat = glow(P.gold, 2.8)

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* chassis and wheels */}
      <Box size={[L - 0.2, 0.3, W - 0.2]} pos={[0, 0.5, 0]} color={P.iron} />
      {[-2.9, 2.9].flatMap((wx) =>
        [-1, 1].map((s) => (
          <Cyl key={`${wx}${s}`} r={0.48} h={0.3} pos={[wx, 0.48, s * (W / 2 - 0.05)]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={12} />
        )),
      )}

      {/* lower and upper decks, cream band between */}
      <Box size={[L, DECK_H, W]} pos={[0, BODY_Y + DECK_H / 2, 0]} color={P.red} />
      <Box size={[L + 0.04, 0.12, W + 0.04]} pos={[0, BODY_Y + DECK_H + 0.06, 0]} color={P.cream} />
      <Box size={[L, 1.2, W]} pos={[0, upperY + 0.6, 0]} color={P.red} />
      <Box size={[L + 0.1, 0.14, W + 0.1]} pos={[0, upperY + 1.27, 0]} color={P.redDeep} />
      <Box size={[L - 0.5, 0.09, W - 0.4]} pos={[0, upperY + 1.38, 0]} color={P.snow} />

      {/* upper-deck windows, both sides and front */}
      {[-1, 1].flatMap((s) =>
        WIN_XS.map((wx) => (
          <Box key={`u${s}${wx}`} size={[1.3, 0.62, 0.04]} pos={[wx, upperY + 0.62, s * (W / 2 + 0.01)]} color={P.warmLight} lit={1.5} />
        )),
      )}
      <Box size={[0.04, 0.7, 1.9]} pos={[L / 2 + 0.01, upperY + 0.62, 0]} color={P.warmLight} lit={1.4} />
      <Box size={[0.04, 0.26, 1.2]} pos={[L / 2 + 0.01, upperY + 1.02, 0]} color={P.gold} lit={2.2} />

      {/* back (-z) side: ordinary lower windows. Front (+z): the open serving hatch */}
      {WIN_XS.map((wx) => (
        <Box key={`lb${wx}`} size={[1.3, 0.7, 0.04]} pos={[wx, BODY_Y + 0.85, -W / 2 - 0.01]} color={P.warmLight} lit={1.4} />
      ))}
      <Box size={[0.04, 0.8, 1.9]} pos={[L / 2 + 0.01, BODY_Y + 0.8, 0]} color={P.warmLight} lit={1.4} />
      <Box size={[4.6, 0.8, 0.05]} pos={[-0.4, BODY_Y + 0.85, W / 2 + 0.01]} color={P.warmLight} lit={1.7} />
      {[-3.4, 3.4].map((wx) => (
        <Box key={`lf${wx}`} size={[1.1, 0.7, 0.04]} pos={[wx, BODY_Y + 0.85, W / 2 + 0.01]} color={P.warmLight} lit={1.4} />
      ))}
      <Box size={[4.8, 0.08, 0.55]} pos={[-0.4, BODY_Y + 0.42, W / 2 + 0.28]} color={P.wood} />

      {/* striped awning over the hatch */}
      {Array.from({ length: STRIPES }, (_, i) => (
        <Box
          key={i}
          size={[0.65, 0.05, 1.0]}
          pos={[-0.4 + (i - (STRIPES - 1) / 2) * 0.65, BODY_Y + 1.48, W / 2 + 0.55]}
          rot={[0.42, 0, 0]}
          color={i % 2 === 0 ? P.redDeep : P.cream}
          kind="paper"
        />
      ))}

      {/* fairy lights along the roof and a little tree on top */}
      <Dots points={ROOF_BULBS} material={glow(P.warmLight, 2.4)} radius={0.05} />
      <Cyl r={0.06} h={0.3} pos={[TREE_X, upperY + 1.6, 0]} color={P.woodDark} seg={6} />
      <mesh geometry={treeGeo} material={pencil(P.pine, { kind: 'foliage' })} position={[TREE_X, TREE_CY, 0]} castShadow />
      <Dots points={FAIRY_BULBS} material={glow(P.warmLight, 2.4)} radius={0.045} />
      <mesh geometry={starGeo} material={starMat} position={[TREE_X, STAR_Y, 0]} />

      {[-3.5, -1.75, 0, 1.75, 3.5].map((lx) => {
        const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
        return <Collide key={lx} x={cx} z={cz} r={1.3} />
      })}
    </group>
  )
}
