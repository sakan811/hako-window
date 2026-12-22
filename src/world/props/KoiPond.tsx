import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LIVE } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from '../scenery/util'
import { Box, Collide } from './parts'

const ROCKS = 16
const KOI = [
  { a: 0.5, rx: 1.15, rz: 0.85, freq: 1.0, c: P.carrot },
  { a: 2.4, rx: 0.8, rz: 1.1, freq: -0.85, c: P.cream },
  { a: 4.1, rx: 1.35, rz: 1.05, freq: 0.72, c: P.tangerine },
  { a: 1.4, rx: 0.55, rz: 0.6, freq: -1.1, c: P.clay },
  { a: 5.2, rx: 1.5, rz: 0.7, freq: 0.9, c: P.cream },
  { a: 3.3, rx: 0.95, rz: 1.35, freq: -0.6, c: P.carrot },
]
const RIPPLE_COUNT = 3
// bridge railing: [x, foot, top] of each post (the end posts stand in the pond, the others on the planks); the rail runs from top to top
const BRIDGE_POSTS = [[-1.35, 0, 0.62], [-1, 0.26, 0.7], [-0.45, 0.4, 0.84], [0, 0.54, 0.92], [0.45, 0.4, 0.84], [1, 0.26, 0.7], [1.35, 0, 0.62]] as const
const BRIDGE_RAILS = BRIDGE_POSTS.slice(1).map(([bx, , by], i) => {
  const [ax, , ay] = BRIDGE_POSTS[i]!
  return { x: (ax + bx) / 2, y: (ay + by) / 2, len: Math.hypot(bx - ax, by - ay) + 0.04, tilt: Math.atan2(by - ay, bx - ax) }
})

