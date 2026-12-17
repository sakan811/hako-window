import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, Dots, boxGeo, localToWorld } from './parts'
import type { V3 } from './parts'
import { Shimenawa } from './Shimenawa'

// Local frame: the stall is 3 m wide (x) and 1.6 m deep (z), the counter faces +z.
// New Year (Oshogatsu) stall: tall hagoita battledore paddles with padded-cloth oshie figures along the back, shimekazari
// straw ropes over the front beam and little kadomatsu pine-and-bamboo arrangements on the counter.
// (It keeps the layout key `kumadeStall` from the year-end rake stall it replaced.)
const POST_H = 2.5

type Hagoita = { x: number; y: number; z: number }
// five paddles on the back shelf, alternating heights for a lively silhouette
const HAGOITA: Hagoita[] = [-1.1, -0.55, 0, 0.55, 1.1].map((x, i) => ({ x, y: 1.72 + (i % 2 ? -0.1 : 0.08), z: -0.55 }))
const KADOMATSU_XS = [-1.05, 0, 1.05]

/** Several copies of one box: a single instancedMesh with a pencil material. */
function Boxes({ size, items, color, kind }: { size: V3; items: V3[]; color: string; kind?: 'paper' }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    items.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, y, z)))
    mesh.instanceMatrix.needsUpdate = true
  }, [items])
  return <instancedMesh ref={ref} args={[boxGeo(size), pencil(color, kind ? { kind } : undefined), items.length]} castShadow />
}

const BOARDS: V3[] = HAGOITA.map((h) => [h.x, h.y, h.z])
const BORDERS: V3[] = HAGOITA.map((h) => [h.x, h.y, h.z - 0.015])
const HANDLES: V3[] = HAGOITA.map((h) => [h.x, (h.y - 0.39 + 0.5) / 2, h.z])
const KIMONO_A: V3[] = HAGOITA.filter((_, i) => i % 2 === 0).map((h) => [h.x, h.y - 0.12, h.z + 0.05])
const KIMONO_B: V3[] = HAGOITA.filter((_, i) => i % 2 === 1).map((h) => [h.x, h.y - 0.12, h.z + 0.05])
const OBI: V3[] = HAGOITA.map((h) => [h.x, h.y - 0.2, h.z + 0.08])
const FACES: V3[] = HAGOITA.map((h) => [h.x, h.y + 0.16, h.z + 0.07])
const HAIR: V3[] = HAGOITA.map((h) => [h.x, h.y + 0.22, h.z + 0.06])
const SHUTTLECOCKS: V3[] = [-1.0, -0.2, 0.7].map((x) => [x, 1.0, 0.5])

/** Hagoita and shimekazari stall: a timber frame hung with decorated paddles and straw ropes, kadomatsu on the counter. */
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
      {/* back frame: posts, cross beam and a clay cloth backdrop behind the paddles */}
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
      {/* a low back shelf the tall paddles stand on */}
      <Box size={[2.8, 0.5, 0.4]} pos={[0, 0.25, -0.5]} color={P.wood} />

      {/* hagoita: handle, gold-edged clay board, tangerine / sage kimono, red obi, beige face, dark hair (all instanced) */}
      <Boxes size={[0.06, 0.9, 0.05]} items={HANDLES} color={P.woodDark} />
      <Boxes size={[0.46, 0.8, 0.03]} items={BORDERS} color={P.gold} />
      <Boxes size={[0.4, 0.74, 0.04]} items={BOARDS} color={P.clay} kind="paper" />
      <Boxes size={[0.3, 0.34, 0.04]} items={KIMONO_A} color={P.tangerine} kind="paper" />
      <Boxes size={[0.3, 0.34, 0.04]} items={KIMONO_B} color={P.sageMist} kind="paper" />
      <Boxes size={[0.32, 0.07, 0.05]} items={OBI} color={P.gold} />
      <Dots points={FACES} material={pencil(P.beige)} radius={0.075} />
      <Dots points={HAIR} material={pencil(P.iron)} radius={0.085} />
      {/* hane shuttlecocks on the counter: a cherry-bead head with a few cream feathers */}
      <Dots points={SHUTTLECOCKS} material={pencil(P.red)} radius={0.05} />
      {SHUTTLECOCKS.map(([sx, sy, sz]) => (
        <Cyl key={sx} r={0.05} h={0.12} pos={[sx, sy + 0.1, sz]} color={P.cream} seg={6} />
      ))}

      {/* kadomatsu for sale: straw-wrapped bamboo of three heights with pine sprigs and a plum-red tie */}
      {KADOMATSU_XS.map((kx) => (
        <group key={kx} position={[kx, 0.91, 0.5]}>
          <Cyl r={0.17} h={0.22} pos={[0, 0.11, 0]} color={P.kraft} seg={10} />
          <Cyl r={0.175} h={0.04} pos={[0, 0.12, 0]} color={P.clay} seg={10} />
          {[
            [0, 0.62, 0],
            [-0.08, 0.44, 0.03],
            [0.08, 0.34, -0.02],
          ].map(([bx, bh, bz], i) => (
            <Cyl key={i} r={0.045} h={bh as number} pos={[bx as number, 0.2 + (bh as number) / 2, bz as number]} color={P.bamboo} seg={6} />
          ))}
          <Dots points={[[0, 0.28, 0.12], [-0.14, 0.26, 0], [0.14, 0.26, 0], [0, 0.3, -0.12]]} material={pencil(P.pine, { kind: 'foliage' })} radius={0.09} />
        </group>
      ))}

      {/* straw shimekazari rope with shide and a bitter orange across the front, over the lanterns */}
      <Shimenawa x0={-1.3} x1={1.3} y={POST_H - 0.28} z={0.84} sag={0.28} />
      {/* paper lanterns hanging from the front beam, outer pair */}
      {[-1.05, 1.05].map((lx) => (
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
