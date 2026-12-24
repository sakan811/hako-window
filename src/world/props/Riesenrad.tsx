import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'

// The Wiener Riesenrad in miniature (a ~15 m silhouette at the south-east corner): a slim wheel of two rims, crossed spokes and a
// star of lit lights, twelve cream-and-red cabins that stay upright, on a pair of iron A-frames. Local frame: the wheel turns in the
// XY plane, its face on +z (rotY PI/2 turns that onto +x, toward the default camera).
const { x: RX, z: RZ, rotY: RROT } = LAYOUT.vienna.riesenrad
const R = 6.6
const HUB_Y = 8.4
const SPOKES = 16
const CABINS = 12
const SPEED = 0.05 // rad/s
const LEG_X = 3.4
const LEG_Z = 0.85
const RIM_BULBS: V3[] = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2
  return [Math.cos(a) * R, Math.sin(a) * R, LEG_Z * 0.6 + 0.08] as V3
})
const SPOKE_BULBS: V3[] = Array.from({ length: SPOKES }, (_, s) => {
  const a = (s / SPOKES) * Math.PI * 2
  return [Math.cos(a) * 3.3, Math.sin(a) * 3.3, LEG_Z * 0.6 + 0.08] as V3
})
const CABIN_COLORS = [P.clay, P.cream, P.clayLight, P.cream]

function Cabin({ color }: { color: string }) {
  return (
    <>
      <Box size={[0.04, 0.3, 0.04]} pos={[0, 0.15, 0]} color={P.iron} />
      <Box size={[0.8, 0.62, 0.62]} pos={[0, -0.34, 0]} color={color} />
      <Box size={[0.9, 0.08, 0.72]} pos={[0, 0.0, 0]} color={P.clayDeep} />
      <Box size={[0.5, 0.3, 0.04]} pos={[0, -0.3, 0.33]} color={P.warmLight} lit={1.5} />
      <Box size={[0.5, 0.3, 0.04]} pos={[0, -0.3, -0.33]} color={P.warmLight} lit={1.5} />
    </>
  )
}

/** The giant wheel. It turns very slowly; each cabin counter-rotates to hang upright. Colliders: the four feet and the ticket booth. */
export function Riesenrad() {
  const wheel = useRef<THREE.Group>(null)
  const cabins = useRef<Array<THREE.Group | null>>([])
  const angle = useRef(0)
  const rimGeo = useMemo(() => new THREE.TorusGeometry(R, 0.08, 6, 64), [])
  const innerGeo = useMemo(() => new THREE.TorusGeometry(3.3, 0.05, 6, 40), [])
  const bulbs = useMemo(() => glow(P.warmLight, 2.6), [])
  const legLen = Math.hypot(LEG_X, HUB_Y)
  useFrame((_, dt) => {
    if (useWorld.getState().photoPaused) return
    angle.current += Math.min(dt, 0.05) * SPEED * (motion.reduced ? 0.3 : 1)
    if (wheel.current) wheel.current.rotation.z = angle.current
    for (const c of cabins.current) if (c) c.rotation.z = -angle.current
  })
  const feet: Array<[number, number]> = [[-LEG_X, -LEG_Z], [LEG_X, -LEG_Z], [-LEG_X, LEG_Z], [LEG_X, LEG_Z]]
  const booth = localToWorld(RX, RZ, RROT, 4.6, 1.7)
  return (
    <group position={[RX, 0, RZ]} rotation={[0, RROT, 0]}>
      {feet.map(([fx, fz], i) => (
        <Box key={i} size={[0.9, 0.14, 0.9]} pos={[fx, 0.07, fz]} color={P.cobble} receive />
      ))}
      {/* two A-frames, one each side of the axle */}
      {[-LEG_Z, LEG_Z].map((zc) => (
        <group key={zc}>
          <Box size={[0.2, legLen, 0.2]} pos={[-LEG_X / 2, HUB_Y / 2, zc]} rot={[0, 0, -Math.atan2(LEG_X, HUB_Y)]} color={P.iron} />
          <Box size={[0.2, legLen, 0.2]} pos={[LEG_X / 2, HUB_Y / 2, zc]} rot={[0, 0, Math.atan2(LEG_X, HUB_Y)]} color={P.iron} />
          <Box size={[LEG_X * 0.9, 0.1, 0.1]} pos={[0, 2.6, zc]} color={P.iron} />
        </group>
      ))}
      <Box size={[0.1, 0.1, LEG_Z * 2]} pos={[-LEG_X * 0.62, 2.6, 0]} color={P.iron} />
      <Box size={[0.1, 0.1, LEG_Z * 2]} pos={[LEG_X * 0.62, 2.6, 0]} color={P.iron} />

      <group position={[0, HUB_Y, 0]}>
        <Box size={[0.3, 0.3, LEG_Z * 2 + 0.3]} pos={[0, 0, 0]} color={P.iron} />
        <group ref={wheel} userData={RIGID}>
          {[-1, 1].map((s) => (
            <group key={s} position={[0, 0, s * LEG_Z * 0.6]}>
              <mesh geometry={rimGeo} material={pencil(P.cream)} castShadow />
              <mesh geometry={innerGeo} material={pencil(P.cream)} />
              {Array.from({ length: SPOKES }, (_, k) => (
                <group key={k} rotation={[0, 0, (k / SPOKES) * Math.PI * 2]}>
                  <Box size={[0.05, R, 0.05]} pos={[0, R / 2, 0]} color={P.cream} />
                </group>
              ))}
            </group>
          ))}
          <Cyl r={0.45} h={LEG_Z * 1.4} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.clay} />
          <Dots points={RIM_BULBS} material={bulbs} radius={0.07} />
          <Dots points={SPOKE_BULBS} material={bulbs} radius={0.06} />
          {Array.from({ length: CABINS }, (_, i) => {
            const a = (i / CABINS) * Math.PI * 2
            return (
              <group
                key={i}
                position={[Math.cos(a) * R, Math.sin(a) * R, 0]}
                ref={(el: THREE.Group | null) => {
                  cabins.current[i] = el
                }}
                userData={RIGID}
              >
                <Cabin color={CABIN_COLORS[i % CABIN_COLORS.length] ?? P.cream} />
              </group>
            )
          })}
        </group>
      </group>

      {/* ticket booth beside the base */}
      <group position={[4.6, 0, 1.7]}>
        <Box size={[1.1, 1.5, 1.0]} pos={[0, 0.75, 0]} color={P.cream} receive />
        <Box size={[1.3, 0.12, 1.2]} pos={[0, 1.56, 0]} color={P.clayDeep} />
        <Box size={[0.6, 0.45, 0.02]} pos={[0, 0.95, 0.51]} color={P.warmLight} lit={1.6} />
      </group>

      {feet.map(([fx, fz], i) => {
        const [wx, wz] = localToWorld(RX, RZ, RROT, fx, fz)
        return <Collide key={i} x={wx} z={wz} r={0.55} />
      })}
      <Collide x={booth[0]} z={booth[1]} r={0.8} />
    </group>
  )
}
