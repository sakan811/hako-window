import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { BOOTH_R, Box, boothRing, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { StallBacks } from './StallBacks'

// The Christkindlesmarkt stalls of Nuremberg: small timber huts under a red-and-white striped cloth roof (stripes run down the
// slope, ridge along the counter), a scalloped valance and a string of bulbs. Stall-local frame: the open counter faces +z, floor
// at y 0. Roofs, valances, gables and bulbs of ALL stalls are instanced; the body and the goods are per stall.
export type NbKind = (typeof LAYOUT.nuremberg.stalls)[number]['kind']

const RIDGE = { y: 3.0, z: 0.1 }
const FRONT_EAVE = { y: 2.1, z: 1.4 }
const BACK_EAVE = { y: 2.2, z: -1.1 }
const STRIPES = 8
const STRIPE_W = 3.2 / STRIPES
const FRONT_LEN = Math.hypot(FRONT_EAVE.z - RIDGE.z, RIDGE.y - FRONT_EAVE.y)
const BACK_LEN = Math.hypot(RIDGE.z - BACK_EAVE.z, RIDGE.y - BACK_EAVE.y)
const FRONT_A = Math.atan2(RIDGE.y - FRONT_EAVE.y, FRONT_EAVE.z - RIDGE.z)
const BACK_A = Math.atan2(RIDGE.y - BACK_EAVE.y, RIDGE.z - BACK_EAVE.z)

/** Profile of a gable end in the stall's (z, y) plane, extruded 8 cm along x (centred on x 0, +x side). */
const GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(BACK_EAVE.z, 2.0)
  s.lineTo(FRONT_EAVE.z, 2.0)
  s.lineTo(FRONT_EAVE.z, FRONT_EAVE.y)
  s.lineTo(RIDGE.z, RIDGE.y)
  s.lineTo(BACK_EAVE.z, BACK_EAVE.y)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }).rotateY(-Math.PI / 2)
})()
const HEART = (() => {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.7, 0.05, -0.55, 0.62, -0.02, 0.28)
  s.lineTo(0, 0.26)
  s.lineTo(0.02, 0.28)
  s.bezierCurveTo(0.55, 0.62, 0.7, 0.05, 0, -0.5)
  return new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false })
})()
const CONE = new THREE.ConeGeometry(0.1, 0.26, 8)
const FLAME = new THREE.SphereGeometry(0.07, 6, 4)
const SIGN: Record<NbKind, string> = { lebkuchen: P.cocoa, wurst: P.kraft, zwetschgen: P.plum, feuerzangen: P.carrot, toys: P.teal, glass: P.gold }
const BAUBLE_COLS = [P.gold, P.red, P.teal, P.cream, P.tangerine, P.goldLight]

const _m = new THREE.Matrix4()

