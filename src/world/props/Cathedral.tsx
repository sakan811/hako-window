import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { InteriorDoor } from './InteriorDoor'
import { StrasbourgCathedralAnnex, StrasbourgCathedralRoom } from './StrasbourgCathedralRoom'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Swept } from '../scenery/Swept'

// Notre-Dame de Strasbourg in miniature. Local frame: centre of the footprint on the ground, front (the rose window facade)
// on +z. Two towers flank the facade; only the west one (local -x) carries on up into the single tall spire, so the
// silhouette is lopsided like the real thing. Pink sandstone = P.clayLight with P.clay trim.
const W = LAYOUT.strasbourg.cathedral.width
const D = LAYOUT.strasbourg.cathedral.depth
const FRONT = D / 2
const TOWER_W = 3.4
const TOWER_X = W / 2 - TOWER_W / 2
const PLATFORM_Y = 13.5 // top of both towers; the south one stops here
const FACADE_H = 12.6
const NAVE_W = 8.4
const NAVE_H = 9.4
const NAVE_ROOF = 3.3

// tapered octagonal stages of the spire: [yBottom, height, radiusBottom, radiusTop]
const STAGES: ReadonlyArray<readonly [number, number, number, number]> = [
  [PLATFORM_Y, 3.5, 1.45, 1.3], // belfry
  [PLATFORM_Y + 3.5, 2.1, 1.1, 0.8],
  [PLATFORM_Y + 5.6, 2.5, 0.75, 0.42],
  [PLATFORM_Y + 8.1, 3.4, 0.3, 0.0], // needle: tip at y 25.0
]
const TIP_Y = PLATFORM_Y + 11.5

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

const BUTTRESS_ZS = [-3.2, -1.0, 1.2]

