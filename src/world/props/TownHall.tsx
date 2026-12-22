import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { InteriorDoor } from './InteriorDoor'
import { TownHallAnnex, TownHallRoom } from './TownHallRoom'
import { Box, Collide, Cyl, Dots, localToWorld, ringPoints } from './parts'
import type { V3 } from './parts'
import { Swept } from '../scenery/Swept'

// The Prague Old Town Hall in miniature: a cream block with a lit bay and a steep clay roof, and the ~25 m tower at its west end
// with the Astronomical Clock on the +z face: a blue astronomical dial over a calendar dial under a Gothic frame, the apostles'
// windows above, a belfry stage and a pyramid roof of green copper with a gold ball. Local frame: centre of the footprint on the
// ground, front on +z (the tower stands at local x -2.5).
const W = LAYOUT.prague.townHall.width
const D = LAYOUT.prague.townHall.depth
const FRONT = D / 2
const BLOCK_H = 7.4
const ROOF_RISE = 2.6
const TX = -2.5
const TS = 3.8 // tower side
const TZ = FRONT + 0.3 - TS / 2 // tower centre z, front face proud of the block by 0.3
const SHAFT_H = 13.4
const UPPER_H = 5.8
const UPPER_S = 3.2
const ROOF_H = 4.8
const SLOPE = Math.atan2(ROOF_RISE, D / 2)
const SLOPE_LEN = Math.hypot(D / 2 + 0.3, ROOF_RISE) + 0.1
const DIAL_Y = 8.0
const CAL_Y = 4.6
// dial markings in the dial's own XY plane
const ZODIAC: V3[] = ringPoints(12, 0.8, 0).map(([a, , c]) => [a, c, 0] as V3)
const CAL_SIGNS: V3[] = ringPoints(12, 0.68, 0).map(([a, , c]) => [a, c, 0] as V3)
const DISC_BLUE = new THREE.CylinderGeometry(1.1, 1.1, 0.06, 28)
const BALL = new THREE.SphereGeometry(0.22, 10, 8)
const WINDOW_XS = [0.3, 1.9]
// the hexagonal bay (oriel) that takes the place of a third window column: flat face to the front, half of it outside the wall
const BAY_X = 3.5
const BAY_R = 0.75
const BAY_BODY = new THREE.CylinderGeometry(BAY_R, BAY_R, 3.0, 6).rotateY(Math.PI / 6)
const BAY_CORBEL = new THREE.CylinderGeometry(BAY_R + 0.05, 0.2, 0.8, 6).rotateY(Math.PI / 6)
const BAY_CAP = new THREE.ConeGeometry(BAY_R + 0.15, 0.8, 6).rotateY(Math.PI / 6)
const BAY_FACE = (BAY_R * Math.sqrt(3)) / 2 // centre to the middle of a face

const GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0, 1)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
})()

