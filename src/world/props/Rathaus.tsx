import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { instanced, xf } from '../scenery/util'
import { InteriorDoor } from './InteriorDoor'
import { RathausAnnex, RathausRoom } from './RathausRoom'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Swept } from '../scenery/Swept'

// The Vienna Rathaus in miniature: a neo-Gothic block of pale stone with a lit arcade along the ground floor, tall pointed windows,
// a steep copper-green roof, two lower towers at the ends and the ~26 m central tower with a clock, a lit belfry, a slim green spire
// and the gilded Rathausmann on top. Local frame: centre of the footprint on the ground, front on +z.
const { width: W, depth: D } = LAYOUT.vienna.rathaus
const FRONT = D / 2
const BASE_H = 0.4
const BLOCK_H = 8.2
const ROOF_RISE = 2.8
const ARCADE_H = 3.3
const SLOPE = Math.atan2(ROOF_RISE, D / 2)
const SLOPE_LEN = Math.hypot(D / 2 + 0.3, ROOF_RISE) + 0.1

type TowerSpec = { x: number; s: number; shaftH: number; upperS: number; upperH: number; spireH: number; spireR: number }
const CENTRE: TowerSpec = { x: 0, s: 3.8, shaftH: 14.0, upperS: 3.0, upperH: 4.0, spireH: 5.4, spireR: 2.0 }
const FLANK_X = 6.1
const FLANKS: TowerSpec[] = [-1, 1].map((k) => ({ x: k * FLANK_X, s: 2.6, shaftH: 10.4, upperS: 2.0, upperH: 3.0, spireH: 4.6, spireR: 1.5 }))
// the towers stand proud of the facade: front faces at +0.5 (centre) and +0.3 (flanks)
const towerZ = (t: TowerSpec) => FRONT + (t === CENTRE ? 0.5 : 0.3) - t.s / 2

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1)
/** pointed arch in XY: unit width, unit height, shoulder at 0.68 of the height; thickness 1 along z */
const UNIT_ARCH = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0.5, 0.66)
  s.quadraticCurveTo(0.42, 0.88, 0, 1)
  s.quadraticCurveTo(-0.42, 0.88, -0.5, 0.66)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
})()
const UNIT_GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0, 1)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
})()
const BALL = new THREE.SphereGeometry(0.2, 10, 8)

// window columns of the two wings between the towers (x of each lit arch)
const ARCH_XS = [-4.15, -2.7, 2.7, 4.15]
const DORMER_XS = [-3.4, 3.4]
// a bay of the block's side faces
const SIDE_ZS = [-1.2, 1.2]