/** Every stall's roof panels, snow caps, valance, gable ends and eave bulbs, built once as instanced meshes in world space. */
function useRoofs(stalls: ReadonlyArray<{ x: number; z: number; rotY: number }>) {
  return useMemo(() => {
    const stripeMs: THREE.Matrix4[] = []
    const stripeCs: string[] = []
    const snowMs: THREE.Matrix4[] = []
    const valMs: THREE.Matrix4[] = []
    const valCs: string[] = []
    const gableMs: THREE.Matrix4[] = []
    const bulbMs: THREE.Matrix4[] = []
    const put = (list: THREE.Matrix4[], base: THREE.Matrix4, local: THREE.Matrix4) => list.push(_m.copy(base).multiply(local).clone())
    for (const s of stalls) {
      const base = xf(s.x, 0, s.z, { ry: s.rotY })
      for (let i = 0; i < STRIPES; i++) {
        const lx = -1.6 + STRIPE_W * (i + 0.5)
        const col = i % 2 === 0 ? P.red : P.cream
        put(stripeMs, base, xf(lx, (RIDGE.y + FRONT_EAVE.y) / 2 + 0.02, (RIDGE.z + FRONT_EAVE.z) / 2, { rx: FRONT_A, sx: STRIPE_W - 0.01, sy: 0.05, sz: FRONT_LEN }))
        stripeCs.push(col)
        put(stripeMs, base, xf(lx, (RIDGE.y + BACK_EAVE.y) / 2 + 0.02, (RIDGE.z + BACK_EAVE.z) / 2, { rx: -BACK_A, sx: STRIPE_W - 0.01, sy: 0.05, sz: BACK_LEN }))
        stripeCs.push(col)
        // valance: a scalloped tab hanging off the front eave
        put(valMs, base, xf(lx, 1.94, FRONT_EAVE.z + 0.02, { sx: STRIPE_W - 0.02, sy: 0.3, sz: 0.04 }))
        valCs.push(col)
      }
      // a soft cap of snow on each slope near the ridge
      put(snowMs, base, xf(0, RIDGE.y - 0.25 * Math.sin(FRONT_A) * FRONT_LEN + 0.075, RIDGE.z + 0.25 * Math.cos(FRONT_A) * FRONT_LEN, { rx: FRONT_A, sx: 3.3, sy: 0.07, sz: FRONT_LEN * 0.5 }))
      put(snowMs, base, xf(0, RIDGE.y - 0.25 * Math.sin(BACK_A) * BACK_LEN + 0.075, RIDGE.z - 0.25 * Math.cos(BACK_A) * BACK_LEN, { rx: -BACK_A, sx: 3.3, sy: 0.07, sz: BACK_LEN * 0.5 }))
      put(gableMs, base, xf(1.54, 0, 0))
      put(gableMs, base, xf(-1.46, 0, 0))
      for (let i = 0; i < 12; i++) put(bulbMs, base, xf(-1.5 + (3.0 * i) / 11, 1.82, FRONT_EAVE.z - 0.04))
    }
    return {
      stripes: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.white, { kind: 'paper' }), stripeMs, stripeCs, true),
      snow: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.snow, { kind: 'snow' }), snowMs),
      valance: instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.white, { kind: 'paper' }), valMs, valCs),
      gables: instanced(GABLE, pencil(P.cream), gableMs, undefined, true),
      bulbs: instanced(new THREE.SphereGeometry(0.045, 6, 4), glow(P.warmLight, 2.2), bulbMs),
    }
  }, [stalls])
}

const HEART_COLORS = [P.cocoa, P.clayLight, P.cocoa, P.clay]