/** Frozen koi pond: pale ice, a ring of rocks, swimming koi with wagging tails, ripples and a small red arched bridge. Walkable. */
export function KoiPond() {
  const { x, z, r } = LAYOUT.pond
  const rocks = useMemo(() => {
    const rand = rng(88)
    const rockMs: THREE.Matrix4[] = []
    const blockers: { x: number; z: number; r: number }[] = []
    for (let i = 0; i < ROCKS; i++) {
      const a = (i / ROCKS) * Math.PI * 2 + rand() * 0.2
      const d = r + 0.1 + rand() * 0.25
      const s = 0.22 + rand() * 0.2
      // rocks collide except at the two bridge landings (bridge runs along x)
      if (Math.abs(Math.sin(a)) > 0.45) blockers.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: s * 1.1 })
      rockMs.push(xf(Math.cos(a) * d, s * 0.35, Math.sin(a) * d, { sx: s * 1.3, sy: s * 0.8, sz: s, ry: rand() * Math.PI }))
    }
    return { mesh: instanced(new THREE.IcosahedronGeometry(1, 0), pencil(P.stoneShade), rockMs), blockers }
  }, [r])
  const iceGeo = useMemo(() => new THREE.CylinderGeometry(r, r, 0.08, 24), [r])
  const sheenGeo = useMemo(() => new THREE.CylinderGeometry(r - 0.28, r - 0.28, 0.012, 24), [r])
  const iceSheetGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 0.012, 7).scale(1, 1, 0.6), [])
  const fishGeo = useMemo(() => new THREE.SphereGeometry(1, 8, 5), [])
  const tailGeo = useMemo(() => new THREE.ConeGeometry(0.16, 0.32, 3).rotateZ(Math.PI / 2).scale(1, 0.18, 1), [])
  const rippleGeo = useMemo(() => new THREE.RingGeometry(0.18, 0.24, 24).rotateX(-Math.PI / 2), [])
  const rippleMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: P.snow, transparent: true, opacity: 0.35, depthWrite: false }),
    [],
  )
  const snowGeo = useMemo(() => new THREE.SphereGeometry(1, 7, 4).scale(1, 0.25, 1), [])

  useEffect(
    () => () => {
      rocks.mesh.geometry.dispose()
      iceGeo.dispose()
      sheenGeo.dispose()
      iceSheetGeo.dispose()
      fishGeo.dispose()
      tailGeo.dispose()
      rippleGeo.dispose()
      rippleMat.dispose()
      snowGeo.dispose()
    },
    [rocks, iceGeo, sheenGeo, iceSheetGeo, fishGeo, tailGeo, rippleGeo, rippleMat, snowGeo],
  )

  const koiRefs = useRef<Array<THREE.Group | null>>([])
  const tailRefs = useRef<Array<THREE.Mesh | null>>([])
  const rippleRefs = useRef<Array<THREE.Mesh | null>>([])

  useFrame(({ clock }) => {
    const rawT = clock.elapsedTime
    const speed = motion.reduced ? 0.08 : 0.32
    const t = rawT * speed
    for (let i = 0; i < KOI.length; i++) {
      const k = KOI[i]
      const grp = koiRefs.current[i]
      if (!k || !grp) continue
      const a = k.a + t * k.freq
      const px = Math.cos(a) * k.rx + Math.sin(a * 2.0 + i) * 0.18
      const pz = Math.sin(a) * k.rz + Math.cos(a * 1.5 + i) * 0.15
      const dt = 0.02
      const a2 = k.a + (t + dt) * k.freq
      const nx = Math.cos(a2) * k.rx + Math.sin(a2 * 2.0 + i) * 0.18
      const nz = Math.sin(a2) * k.rz + Math.cos(a2 * 1.5 + i) * 0.15
      grp.position.set(px, 0.125 + i * 0.012, pz)
      grp.rotation.y = -Math.atan2(nz - pz, nx - px)
      const tail = tailRefs.current[i]
      if (tail) tail.rotation.y = Math.sin(rawT * (motion.reduced ? 2.0 : 7.5) + i * 2.1) * 0.42
    }
    for (let i = 0; i < RIPPLE_COUNT; i++) {
      const rm = rippleRefs.current[i]
      if (!rm) continue
      const age = (rawT * 0.35 + i / RIPPLE_COUNT) % 1
      const s = 0.6 + age * 2.2
      rm.scale.set(s, 1, s)
      const k = KOI[i % KOI.length]
      if (k) {
        const a = k.a + Math.floor(rawT * 0.35 + i / RIPPLE_COUNT) * 1.7
        rm.position.set(Math.cos(a) * k.rx * 0.7, 0.128, Math.sin(a) * k.rz * 0.7)
      }
    }
  })

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={iceGeo} material={pencil(P.coolLight)} position={[0, 0.04, 0]} receiveShadow />
      {/* open water under thin ice: a sage-teal disc with a few pale ice sheets drifting on it */}
      <mesh geometry={sheenGeo} material={pencil(P.water)} position={[0, 0.092, 0]} receiveShadow />
      {[
        [-1.1, -0.9, 0.5],
        [1.2, 0.95, 0.4],
        [0.2, 1.45, 0.35],
        [-1.5, 0.6, 0.3],
      ].map(([sx, sz, ss], i) => (
        <mesh key={i} geometry={iceSheetGeo} material={glow(P.coolLight, 0.5)} position={[sx ?? 0, 0.11, sz ?? 0]} scale={[ss ?? 0.4, 1, ss ?? 0.4]} rotation={[0, i * 1.3, 0]} />
      ))}
      {KOI.map((k, i) => (
        <group
          key={i}
          ref={(el) => {
            koiRefs.current[i] = el
          }}
          userData={LIVE}
          position={[Math.cos(k.a) * k.rx, 0.125 + i * 0.012, Math.sin(k.a) * k.rz]}
          rotation={[0, -k.a, 0]}
        >
          <mesh geometry={fishGeo} material={pencil(k.c)} scale={[0.4, 0.05, 0.16]} />
          <mesh
            ref={(el) => {
              tailRefs.current[i] = el
            }}
            geometry={tailGeo}
            material={pencil(k.c)}
            position={[-0.36, 0, 0]}
          />
        </group>
      ))}
      {Array.from({ length: RIPPLE_COUNT }, (_, i) => (
        <mesh
          key={`rip-${i}`}
          ref={(el) => {
            rippleRefs.current[i] = el
          }}
          userData={LIVE}
          geometry={rippleGeo}
          material={rippleMat}
          position={[0, 0.128, 0]}
        />
      ))}
      <primitive object={rocks.mesh} />
      {rocks.blockers.map((b, i) => (
        <Collide key={i} x={x + b.x} z={z + b.z} r={b.r} />
      ))}
      <mesh geometry={snowGeo} material={pencil(P.snow, { kind: 'snow' })} position={[-r + 0.15, 0.36, 0.4]} scale={0.35} />

      {/* arched bridge along x: stepped planks rising above the swimming koi, red rails */}
      {[-1.12, -0.67, -0.22, 0.22, 0.67, 1.12].map((px, i) => {
        const h = [0.22, 0.37, 0.5, 0.5, 0.37, 0.22][i] ?? 0.22
        return <Box key={px} size={[0.43, 0.1, 1.0]} pos={[px, h, 0]} color={P.vermilion} />
      })}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * 0.5]}>
          {BRIDGE_POSTS.map(([px, foot, top]) => (
            <Box key={px} size={[0.08, top - foot, 0.08]} pos={[px, (top + foot) / 2, 0]} color={P.vermilion} />
          ))}
          {BRIDGE_RAILS.map((r) => (
            <group key={r.x} position={[r.x, r.y, 0]} rotation={[0, 0, r.tilt]}>
              <Box size={[r.len, 0.07, 0.07]} pos={[0, 0, 0]} color={P.vermilion} />
              <Box size={[r.len, 0.04, 0.12]} pos={[0, 0.05, 0]} color={P.snow} />
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}