/** One tower: a stone shaft with ledges and slits, a lit belfry on every face, corner pinnacles, a green spire and a gold tip. Tower-local frame. */
function Tower({ t, clock = false }: { t: TowerSpec; clock?: boolean }) {
  const roofGeo = useMemo(() => new THREE.ConeGeometry(t.spireR, t.spireH, 4).rotateY(Math.PI / 4), [t])
  const pinGeo = useMemo(() => new THREE.ConeGeometry(0.28, 1.1, 4).rotateY(Math.PI / 4), [])
  const top = BASE_H + t.shaftH
  const upperBase = top + 0.35
  return (
    <group>
      <Box size={[t.s, t.shaftH, t.s]} pos={[0, BASE_H + t.shaftH / 2, 0]} color={P.stone} receive />
      {[0.4, 0.62, 0.84].map((k) => (
        <Box key={k} size={[t.s + 0.22, 0.18, t.s + 0.22]} pos={[0, BASE_H + t.shaftH * k, 0]} color={P.stoneShade} />
      ))}
      {/* a tall lit slit on every face of the shaft */}
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <Box size={[0.34, 1.9, 0.06]} pos={[0, BASE_H + t.shaftH * 0.5, t.s / 2 + 0.02]} color={P.warmLight} lit={1.3} />
        </group>
      ))}
      {clock && (
        <group position={[0, BASE_H + t.shaftH * 0.74, t.s / 2]}>
          <Cyl r={0.95} h={0.1} pos={[0, 0, 0.05]} rot={[Math.PI / 2, 0, 0]} color={P.gold} seg={24} />
          <Cyl r={0.78} h={0.08} pos={[0, 0, 0.1]} rot={[Math.PI / 2, 0, 0]} color={P.cream} lit={0.9} seg={24} />
          <Box size={[0.07, 0.62, 0.05]} pos={[0, 0.25, 0.17]} color={P.iron} />
          <Box size={[0.05, 0.4, 0.05]} pos={[0.17, 0.0, 0.17]} rot={[0, 0, -1.2]} color={P.iron} />
        </group>
      )}
      {/* belfry stage with a lit pointed opening on every face */}
      <Box size={[t.upperS + 0.5, 0.3, t.upperS + 0.5]} pos={[0, top + 0.1, 0]} color={P.stoneShade} />
      <Box size={[t.upperS, t.upperH, t.upperS]} pos={[0, upperBase + t.upperH / 2, 0]} color={P.beige} />
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <mesh geometry={UNIT_ARCH} material={glow(P.warmLight, 1.7)} position={[0, upperBase + t.upperH * 0.12, t.upperS / 2 + 0.005]} scale={[t.upperS * 0.34, t.upperH * 0.74, 0.04]} />
          <Box size={[t.upperS * 0.46, 0.14, 0.12]} pos={[0, upperBase + t.upperH * 0.9, t.upperS / 2 + 0.03]} color={P.stoneShade} />
        </group>
      ))}
      {/* corner pinnacles on the shaft top */}
      {[1, -1].flatMap((sx) =>
        [1, -1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * (t.s / 2 - 0.1), top + 0.25, sz * (t.s / 2 - 0.1)]}>
            <Cyl r={0.17} h={0.9} pos={[0, 0.4, 0]} color={P.stone} seg={6} />
            <mesh geometry={pinGeo} material={pencil(P.teal)} position={[0, 1.3, 0]} castShadow />
          </group>
        )),
      )}
      <mesh geometry={roofGeo} material={pencil(P.teal)} position={[0, upperBase + t.upperH + t.spireH / 2, 0]} castShadow />
      <Cyl r={0.04} h={0.9} pos={[0, upperBase + t.upperH + t.spireH + 0.35, 0]} color={P.gold} seg={5} />
      <mesh geometry={BALL} material={pencil(P.goldLight)} position={[0, upperBase + t.upperH + t.spireH + 0.55, 0]} castShadow />
    </group>
  )
}

/** The gilded Rathausmann: a little knight with a spear and a pennant on the tip of the central spire. */
function Rathausmann({ y }: { y: number }) {
  return (
    <group position={[0, y, 0]}>
      <Box size={[0.2, 0.46, 0.14]} pos={[0, 0.3, 0]} color={P.gold} />
      <Box size={[0.17, 0.17, 0.17]} pos={[0, 0.66, 0]} color={P.goldLight} />
      <Box size={[0.22, 0.07, 0.2]} pos={[0, 0.78, 0]} color={P.gold} />
      <Box size={[0.04, 1.3, 0.04]} pos={[0.17, 0.75, 0]} color={P.gold} />
      <Box size={[0.3, 0.14, 0.02]} pos={[0.3, 1.3, 0]} color={P.red} />
      <Box size={[0.08, 0.3, 0.08]} pos={[-0.13, 0.28, 0]} color={P.goldLight} rot={[0, 0, 0.3]} />
    </group>
  )
}