function Goods({ kind }: { kind: NbKind }) {
  const prunes = useMemo(() => {
    const body: V3[] = []
    const head: V3[] = []
    for (let i = 0; i < 6; i++) {
      const x = -1.1 + i * 0.44
      for (let k = 0; k < 3; k++) body.push([x, 1.08 + k * 0.1, 0.62 + (k === 1 ? 0.01 : 0)])
      head.push([x, 1.4, 0.62])
    }
    return { body, head }
  }, [])
  switch (kind) {
    case 'lebkuchen':
      return (
        <>
          {[-1.0, -0.4, 0.2].map((x, i) => (
            <group key={x}>
              <Cyl r={0.24} h={0.14} pos={[x, 1.09, 0.6]} color={P.cocoa} seg={12} />
              <Cyl r={0.2} h={0.03} pos={[x, 1.18, 0.6]} color={i % 2 ? P.cream : P.tangerine} seg={12} />
              <Cyl r={0.24} h={0.14} pos={[x, 1.24, 0.6]} color={P.cocoa} seg={12} />
            </group>
          ))}
          <Box size={[0.34, 0.3, 0.28]} pos={[0.9, 1.15, 0.55]} color={P.clay} />
          <Box size={[0.3, 0.06, 0.24]} pos={[0.9, 1.33, 0.55]} color={P.cream} />
          {/* big gingerbread hearts hung on the back wall, each with an icing heart on it */}
          {HEART_COLORS.map((c, i) => (
            <group key={i} position={[-1.05 + i * 0.7, 1.62 + (i % 2) * 0.12, -0.84]}>
              <mesh geometry={HEART} material={pencil(c)} scale={[0.5, 0.5, 0.5]} castShadow />
              <mesh geometry={HEART} material={pencil(P.cream)} scale={[0.27, 0.27, 0.3]} position={[0, 0.02, 0.05]} />
            </group>
          ))}
        </>
      )
    case 'wurst':
      return (
        <>
          <Box size={[1.0, 0.3, 0.6]} pos={[-0.7, 1.16, 0.55]} color={P.iron} />
          <Box size={[0.9, 0.04, 0.5]} pos={[-0.7, 1.33, 0.55]} color={P.ember} lit={1.8} />
          {Array.from({ length: 7 }, (_, i) => (
            <Cyl key={i} r={0.035} h={0.34} pos={[-0.7 + (i % 2) * 0.02, 1.38, 0.38 + i * 0.045 + 0.1]} rot={[0, 0, Math.PI / 2]} color={P.clayLight} seg={6} />
          ))}
          <Dots points={[[-0.8, 1.65, 0.5], [-0.76, 1.85, 0.52], [-0.82, 2.04, 0.5]]} material={pencil(P.beige)} radius={0.08} />
          {[0, 1, 2].map((i) => (
            <Box key={i} size={[0.42, 0.11, 0.26]} pos={[0.55, 1.07 + i * 0.12, 0.6]} color={P.beige} />
          ))}
          <Box size={[0.5, 0.04, 0.3]} pos={[1.1, 1.03, 0.45]} color={P.kraft} />
          {[0, 1, 2].map((i) => (
            <Cyl key={i} r={0.03} h={0.3} pos={[1.1, 1.09, 0.36 + i * 0.09]} rot={[0, 0, Math.PI / 2]} color={P.clayLight} seg={6} />
          ))}
        </>
      )
    case 'zwetschgen':
      return (
        <>
          <Dots points={prunes.body} material={pencil(P.plum)} radius={0.075} />
          <Dots points={prunes.head} material={pencil(P.kraft)} radius={0.06} />
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i}>
              <Cyl r={0.07} h={0.04} pos={[-1.1 + i * 0.44, 1.48, 0.62]} color={P.iron} seg={8} />
              <Cyl r={0.045} h={0.07} pos={[-1.1 + i * 0.44, 1.53, 0.62]} color={P.iron} seg={8} />
            </group>
          ))}
          <Box size={[2.6, 0.04, 0.04]} pos={[0, 1.78, 0.5]} color={P.woodDark} />
          {Array.from({ length: 5 }, (_, i) => (
            <Dots key={i} points={[[-1 + i * 0.5, 1.7, 0.5], [-1 + i * 0.5, 1.6, 0.5], [-1 + i * 0.5, 1.5, 0.5]]} material={pencil(P.plum)} radius={0.06} />
          ))}
        </>
      )
    case 'feuerzangen':
      return (
        <>
          <Cyl r={0.4} h={0.5} pos={[-0.6, 1.27, 0.55]} color={P.carrot} seg={14} />
          <Cyl r={0.36} h={0.03} pos={[-0.6, 1.53, 0.55]} color={P.clayDeep} lit={1.2} seg={14} />
          <Box size={[0.95, 0.04, 0.05]} pos={[-0.6, 1.62, 0.55]} color={P.iron} />
          <mesh geometry={CONE} material={pencil(P.cream)} position={[-0.6, 1.76, 0.55]} />
          <mesh geometry={FLAME} material={glow(P.coolLight, 2.4)} position={[-0.6, 1.95, 0.55]} />
          <Dots points={[[-0.6, 2.12, 0.52], [-0.55, 2.3, 0.5]]} material={pencil(P.beige)} radius={0.06} />
          {[0.1, 0.38, 0.66, 0.94].map((x, i) => (
            <Cyl key={i} r={0.08} h={0.14} pos={[x, 1.05, 0.42 + (i % 2) * 0.16]} color={P.cream} seg={8} />
          ))}
          <Cyl r={0.03} h={0.5} pos={[1.15, 1.26, 0.55]} color={P.iron} seg={5} />
        </>
      )
    case 'toys':
      return (
        <>
          {[[-1.0, P.clay], [-0.55, P.coatGreen], [-0.1, P.plum]].map(([x, c], i) => (
            <group key={i}>
              <Cyl r={0.09} h={0.34} pos={[x as number, 1.2, 0.6]} color={c as string} seg={8} />
              <Cyl r={0.06} h={0.14} pos={[x as number, 1.44, 0.6]} color={P.skin} seg={8} />
              <Cyl r={0.07} h={0.12} pos={[x as number, 1.56, 0.6]} color={c as string} seg={8} />
            </group>
          ))}
          <Box size={[0.5, 0.18, 0.22]} pos={[0.5, 1.09, 0.5]} color={P.clay} />
          <Box size={[0.2, 0.2, 0.2]} pos={[0.62, 1.28, 0.5]} color={P.coatMustard} />
          <Box size={[0.3, 0.16, 0.2]} pos={[0.32, 1.26, 0.5]} color={P.teal} />
          <Box size={[0.4, 0.3, 0.3]} pos={[1.0, 1.15, 0.55]} color={P.woodDark} />
          <Box size={[0.34, 0.06, 0.24]} pos={[1.0, 1.33, 0.55]} color={P.coatMustard} />
          <Box size={[2.4, 0.04, 0.04]} pos={[0, 1.78, 0.62]} color={P.woodDark} />
          {[-0.9, -0.3, 0.3, 0.9].map((x, i) => (
            <Box key={x} size={[0.18, 0.3, 0.1]} pos={[x, 1.6, 0.62]} color={[P.teal, P.tangerine, P.coatMustard, P.pink][i] ?? P.teal} />
          ))}
        </>
      )
    case 'glass':
      return (
        <>
          <Box size={[2.6, 0.04, 0.04]} pos={[0, 1.78, 0.62]} color={P.woodDark} />
          {BAUBLE_COLS.map((c, i) => (
            <Dots key={i} points={Array.from({ length: 14 }, (_, k) => k).filter((k) => k % BAUBLE_COLS.length === i).map((k) => [-1.2 + (k % 7) * 0.4, 1.15 + (k < 7 ? 0.28 : 0), 0.62] as V3)} material={pencil(c)} radius={0.11} />
          ))}
          <Cyl r={0.08} h={0.26} pos={[1.15, 1.13, 0.4]} color={P.cream} seg={8} />
          <Cyl r={0.08} h={0.2} pos={[0.95, 1.1, 0.4]} color={P.cream} seg={8} />
          <Dots points={[[1.15, 1.31, 0.4], [0.95, 1.23, 0.4]]} material={glow(P.flame, 2.2)} radius={0.04} />
        </>
      )
  }
}

