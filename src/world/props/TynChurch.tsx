import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, localToWorld } from './parts'

// The Church of Our Lady before Tyn in miniature: a steep stepped gable between two slim Gothic towers, each with an octagonal
// belfry, four corner turrets and a tall dark spire (tips ~23.8 m), and a steep dark roof behind. Local frame: centre of the
// footprint on the ground, front on +z.
const W = LAYOUT.prague.tynChurch.width
const D = LAYOUT.prague.tynChurch.depth
const FRONT = D / 2
const TOWER_X = 3.4
const TOWER_S = 2.7
const SHAFT_TOP = 13
const OCT_H = 4
const SPIRE_H = 6.0
const SPIRE_BASE = SHAFT_TOP + OCT_H
const TIP_Y = SPIRE_BASE + SPIRE_H
const NAVE_W = 6.6
const NAVE_H = 9.2
const NAVE_ROOF = 5.2
const GABLE_W = 4.2
const GABLE_Y = 11.4
const GABLE_H = 5.6

const GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0, 1)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
})()

const SLOPE = Math.atan2(NAVE_ROOF, NAVE_W / 2)
const SLOPE_LEN = Math.hypot(NAVE_W / 2 + 0.3, NAVE_ROOF) + 0.1

/** One of the two towers: a square stone shaft with bands and lit slits, an octagonal belfry, corner turrets and the spire. Tower-local origin on the ground. */
function Tower({ lit }: { lit: boolean }) {
  const octGeo = useMemo(() => new THREE.CylinderGeometry(1.2, 1.3, OCT_H, 8), [])
  const spireGeo = useMemo(() => new THREE.ConeGeometry(1.42, SPIRE_H, 8), [])
  const turretGeo = useMemo(() => new THREE.ConeGeometry(0.34, 1.9, 6), [])
  return (
    <group>
      <Box size={[TOWER_S, SHAFT_TOP - 0.4, TOWER_S]} pos={[0, (SHAFT_TOP + 0.4) / 2, 0]} color={P.stone} receive />
      {[3.4, 7.2, 10.6].map((y) => (
        <Box key={y} size={[TOWER_S + 0.18, 0.2, TOWER_S + 0.18]} pos={[0, y, 0]} color={P.stoneShade} />
      ))}
      {/* tall lancet slits on the front, and a lit belfry arch on every face */}
      <Box size={[0.22, 2.4, 0.06]} pos={[0, 5.4, TOWER_S / 2 + 0.02]} color={P.warmLight} lit={lit ? 1.4 : 0.35} />
      <Box size={[0.22, 2.0, 0.06]} pos={[0, 9.0, TOWER_S / 2 + 0.02]} color={P.warmLight} lit={lit ? 1.4 : 0.35} />
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[0.06, 2.0, 0.22]} pos={[s * (TOWER_S / 2 + 0.02), 9.0, 0]} color={P.warmLight} lit={lit ? 1.2 : 0.35} />
          <Box size={[0.4, 1.3, 0.06]} pos={[s * 0.5, 11.9, TOWER_S / 2 + 0.02]} color={P.warmLight} lit={1.6} />
        </group>
      ))}
      {/* gallery ring, octagonal belfry, spire, finial */}
      <Box size={[TOWER_S + 0.5, 0.25, TOWER_S + 0.5]} pos={[0, SHAFT_TOP + 0.1, 0]} color={P.stoneShade} />
      <mesh geometry={octGeo} material={pencil(P.stone)} position={[0, SHAFT_TOP + OCT_H / 2 + 0.2, 0]} castShadow />
      <mesh geometry={spireGeo} material={pencil(P.iron)} position={[0, SPIRE_BASE + SPIRE_H / 2 + 0.2, 0]} castShadow />
      {[1, -1].flatMap((sx) =>
        [1, -1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * (TOWER_S / 2 - 0.1), 0, sz * (TOWER_S / 2 - 0.1)]}>
            <Cyl r={0.2} h={4.4} pos={[0, SHAFT_TOP + 2.3, 0]} color={P.stone} seg={6} />
            <mesh geometry={turretGeo} material={pencil(P.iron)} position={[0, SHAFT_TOP + 5.2, 0]} castShadow />
          </group>
        )),
      )}
      <Box size={[0.05, 0.9, 0.05]} pos={[0, TIP_Y + 0.65, 0]} color={P.gold} />
      <Box size={[0.4, 0.05, 0.05]} pos={[0, TIP_Y + 0.8, 0]} color={P.gold} />
    </group>
  )
}