/** The Rathaus: neo-Gothic landmark with a rabbit-hole Festsaal and Kaffeehaus foyer annex. Colliders: a grid over the block and one circle at each tower foot. */
export function Rathaus() {
  const { x, z, rotY } = LAYOUT.vienna.rathaus
  const here = useRabbit((s) => s.inside === 'viennaRathaus')
  useEffect(() => registerFootprint('viennaRathaus', x, z, rotY, W, D), [x, z, rotY])
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    const n = 10
    for (const lz of [FRONT - 0.9, 0.2, -D / 2 + 0.7]) for (let i = 0; i < n; i++) pts.push([-W / 2 + 0.8 + (i * (W - 1.6)) / (n - 1), lz])
    return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  }, [x, z, rotY])

  const built = useMemo(() => {
    const pillar: THREE.Matrix4[] = []
    const lintel: THREE.Matrix4[] = []
    const archGlow: THREE.Matrix4[] = []
    const archFrame: THREE.Matrix4[] = []
    const bigGlow: THREE.Matrix4[] = []
    const bigFrame: THREE.Matrix4[] = []
    const sill: THREE.Matrix4[] = []
    const smallPane: THREE.Matrix4[] = []
    const dormer: THREE.Matrix4[] = []
    // ground-floor arcade: a lit pointed arch between pillars (they stand proud), under a stone lintel
    const pillarXs = [-4.9, -3.4, -1.95, 1.95, 3.4, 4.9]
    for (const px of pillarXs) pillar.push(xf(px, BASE_H + ARCADE_H / 2, FRONT + 0.2, { sx: 0.34, sy: ARCADE_H, sz: 0.46 }))
    for (const side of [-1, 1]) lintel.push(xf(side * 3.425, BASE_H + ARCADE_H + 0.1, FRONT + 0.2, { sx: 3.5, sy: 0.22, sz: 0.5 }))
    for (const ax of ARCH_XS) {
      archFrame.push(xf(ax, BASE_H, FRONT + 0.01, { sx: 1.25, sy: 3.1, sz: 0.05 }))
      archGlow.push(xf(ax, BASE_H, FRONT + 0.04, { sx: 0.96, sy: 2.8, sz: 0.05 }))
    }
    // first floor: tall pointed windows over every arch (and on both side faces); second floor: small lit panes
    for (const ax of ARCH_XS) {
      bigFrame.push(xf(ax, BASE_H + ARCADE_H + 0.5, FRONT + 0.01, { sx: 1.2, sy: 2.95, sz: 0.06 }))
      bigGlow.push(xf(ax, BASE_H + ARCADE_H + 0.62, FRONT + 0.05, { sx: 0.9, sy: 2.6, sz: 0.05 }))
      sill.push(xf(ax, BASE_H + ARCADE_H + 0.45, FRONT + 0.08, { sx: 1.35, sy: 0.12, sz: 0.2 }))
      smallPane.push(xf(ax, BASE_H + BLOCK_H - 1.35, FRONT + 0.04, { sx: 0.5, sy: 0.7, sz: 0.06 }))
    }
    for (const sx of [-1, 1]) {
      for (const sz of SIDE_ZS) {
        bigFrame.push(xf(sx * (W / 2 + 0.01), BASE_H + 2.2, sz, { ry: (sx * Math.PI) / 2, sx: 1.2, sy: 3.4, sz: 0.06 }))
        bigGlow.push(xf(sx * (W / 2 + 0.05), BASE_H + 2.3, sz, { ry: (sx * Math.PI) / 2, sx: 0.9, sy: 3.0, sz: 0.05 }))
      }
    }
    // dormers on the front slope: the front stands clear of the tiles (about 0.97 above the block at z 2.3), the back runs into them
    for (const dx of DORMER_XS) {
      dormer.push(xf(dx, BASE_H + BLOCK_H + 1.3, 1.7, { sx: 1.2, sy: 1.4, sz: 1.2 }))
      smallPane.push(xf(dx, BASE_H + BLOCK_H + 1.48, 2.32, { sx: 0.6, sy: 0.6, sz: 0.05 }))
    }
    return {
      pillar: instanced(UNIT_BOX, pencil(P.stoneShade), pillar, undefined, true),
      lintel: instanced(UNIT_BOX, pencil(P.stoneShade), lintel, undefined, true),
      archFrame: instanced(UNIT_ARCH, pencil(P.stoneShade), archFrame),
      archGlow: instanced(UNIT_ARCH, glow(P.warmLight, 1.5), archGlow),
      bigFrame: instanced(UNIT_ARCH, pencil(P.stoneShade), bigFrame),
      bigGlow: instanced(UNIT_ARCH, glow(P.warmLight, 1.7), bigGlow),
      sill: instanced(UNIT_BOX, pencil(P.stoneShade), sill),
      smallPane: instanced(UNIT_BOX, glow(P.warmLight, 1.3), smallPane),
      dormer: instanced(UNIT_BOX, pencil(P.beige), dormer, undefined, true),
    }
  }, [])

  const centreTopY = BASE_H + CENTRE.shaftH + 0.35 + CENTRE.upperH + CENTRE.spireH + 0.9
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'viennaRathaus', ...RIGID }}>
      <InteriorDoor id="viennaRathaus" W={W + 0.6} D={D + 1.0} H={BASE_H + BLOCK_H + ROOF_RISE} />
      {here && (
        <Swept>
          <RathausRoom />
          <RathausAnnex />
        </Swept>
      )}
      <group visible={!here} userData={RIGID}>
        <Box size={[W + 0.6, BASE_H, D + 0.6]} pos={[0, BASE_H / 2, 0]} color={P.stoneShade} receive />

        {/* the block: pale stone, a banded cornice, a steep copper-green roof with snow and a gable on each end */}
        <Box size={[W, BLOCK_H, D]} pos={[0, BASE_H + BLOCK_H / 2, 0]} color={P.stone} receive />
        <Box size={[W + 0.2, 0.26, D + 0.2]} pos={[0, BASE_H + BLOCK_H, 0]} color={P.stoneShade} />
        <Box size={[W + 0.1, 0.14, D + 0.1]} pos={[0, BASE_H + ARCADE_H + 0.12, 0]} color={P.stoneShade} />
        {[1, -1].map((s) => (
          // one roof slope, tilted as a whole so the snow lies on the tiles (local y is the slope's normal, z runs to the eave)
          <group key={s} position={[0, BASE_H + BLOCK_H + ROOF_RISE / 2 + 0.15, s * (D / 4 + 0.05)]} rotation={[s * SLOPE, 0, 0]}>
            <Box size={[W + 0.4, 0.18, SLOPE_LEN]} pos={[0, 0, 0]} color={P.dustyGreen} />
            <Box size={[W + 0.3, 0.08, SLOPE_LEN * 0.5]} pos={[0, 0.125, -s * SLOPE_LEN * 0.2]} color={P.snow} />
          </group>
        ))}
        <Box size={[W + 0.5, 0.2, 0.28]} pos={[0, BASE_H + BLOCK_H + ROOF_RISE + 0.25, 0]} color={P.teal} />
        {DORMER_XS.map((dx) => (
          <Box key={dx} size={[1.36, 0.1, 1.3]} pos={[dx, BASE_H + BLOCK_H + 2.04, 1.72]} color={P.snow} />
        ))}
        {[1, -1].map((s) => (
          <mesh key={s} geometry={UNIT_GABLE} material={pencil(P.stone)} position={[s * (W / 2 - 0.05), BASE_H + BLOCK_H, 0]} rotation={[0, Math.PI / 2, 0]} scale={[D, ROOF_RISE, 0.1]} castShadow />
        ))}
        {Object.entries(built).map(([k, o]) => (
          <primitive key={k} object={o} />
        ))}
        {/* a lit door at the foot of the central tower, between two gold lanterns */}
        <Box size={[1.5, 2.2, 0.06]} pos={[0, BASE_H + 1.1, FRONT + 0.52]} color={P.warmLight} lit={1.4} />
        {[-1, 1].map((s) => (
          <Box key={s} size={[0.22, 0.36, 0.22]} pos={[s * 1.15, BASE_H + 2.6, FRONT + 0.6]} color={P.goldLight} lit={2.0} />
        ))}

        <group position={[0, 0, towerZ(CENTRE)]}>
          <Tower t={CENTRE} clock />
          <Rathausmann y={centreTopY} />
        </group>
        {FLANKS.map((t) => (
          <group key={t.x} position={[t.x, 0, towerZ(t)]}>
            <Tower t={t} />
          </group>
        ))}
      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.1} />
      ))}
      {[CENTRE, ...FLANKS].map((t) => {
        const [tx, tz] = localToWorld(x, z, rotY, t.x, towerZ(t))
        return <Collide key={t.x} x={tx} z={tz} r={t === CENTRE ? 1.6 : 1.3} />
      })}
    </group>
  )
}