/** One stall's body: floor, three walls, the counter, posts, a hanging sign and the goods. */
function ChristkindlStall({ x, z, rotY, kind }: { x: number; z: number; rotY: number; kind: NbKind }) {
  const colliders = boothRing(x, z, rotY, 1.45, 0.9, -0.92)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[3.0, 0.1, 2.0]} pos={[0, 0.05, 0]} color={P.woodDark} receive />
      <Box size={[3.0, 2.0, 0.12]} pos={[0, 1.0, -0.94]} color={P.wood} />
      <Box size={[0.12, 2.0, 2.0]} pos={[-1.44, 1.0, 0]} color={P.wood} />
      <Box size={[0.12, 2.0, 2.0]} pos={[1.44, 1.0, 0]} color={P.wood} />
      {/* counter */}
      <Box size={[3.0, 0.07, 0.75]} pos={[0, 0.96, 0.65]} color={P.wood} />
      <Box size={[2.9, 0.9, 0.08]} pos={[0, 0.5, 1.0]} color={P.wood} receive />
      <Box size={[2.9, 0.04, 0.03]} pos={[0, 0.3, 1.05]} color={P.woodDark} />
      {/* front posts that stand a little above the roof (the festoons are strung from them) */}
      {[-1.52, 1.52].map((px) => (
        <Box key={px} size={[0.1, 2.75, 0.1]} pos={[px, 1.375, 1.3]} color={P.woodDark} />
      ))}
      <Box size={[3.1, 0.1, 0.1]} pos={[0, 2.03, 1.3]} color={P.woodDark} />
      {/* hanging sign, and a shelf of stock on the back wall */}
      <Box size={[0.96, 0.42, 0.03]} pos={[-0.8, 1.62, 1.3]} color={P.woodDark} />
      <Box size={[0.88, 0.34, 0.04]} pos={[-0.8, 1.62, 1.32]} color={SIGN[kind]} />
      <Box size={[2.7, 0.05, 0.24]} pos={[0, 1.1, -0.74]} color={P.woodDark} />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((sx, i) => (
        <Box key={sx} size={[0.3, 0.3, 0.2]} pos={[sx, 1.28, -0.74]} color={[P.cream, SIGN[kind], P.beige][i % 3] ?? P.cream} />
      ))}
      <Goods kind={kind} />
      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={BOOTH_R} />
      ))}
    </group>
  )
}