/** The Astronomical Clock on the tower front: a lit-blue astronomical dial (the zodiac ring turns slowly, a gold hand sweeps), a calendar dial and the apostles' windows. Tower-front local frame (origin at the face, +z outwards). */
function AstronomicalClock() {
  const ring = useRef<THREE.Group>(null)
  const hand = useRef<THREE.Group>(null)
  const sun = useRef<THREE.Group>(null)
  const stars = useMemo(() => glow(P.goldLight, 1.6), [])
  const blue = useMemo(() => glow(P.coatBlue, 0.7), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ring.current) ring.current.rotation.z = -t * 0.04
    if (hand.current) hand.current.rotation.z = -t * 0.12
    if (sun.current) sun.current.rotation.z = -t * 0.06
  })
  return (
    <group>
      {/* gothic frame: stone slab, pointed top and two pinnacles */}
      <Box size={[2.9, 8.2, 0.16]} pos={[0, 6.7, 0.07]} color={P.stoneShade} />
      <Box size={[2.2, 1.2, 0.16]} pos={[0, 11.3, 0.07]} color={P.stoneShade} />
      <Box size={[1.2, 1.0, 0.16]} pos={[0, 12.3, 0.07]} color={P.stoneShade} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.22, 8.8, 0.26]} pos={[s * 1.5, 6.9, 0.1]} color={P.stone} />
      ))}
      {/* the astronomical dial */}
      <group position={[0, DIAL_Y, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <Cyl r={1.32} h={0.08} pos={[0, 0, 0]} color={P.gold} seg={28} />
        <mesh geometry={DISC_BLUE} material={blue} position={[0, 0.05, 0]} />
        <Cyl r={0.5} h={0.05} pos={[0, 0.09, 0]} color={P.cream} seg={20} />
        <Cyl r={0.2} h={0.05} pos={[0, 0.12, 0]} color={P.teaGreen} seg={12} />
      </group>
      <group position={[0, DIAL_Y, 0.34]} ref={ring} userData={RIGID}>
        <Dots points={ZODIAC} material={stars} radius={0.075} />
      </group>
      <group position={[0, DIAL_Y, 0.36]} ref={sun} userData={RIGID}>
        <Cyl r={0.1} h={0.05} pos={[0.45, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.tangerine} lit={1.8} seg={10} />
      </group>
      <group position={[0, DIAL_Y, 0.38]} ref={hand} userData={RIGID}>
        <Box size={[0.07, 1.15, 0.04]} pos={[0, 0.5, 0]} color={P.gold} />
        <Box size={[0.07, 0.4, 0.04]} pos={[0, -0.2, 0]} color={P.gold} />
      </group>
      {/* the calendar dial below */}
      <group position={[0, CAL_Y, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <Cyl r={0.95} h={0.08} pos={[0, 0, 0]} color={P.gold} seg={26} />
        <Cyl r={0.84} h={0.06} pos={[0, 0.05, 0]} color={P.cream} seg={26} />
        <Cyl r={0.3} h={0.05} pos={[0, 0.09, 0]} color={P.pink} seg={12} />
      </group>
      <group position={[0, CAL_Y, 0.34]}>
        <Dots points={CAL_SIGNS} material={pencil(P.clay)} radius={0.07} />
      </group>
      {/* the apostles' windows and the golden cockerel above the dial */}
      {[-0.45, 0.45].map((px) => (
        <Box key={px} size={[0.5, 0.9, 0.06]} pos={[px, 10.6, 0.2]} color={P.warmLight} lit={1.8} />
      ))}
      <Box size={[0.3, 0.3, 0.2]} pos={[0, 12.2, 0.2]} color={P.gold} />
      <Box size={[0.12, 0.3, 0.16]} pos={[0.12, 12.45, 0.2]} color={P.gold} />
    </group>
  )
}

/** The Old Town Hall with its tower and clock (a rabbit hole: council hall + Astronomical Clock gearwork annex in TownHallRoom.tsx). */
export function TownHall() {
  const { x, z, rotY } = LAYOUT.prague.townHall
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    for (const lz of [FRONT - 0.9, 0.2, -D / 2 + 0.7]) for (let i = 0; i < 6; i++) pts.push([-W / 2 + 0.8 + (i * (W - 1.6)) / 5, lz])
    return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  }, [x, z, rotY])
  const roofGeo = useMemo(() => new THREE.ConeGeometry(UPPER_S * 0.82, ROOF_H, 4).rotateY(Math.PI / 4), [])
  const here = useRabbit((s) => s.inside === 'pragueTownHall')
  useEffect(() => registerFootprint('pragueTownHall', x, z, rotY, W, D), [x, z, rotY])

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'pragueTownHall', ...RIGID }}>
      <InteriorDoor id="pragueTownHall" W={W} D={D} H={BLOCK_H + ROOF_RISE} />
      {here && (
        <Swept>
          <TownHallRoom />
          <TownHallAnnex />
        </Swept>
      )}
      <group visible={!here} userData={RIGID}>
      <Box size={[W + 0.5, 0.4, D + 0.5]} pos={[0, 0.2, 0]} color={P.stoneShade} receive />

      {/* the block: cream walls, a pink cornice, lit windows in two rows, a hexagonal oriel, the steep clay roof and a gable on each end */}
      <Box size={[W, BLOCK_H, D]} pos={[0, BLOCK_H / 2 + 0.2, 0]} color={P.cream} receive />
      <Box size={[W + 0.2, 0.3, D + 0.2]} pos={[0, BLOCK_H + 0.2, 0]} color={P.pink} />
      <Box size={[W + 0.1, 0.16, D + 0.1]} pos={[0, 3.9, 0]} color={P.clayLight} />
      {WINDOW_XS.map((wx) => (
        <group key={wx}>
          <Box size={[0.8, 1.5, 0.06]} pos={[wx, 2.2, FRONT + 0.03]} color={P.warmLight} lit={1.5} />
          <Box size={[0.8, 1.5, 0.06]} pos={[wx, 5.6, FRONT + 0.03]} color={P.warmLight} lit={1.5} />
          <Box size={[1.0, 0.14, 0.14]} pos={[wx, 1.4, FRONT + 0.08]} color={P.stoneShade} />
          <Box size={[1.0, 0.14, 0.14]} pos={[wx, 4.8, FRONT + 0.08]} color={P.stoneShade} />
        </group>
      ))}
      <group position={[BAY_X, 0, FRONT]}>
        <mesh geometry={BAY_CORBEL} material={pencil(P.stoneShade)} position={[0, 2.5, 0]} castShadow />
        <mesh geometry={BAY_BODY} material={pencil(P.cream)} position={[0, 4.4, 0]} castShadow receiveShadow />
        <mesh geometry={BAY_CAP} material={pencil(P.clay)} position={[0, 6.3, 0]} castShadow />
        {/* small lit panes, two rows on each of the three outer faces, with a sill under each */}
        {[-1, 0, 1].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI) / 3, 0]}>
            {[3.7, 5.1].map((y) => (
              <group key={y}>
                <Box size={[0.42, 0.9, 0.05]} pos={[0, y, BAY_FACE + 0.02]} color={P.warmLight} lit={1.5} />
                <Box size={[0.6, 0.1, 0.1]} pos={[0, y - 0.5, BAY_FACE + 0.04]} color={P.stoneShade} />
              </group>
            ))}
          </group>
        ))}
      </group>
      {[1, -1].map((s) => (
        // one roof slope, tilted as a whole so the snow lies on the tiles (local y is the slope's normal, z runs to the eave)
        <group key={s} position={[0, BLOCK_H + 0.2 + ROOF_RISE / 2 + 0.15, s * (D / 4 + 0.05)]} rotation={[s * SLOPE, 0, 0]}>
          <Box size={[W + 0.4, 0.18, SLOPE_LEN]} pos={[0, 0, 0]} color={P.clay} />
          <Box size={[W + 0.3, 0.08, SLOPE_LEN * 0.5]} pos={[0, 0.125, -s * SLOPE_LEN * 0.2]} color={P.snow} />
        </group>
      ))}
      <Box size={[W + 0.5, 0.2, 0.28]} pos={[0, BLOCK_H + 0.2 + ROOF_RISE + 0.25, 0]} color={P.clayDeep} />
      {[1, -1].map((s) => (
        <mesh key={s} geometry={GABLE} material={pencil(P.cream)} position={[s * (W / 2 - 0.05), BLOCK_H + 0.2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[D, ROOF_RISE, 0.1]} castShadow />
      ))}

      {/* the tower */}
      <group position={[TX, 0, TZ]}>
        <Box size={[TS, SHAFT_H, TS]} pos={[0, SHAFT_H / 2 + 0.2, 0]} color={P.stone} receive />
        {[2.2, 6.4, 10.2, 12.9].map((y) => (
          <Box key={y} size={[TS + 0.2, 0.2, TS + 0.2]} pos={[0, y, 0]} color={P.stoneShade} />
        ))}
        {/* slits on the sides of the shaft */}
        {[1, -1].map((s) => (
          <group key={s}>
            <Box size={[0.06, 1.8, 0.24]} pos={[s * (TS / 2 + 0.02), 5.0, 0]} color={P.warmLight} lit={1.2} />
            <Box size={[0.06, 1.8, 0.24]} pos={[s * (TS / 2 + 0.02), 9.0, 0]} color={P.warmLight} lit={1.2} />
          </group>
        ))}
        <Box size={[0.24, 1.8, 0.06]} pos={[0, 10.0, -TS / 2 - 0.02]} color={P.warmLight} lit={1.2} />
        <group position={[0, 0, TS / 2]}>
          <AstronomicalClock />
        </group>
        {/* belfry stage: a lit arched opening on every face, corner turrets, the pyramid roof, the gold ball and rod */}
        <Box size={[UPPER_S + 0.4, 0.3, UPPER_S + 0.4]} pos={[0, SHAFT_H + 0.35, 0]} color={P.stoneShade} />
        <Box size={[UPPER_S, UPPER_H, UPPER_S]} pos={[0, SHAFT_H + 0.5 + UPPER_H / 2, 0]} color={P.beige} />
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
            <Box size={[0.8, 2.6, 0.06]} pos={[0, SHAFT_H + 3.2, UPPER_S / 2 + 0.02]} color={P.warmLight} lit={1.6} />
            <Box size={[0.9, 0.18, 0.12]} pos={[0, SHAFT_H + 4.6, UPPER_S / 2 + 0.03]} color={P.stoneShade} />
          </group>
        ))}
        {[1, -1].flatMap((sx) =>
          [1, -1].map((sz) => (
            <group key={`${sx}${sz}`} position={[sx * (UPPER_S / 2 + 0.05), SHAFT_H + 0.5, sz * (UPPER_S / 2 + 0.05)]}>
              <Cyl r={0.18} h={UPPER_H + 0.6} pos={[0, (UPPER_H + 0.6) / 2, 0]} color={P.stone} seg={6} />
              <Cyl r={0.26} h={0.9} pos={[0, UPPER_H + 1.0, 0]} color={P.teal} seg={6} />
            </group>
          )),
        )}
        <mesh geometry={roofGeo} material={pencil(P.teal)} position={[0, SHAFT_H + 0.5 + UPPER_H + ROOF_H / 2, 0]} castShadow />
        <Cyl r={0.04} h={0.9} pos={[0, SHAFT_H + 0.5 + UPPER_H + ROOF_H + 0.4, 0]} color={P.gold} seg={5} />
        <mesh position={[0, SHAFT_H + 0.5 + UPPER_H + ROOF_H + 0.55, 0]} material={pencil(P.goldLight)} geometry={BALL} castShadow />
      </group>
      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.1} />
      ))}
      <Collide x={localToWorld(x, z, rotY, TX, TZ)[0]} z={localToWorld(x, z, rotY, TX, TZ)[1]} r={1.5} />
    </group>
  )
}
