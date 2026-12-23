import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'
import { Box, Collide, Cyl, Dots, ringPoints } from './parts'
import type { V3 } from './parts'
import { rideClock } from './rideState'

const SEATS = 10
const STRIPES = 12
const BASE_R = 2.3
const RIM_R = 2.2 // seat pivots sit on the crown rim at this radius
const CHAIN_L = 6.0 // pivot to seat, metres
const CROWN_DROP = 0.6 // crown sits this far below the top of the mast
const SPIN = 0.35 // crown rotation, rad/s
const TILT = 0.35 // resting outward swing of the seats, rad
const SEAT_COLORS = [P.clay, P.teal, P.gold, P.plum, P.pink]

const BASE_BULBS = ringPoints(16, BASE_R - 0.1, 0.34)
const CROWN_BULBS = ringPoints(20, RIM_R, 0.03)

/** Four bulb strings spiralling up the mast. */
function mastBulbs(top: number): V3[] {
  const out: V3[] = []
  for (let k = 0; k < 4; k++) {
    const n = 32
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const y = 0.8 + t * (top - 0.8)
      const a = t * Math.PI * 3 + (k * Math.PI) / 2
      out.push([Math.cos(a) * 0.2, y, Math.sin(a) * 0.2])
    }
  }
  return out
}

/** Swing-tower ride: a striped base, a slowly turning crown and ten swinging seats. */
export function StarFlyer() {
  const { x, z, height: H } = LAYOUT.starFlyer
  const crownY = H - CROWN_DROP
  const crownRef = useRef<THREE.Group>(null)
  const wedges = useMemo(
    () =>
      Array.from(
        { length: STRIPES },
        (_, i) =>
          new THREE.CylinderGeometry(BASE_R, BASE_R, 0.3, 10, 1, false, (i * Math.PI * 2) / STRIPES, (Math.PI * 2) / STRIPES),
      ),
    [],
  )
  const rimGeo = useMemo(() => new THREE.TorusGeometry(RIM_R, 0.07, 6, 40), [])
  const bulbs = useMemo(() => mastBulbs(crownY), [crownY])

  useFrame(({ clock }, dt) => {
    if (useWorld.getState().photoPaused) return
    if (crownRef.current) {
      crownRef.current.rotation.y += Math.min(dt, 0.05) * SPIN * (motion.reduced ? 0.3 : 1)
      rideClock.flyer = crownRef.current.rotation.y
    }
    rideClock.elapsed = clock.elapsedTime
  })

  return (
    <group position={[x, 0, z]}>
      <Collide x={x} z={z} r={2.5} />

      {/* striped base platform */}
      {wedges.map((g, i) => (
        <mesh key={i} geometry={g} material={pencil(i % 2 === 0 ? P.tangerine : P.beige)} position={[0, 0.15, 0]} receiveShadow />
      ))}
      <Dots points={BASE_BULBS} material={glow(P.warmLight, 2.5)} radius={0.06} />

      {/* central mast with a gold finial, and bulb strings */}
      <Cyl r={0.14} h={H} pos={[0, H / 2, 0]} color={P.iron} seg={8} />
      <Cyl r={0.1} h={0.6} pos={[0, H + 0.3, 0]} color={P.gold} seg={6} />
      <Dots points={bulbs} material={glow(P.warmLight, 2.2)} radius={0.045} />

      {/* rotating crown: gold rim, spokes, bulb ring and the seats */}
      <group ref={crownRef} userData={RIGID} position={[0, crownY, 0]}>
        <mesh geometry={rimGeo} material={pencil(P.gold)} rotation={[Math.PI / 2, 0, 0]} castShadow />
        {[0, 1, 2, 3].map((k) => {
          const a = (k / 4) * Math.PI * 2
          return (
            <Box
              key={k}
              size={[RIM_R, 0.06, 0.06]}
              pos={[(Math.cos(a) * RIM_R) / 2, 0, (Math.sin(a) * RIM_R) / 2]}
              rot={[0, -a, 0]}
              color={P.gold}
            />
          )
        })}
        <Dots points={CROWN_BULBS} material={glow(P.coolLight, 2.5)} radius={0.06} />
        {Array.from({ length: SEATS }, (_, i) => (
          <Seat key={i} index={i} color={SEAT_COLORS[i % SEAT_COLORS.length] ?? P.clay} />
        ))}
      </group>
    </group>
  )
}

/**
 * One seat on a pivot at the crown rim. The pivot yaws to face outward and tilts
 * out; the seat counter-tilts so it stays level. Chains are one instancedMesh.
 */
function Seat({ index, color }: { index: number; color: string }) {
  const a = (index / SEATS) * Math.PI * 2
  const pivot = useRef<THREE.Group>(null)
  const seat = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (useWorld.getState().photoPaused) return
    const tilt = TILT + (motion.reduced ? 0.015 : 0.05) * Math.sin(clock.elapsedTime * 1.6 + index * 0.7)
    pivot.current?.rotation.set(0, -a, tilt, 'YZX')
    seat.current?.rotation.set(0, 0, -tilt)
  })

  return (
    <group ref={pivot} userData={RIGID} position={[Math.cos(a) * RIM_R, 0, Math.sin(a) * RIM_R]}>
      <Chains length={CHAIN_L - 0.1} />
      <group ref={seat} userData={RIGID} position={[0, -CHAIN_L, 0]}>
        <Box size={[0.9, 0.08, 0.7]} pos={[0, 0.04, 0]} color={color} />
        <Box size={[0.08, 0.6, 0.7]} pos={[-0.41, 0.34, 0]} color={color} />
      </group>
    </group>
  )
}

/** Two chains hanging from a pivot, one instancedMesh. */
function Chains({ length }: { length: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.CylinderGeometry(0.025, 0.025, 1, 4), [])
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const scale = new THREE.Vector3(1, length, 1)
    ;[-0.3, 0.3].forEach((zo, i) => {
      m.compose(new THREE.Vector3(0, -length / 2, zo), q, scale)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [length, geo])
  return <instancedMesh ref={ref} args={[geo, pencil(P.iron), 2]} />
}