const STEAM: V3[] = [[0.25, 1.75, 0.1], [0.3, 1.95, 0.08], [0.24, 2.12, 0.12]]
/** Rostbratwurst grill cart: a wooden counter with a charcoal grill of thin sausages, buns, a striped awning and a bell sign. */
export function BratwurstGrill() {
  const { x, z, rotY } = LAYOUT.nuremberg.grill
  const [c1x, c1z] = localToWorld(x, z, rotY, -0.55, 0)
  const [c2x, c2z] = localToWorld(x, z, rotY, 0.55, 0)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[2.1, 0.75, 1.1]} pos={[0, 0.78, 0]} color={P.woodDark} receive />
      <Box size={[2.18, 0.06, 1.18]} pos={[0, 1.18, 0]} color={P.beige} />
      {[-1, 1].map((sx) => (
        <Cyl key={sx} r={0.32} h={0.1} pos={[sx * 1.1, 0.32, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={14} />
      ))}
      <Cyl r={0.03} h={2.2} pos={[0, 0.32, 0]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={8} />
      {/* the charcoal grill with a row of sausages, and the buns beside it */}
      <Box size={[1.1, 0.26, 0.7]} pos={[-0.35, 1.34, 0.02]} color={P.iron} />
      <Box size={[1.0, 0.04, 0.6]} pos={[-0.35, 1.48, 0.02]} color={P.ember} lit={1.9} />
      {Array.from({ length: 9 }, (_, i) => (
        <Cyl key={i} r={0.035} h={0.4} pos={[-0.35, 1.53, -0.22 + i * 0.065]} rot={[0, 0, Math.PI / 2]} color={P.clayLight} seg={6} />
      ))}
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.42, 0.11, 0.26]} pos={[0.65, 1.27 + i * 0.12, 0.1]} color={P.beige} />
      ))}
      <Dots points={STEAM.map(([a, b, c]) => [a - 0.6, b, c] as V3)} material={pencil(P.beige)} radius={0.08} />
      {/* striped awning on four poles, and the little bell of the Bratwurstgloecklein */}
      {[-0.95, 0.95].map((px) => (
        <Cyl key={px} r={0.03} h={1.05} pos={[px, 1.7, 0.6]} color={P.woodDark} seg={8} />
      ))}
      {[-0.95, 0.95].map((px) => (
        <Cyl key={`b${px}`} r={0.03} h={1.2} pos={[px, 1.8, -0.5]} color={P.woodDark} seg={8} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={i} size={[2.4 / 6, 0.03, 1.5]} pos={[-1.2 + (2.4 / 6) * (i + 0.5), 2.3, 0.05]} rot={[0.14, 0, 0]} color={i % 2 === 0 ? P.red : P.cream} kind="paper" />
      ))}
      <Cyl r={0.12} h={0.16} pos={[0.55, 2.0, 0.62]} color={P.gold} seg={8} />
      <Collide x={c1x} z={c1z} r={0.65} />
      <Collide x={c2x} z={c2z} r={0.65} />
    </group>
  )
}

/** The striped stalls of the Christkindlesmarkt and the bratwurst grill. */
export function NurembergMarket() {
  const stalls = LAYOUT.nuremberg.stalls
  const roofs = useRoofs(stalls)
  return (
    <group>
      {stalls.map((s, i) => (
        <ChristkindlStall key={i} x={s.x} z={s.z} rotY={s.rotY} kind={s.kind} />
      ))}
      {Object.entries(roofs).map(([k, o]) => (
        <primitive key={k} object={o} />
      ))}
      <StallBacks stalls={stalls} shutter={P.clay} />
      <BratwurstGrill />
    </group>
  )
}
