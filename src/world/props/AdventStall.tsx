import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Cyl, Collide, localToWorld } from './parts'

// Local frame: 2.4 m wide (x) x 1.0 m deep (z); counter and gifts on the +z face, the calendar board stands behind.
const COLS = 6
const ROWS = 4
const DOOR_W = 0.26
const DOOR_H = 0.22
const BOARD_Y = 1.65
const DOOR_COLORS = [P.clay, P.tangerine, P.sageMist, P.beige, P.teaGreen] as const
/** doors that are open with a lamp lit inside (indices into the 24) */
const LIT = [3, 8, 14, 19, 22] as const
const DOOR_GEO = new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.03)
const LIT_GEO = new THREE.BoxGeometry(DOOR_W * 0.6, DOOR_H * 0.6, 0.02)
const doorPos = (i: number): [number, number] => [
  ((i % COLS) - (COLS - 1) / 2) * 0.34,
  BOARD_Y + (ROWS / 2 - 0.5 - Math.floor(i / COLS)) * 0.29,
]
const GIFTS = [
  { x: -0.85, s: 0.26, c: P.tangerine },
  { x: -0.5, s: 0.2, c: P.sageMist },
  { x: 0.45, s: 0.24, c: P.clay },
  { x: 0.82, s: 0.2, c: P.beige },
] as const
const SPOOLS = [
  { x: -0.15, c: P.tangerine },
  { x: 0.05, c: P.sageMist },
  { x: 0.25, c: P.clayLight },
] as const

/** Advent-calendar and gift-wrap stall: a board of 24 little doors (a few open and glowing), ribbon spools and wrapped gifts. */
export function AdventStall() {
  const { x, z, rotY } = LAYOUT.adventStall
  const doorsRef = useRef<THREE.InstancedMesh>(null)
  const litRef = useRef<THREE.InstancedMesh>(null)
  const doorMat = useMemo(() => pencil(P.snow, { kind: 'paper' }), [])
  const litMat = useMemo(() => glow(P.warmLight, 2.2), [])
  useLayoutEffect(() => {
    const doors = doorsRef.current
    const lit = litRef.current
    if (!doors || !lit) return
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    for (let i = 0; i < COLS * ROWS; i++) {
      const [px, py] = doorPos(i)
      doors.setMatrixAt(i, m.makeTranslation(px, py, -0.45))
      doors.setColorAt(i, c.set(DOOR_COLORS[i % DOOR_COLORS.length] ?? P.clay))
    }
    LIT.forEach((d, k) => {
      const [px, py] = doorPos(d)
      lit.setMatrixAt(k, m.makeTranslation(px, py, -0.43))
    })
    doors.instanceMatrix.needsUpdate = true
    if (doors.instanceColor) doors.instanceColor.needsUpdate = true
    lit.instanceMatrix.needsUpdate = true
  }, [])
  const [c1x, c1z] = localToWorld(x, z, rotY, -0.7, -0.1)
  const [c2x, c2z] = localToWorld(x, z, rotY, 0.7, -0.1)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* counter */}
      <Box size={[2.2, 0.8, 0.6]} pos={[0, 0.4, 0.2]} color={P.wood} receive />
      <Box size={[2.3, 0.06, 0.7]} pos={[0, 0.83, 0.2]} color={P.kraft} receive />
      {/* calendar board on two posts */}
      {[-1.15, 1.15].map((px) => (
        <Box key={px} size={[0.08, 2.3, 0.08]} pos={[px, 1.15, -0.5]} color={P.woodDark} />
      ))}
      <Box size={[2.3, 1.3, 0.06]} pos={[0, BOARD_Y, -0.52]} color={P.woodDark} receive />
      <instancedMesh ref={doorsRef} args={[DOOR_GEO, doorMat, COLS * ROWS]} />
      <instancedMesh ref={litRef} args={[LIT_GEO, litMat, LIT.length]} />
      {/* little roof */}
      <Box size={[2.6, 0.06, 1.0]} pos={[0, 2.38, -0.1]} rot={[0.12, 0, 0]} color={P.tangerine} kind="paper" />
      <Box size={[2.58, 0.1, 0.04]} pos={[0, 2.26, 0.38]} color={P.beige} kind="paper" />
      {/* ribbon spools on the counter */}
      {SPOOLS.map((s) => (
        <group key={s.x}>
          <Cyl r={0.09} h={0.1} pos={[s.x, 0.91, 0.1]} rot={[Math.PI / 2, 0, 0]} color={s.c} seg={10} />
          <Cyl r={0.025} h={0.12} pos={[s.x, 0.91, 0.1]} rot={[Math.PI / 2, 0, 0]} color={P.iron} seg={6} />
        </group>
      ))}
      {/* wrapped gifts */}
      {GIFTS.map((g) => (
        <group key={g.x} position={[g.x, 0.86 + g.s / 2, 0.3]}>
          <Box size={[g.s, g.s, g.s]} pos={[0, 0, 0]} color={g.c} />
          <Box size={[g.s + 0.012, g.s + 0.012, 0.04]} pos={[0, 0, 0]} color={P.gold} />
          <Box size={[0.04, g.s + 0.012, g.s + 0.012]} pos={[0, 0, 0]} color={P.gold} />
        </group>
      ))}
      <Collide x={c1x} z={c1z} r={0.6} />
      <Collide x={c2x} z={c2z} r={0.6} />
    </group>
  )
}