/** The cathedral and the spire. Enterable rabbit hole: from outside a closed pink sandstone cathedral, inside the nave and organ annex. */
export function StrasbourgCathedral() {
  const { x, z, rotY } = LAYOUT.strasbourg.cathedral
  const stage = useMemo(
    () =>
      STAGES.map(([y, h, rb, rt]) => ({ y, h, geo: new THREE.CylinderGeometry(rt, rb, h, 8) })),
    [],
  )
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    // the whole footprint in overlapping rows (the front is the only side people reach; the back is the fence), so no pocket is left inside
    for (const lz of [FRONT - 0.9, 1.4, -0.9, -3.2]) for (let i = 0; i < 5; i++) pts.push([-W / 2 + 0.7 + (i * (W - 1.4)) / 4, lz])
    return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  }, [x, z, rotY])
  const here = useRabbit((s) => s.inside === 'strasbourgCathedral')
  useEffect(() => registerFootprint('strasbourgCathedral', x, z, rotY, W, D), [x, z, rotY])

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'strasbourgCathedral', ...RIGID }}>
      <InteriorDoor id="strasbourgCathedral" W={W} D={D} H={16} />
      {here && (
        <Swept>
          <StrasbourgCathedralRoom />
          <StrasbourgCathedralAnnex />
        </Swept>
      )}
      <group visible={!here} userData={RIGID}>
      {/* plinth */}
      <Box size={[W + 0.8, 0.5, D + 0.6]} pos={[0, 0.25, 0]} color={P.stoneShade} receive />

      {/* nave and its roof */}
      <Box size={[NAVE_W, NAVE_H, D - 1.4]} pos={[0, NAVE_H / 2 + 0.2, -0.8]} color={P.clayLight} receive />
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[SLOPE_LEN, 0.2, D - 1.2]} pos={[s * (NAVE_W / 4 + 0.05), 0.2 + NAVE_H + NAVE_ROOF / 2 + 0.1, -0.8]} rot={[0, 0, -s * SLOPE]} color={P.roofBlue} />
          <Box size={[1.7, 0.08, D - 1.4]} pos={[s * (NAVE_W / 4 + 0.1), 0.2 + NAVE_H + NAVE_ROOF * 0.7, -0.8]} rot={[0, 0, -s * SLOPE]} color={P.snow} />
          {/* flying buttresses and lancet windows down the nave sides */}
          {BUTTRESS_ZS.map((bz) => (
            <group key={bz}>
              <Box size={[0.5, NAVE_H - 1.2, 0.5]} pos={[s * (NAVE_W / 2 + 0.25), (NAVE_H - 1.2) / 2 + 0.2, bz]} color={P.clay} />
              <Box size={[0.3, 0.3, 0.3]} pos={[s * (NAVE_W / 2 + 0.25), NAVE_H - 0.8, bz]} color={P.stone} />
              <Box size={[0.1, 2.6, 0.5]} pos={[s * (NAVE_W / 2 + 0.03), 4.8, bz - 1.1]} color={P.warmLight} lit={1.5} />
            </group>
          ))}
        </group>
      ))}
      <Box size={[0.2, 0.2, D - 1.4]} pos={[0, 0.2 + NAVE_H + NAVE_ROOF + 0.12, -0.8]} color={P.roof} />

      {/* facade screen with pointed gable, trim bands, three portals and the rose window */}
      <Box size={[W - 2 * TOWER_W, FACADE_H, 1.4]} pos={[0, FACADE_H / 2 + 0.2, FRONT - 0.7]} color={P.clayLight} receive />
      <mesh geometry={GABLE} material={pencil(P.clayLight)} position={[0, FACADE_H + 0.2, FRONT - 0.7]} scale={[W - 2 * TOWER_W + 0.6, 2.6, 1.4]} castShadow />
      {[3.6, 7.4, 11.4].map((y) => (
        <Box key={y} size={[W + 0.1, 0.22, 1.5]} pos={[0, y, FRONT - 0.7]} color={P.clay} />
      ))}
      {[-1, 0, 1].map((i) => (
        <group key={i}>
          <Box size={[i === 0 ? 1.7 : 1.1, i === 0 ? 3.1 : 2.4, 0.2]} pos={[i * TOWER_X * 0.88, i === 0 ? 1.75 : 1.4, FRONT + 0.04]} color={P.woodDark} />
          <mesh geometry={GABLE} material={pencil(P.stone)} position={[i * TOWER_X * 0.88, i === 0 ? 3.3 : 2.6, FRONT + 0.1]} scale={[i === 0 ? 2.1 : 1.5, i === 0 ? 1.4 : 1.0, 0.16]} castShadow />
        </group>
      ))}
      {/* rose window: stone ring, glowing glass, spokes */}
      <Cyl r={1.85} h={0.16} pos={[0, 8.7, FRONT + 0.06]} rot={[Math.PI / 2, 0, 0]} color={P.stone} seg={20} />
      <Cyl r={1.55} h={0.1} pos={[0, 8.7, FRONT + 0.12]} rot={[Math.PI / 2, 0, 0]} color={P.warmLight} lit={1.6} seg={20} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} size={[3.1, 0.1, 0.06]} pos={[0, 8.7, FRONT + 0.19]} rot={[0, 0, (i * Math.PI) / 4]} color={P.stone} />
      ))}
      <Cyl r={0.4} h={0.1} pos={[0, 8.7, FRONT + 0.2]} rot={[Math.PI / 2, 0, 0]} color={P.stone} seg={12} />
      {/* statue niches along the facade */}
      {[-3.2, -1.2, 1.2, 3.2].map((nx) => (
        <Box key={nx} size={[0.5, 0.9, 0.12]} pos={[nx, 5.4, FRONT + 0.05]} color={P.clayDeep} />
      ))}

      {/* towers: lancets, bands, parapet on the south one */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * TOWER_X, 0, FRONT - TOWER_W / 2]}>
          <Box size={[TOWER_W, PLATFORM_Y, TOWER_W]} pos={[0, PLATFORM_Y / 2 + 0.2, 0]} color={P.clayLight} receive />
          {[4.2, 8.4, 12.2].map((y) => (
            <Box key={y} size={[TOWER_W + 0.14, 0.2, TOWER_W + 0.14]} pos={[0, y, 0]} color={P.clay} />
          ))}
          {[5.8, 10.2].map((y) => (
            <group key={y}>
              <Box size={[0.5, 2.0, 0.1]} pos={[-0.55, y, TOWER_W / 2 + 0.03]} color={P.warmLight} lit={1.5} />
              <Box size={[0.5, 2.0, 0.1]} pos={[0.55, y, TOWER_W / 2 + 0.03]} color={P.warmLight} lit={1.5} />
              <Box size={[0.1, 2.0, 0.5]} pos={[s * (TOWER_W / 2 + 0.03), y, 0]} color={P.warmLight} lit={1.3} />
            </group>
          ))}
          {/* corner pinnacles */}
          {[-1, 1].flatMap((cx) => [-1, 1].map((cz) => (
            <group key={`${cx}${cz}`}>
              <Box size={[0.3, 1.0, 0.3]} pos={[cx * (TOWER_W / 2 - 0.1), PLATFORM_Y + 0.7, cz * (TOWER_W / 2 - 0.1)]} color={P.clay} />
              <Cyl r={0.12} h={0.5} pos={[cx * (TOWER_W / 2 - 0.1), PLATFORM_Y + 1.45, cz * (TOWER_W / 2 - 0.1)]} color={P.stone} seg={6} />
            </group>
          )))}
          {s === 1 && (
            <>
              <Box size={[TOWER_W - 0.4, 0.12, TOWER_W - 0.4]} pos={[0, PLATFORM_Y + 0.26, 0]} color={P.stoneShade} />
              <Box size={[TOWER_W - 0.9, 0.5, TOWER_W - 0.9]} pos={[0, PLATFORM_Y + 0.55, 0]} color={P.snow} />
            </>
          )}
          {/* the west tower goes on up: octagonal belfry, then the stepped spire to the needle */}
          {s === -1 &&
            stage.map((st, i) => (
              <mesh key={i} geometry={st.geo} material={pencil(i === 0 ? P.clayLight : i === 3 ? P.clay : P.clayLight)} position={[0, st.y + st.h / 2 + 0.2, 0]} castShadow />
            ))}
          {s === -1 &&
            [0, 1, 2, 3].map((i) => (
              <Box key={i} size={[0.22, 1.9, 0.16]} pos={[Math.sin((i * Math.PI) / 2) * 1.3, PLATFORM_Y + 1.9, Math.cos((i * Math.PI) / 2) * 1.3]} rot={[0, (i * Math.PI) / 2, 0]} color={P.warmLight} lit={1.6} />
            ))}
          {/* the cross on the tip */}
          {s === -1 && (
            <>
              <Box size={[0.06, 0.6, 0.06]} pos={[0, TIP_Y + 0.5, 0]} color={P.gold} />
              <Box size={[0.3, 0.06, 0.06]} pos={[0, TIP_Y + 0.62, 0]} color={P.gold} />
            </>
          )}
        </group>
      ))}

      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.45} />
      ))}
    </group>
  )
}