/** The Tyn church. A grid of colliders covers its footprint (a closed block, not enterable). */
export function TynChurch() {
  const { x, z, rotY } = LAYOUT.prague.tynChurch
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    for (const lz of [FRONT - 0.9, 0.8, -1.4, -D / 2 + 0.6]) for (let i = 0; i < 5; i++) pts.push([-W / 2 + 0.8 + (i * (W - 1.6)) / 4, lz])
    return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  }, [x, z, rotY])

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[W + 0.6, 0.4, D + 0.5]} pos={[0, 0.2, 0]} color={P.stoneShade} receive />

      {/* nave and its steep dark roof */}
      <Box size={[NAVE_W, NAVE_H, D - 1.7]} pos={[0, NAVE_H / 2 + 0.2, -0.5]} color={P.stone} receive />
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[SLOPE_LEN, 0.2, D - 1.5]} pos={[s * (NAVE_W / 4 + 0.05), 0.2 + NAVE_H + NAVE_ROOF / 2 + 0.1, -0.5]} rot={[0, 0, -s * SLOPE]} color={P.iron} />
          <Box size={[1.8, 0.08, D - 1.7]} pos={[s * (NAVE_W / 4 + 0.15), 0.2 + NAVE_H + NAVE_ROOF * 0.68, -0.5]} rot={[0, 0, -s * SLOPE]} color={P.snow} />
          {/* buttresses and lit lancets down the nave sides */}
          {[-2.4, -0.6, 1.2].map((bz) => (
            <group key={bz}>
              <Box size={[0.4, NAVE_H - 1.4, 0.4]} pos={[s * (NAVE_W / 2 + 0.2), (NAVE_H - 1.4) / 2 + 0.2, bz]} color={P.stoneShade} />
              <Box size={[0.08, 2.8, 0.45]} pos={[s * (NAVE_W / 2 + 0.03), 4.9, bz - 0.9]} color={P.warmLight} lit={1.4} />
            </group>
          ))}
        </group>
      ))}
      <Box size={[0.3, 0.2, D - 1.5]} pos={[0, 0.2 + NAVE_H + NAVE_ROOF + 0.12, -0.5]} color={P.iron} />

      {/* the facade: a wall between the towers, a pointed window, a rose and the stepped gable with its pinnacles */}
      <Box size={[GABLE_W + 0.4, GABLE_Y - 0.2, 1.4]} pos={[0, (GABLE_Y + 0.2) / 2, FRONT - 0.7]} color={P.stone} receive />
      <Box size={[0.9, 3.2, 0.06]} pos={[0, 6.4, FRONT + 0.03]} color={P.warmLight} lit={1.6} />
      <Box size={[0.9, 0.5, 0.06]} pos={[0, 8.2, FRONT + 0.03]} color={P.stoneShade} />
      <Box size={[1.5, 2.2, 0.1]} pos={[0, 2.0, FRONT + 0.05]} color={P.woodDark} />
      <Box size={[1.9, 0.25, 0.3]} pos={[0, 0.7, FRONT + 0.3]} color={P.stoneShade} />
      <mesh geometry={GABLE} material={pencil(P.stone)} position={[0, GABLE_Y, FRONT - 0.7]} scale={[GABLE_W, GABLE_H, 1.4]} castShadow />
      <Cyl r={0.55} h={0.08} pos={[0, GABLE_Y + 1.6, FRONT + 0.03]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} lit={1.8} />
      {[-1.7, -0.85, 0.85, 1.7].map((px, i) => (
        <group key={px}>
          <Box size={[0.3, 0.9 + (i % 2) * 0.3, 0.3]} pos={[px, GABLE_Y + 0.2 + (i === 1 || i === 2 ? 0.9 : 0), FRONT - 0.7]} color={P.stoneShade} />
        </group>
      ))}
      <Box size={[0.07, 0.8, 0.07]} pos={[0, GABLE_Y + GABLE_H + 0.3, FRONT - 0.7]} color={P.gold} />

      {/* the two towers */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * TOWER_X, 0, FRONT - TOWER_S / 2 - 0.1]}>
          <Tower lit={s < 0} />
        </group>
      ))}

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.1} />
      ))}
    </group>
  )
}
