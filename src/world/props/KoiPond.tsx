import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, rng, xf } from '../scenery/util'
import { Box } from './parts'

const ROCKS = 16
const KOI = [
  { a: 0.5, r: 1.1, c: P.carrot },
  { a: 2.4, r: 0.8, c: P.cream },
  { a: 4.1, r: 1.3, c: P.red },
]

/** Frozen koi pond: pale ice, a ring of rocks, a few fish shapes under the surface and a small red arched bridge. Walkable. */
export function KoiPond() {
  const { x, z, r } = LAYOUT.pond
  const rocks = useMemo(() => {
    const rand = rng(88)
    const rockMs: THREE.Matrix4[] = []
    for (let i = 0; i < ROCKS; i++) {
      const a = (i / ROCKS) * Math.PI * 2 + rand() * 0.2
      const d = r + 0.1 + rand() * 0.25
      const s = 0.22 + rand() * 0.2
      rockMs.push(xf(Math.cos(a) * d, s * 0.35, Math.sin(a) * d, { sx: s * 1.3, sy: s * 0.8, sz: s, ry: rand() * Math.PI }))
    }
    return instanced(new THREE.IcosahedronGeometry(1, 0), pencil(P.stoneShade), rockMs)
  }, [r])
  const iceGeo = useMemo(() => new THREE.CylinderGeometry(r, r, 0.08, 24), [r])
  const sheenGeo = useMemo(() => new THREE.CylinderGeometry(r - 0.25, r - 0.25, 0.01, 24), [r])
  const fishGeo = useMemo(() => new THREE.SphereGeometry(1, 8, 5), [])
  const snowGeo = useMemo(() => new THREE.SphereGeometry(1, 7, 4).scale(1, 0.25, 1), [])

  const koiRefs = useRef<Array<THREE.Mesh | null>>([])

  useFrame(({ clock }) => {
    const speed = motion.reduced ? 0.08 : 0.25
    const t = clock.elapsedTime * speed
    for (let i = 0; i < KOI.length; i++) {
      const k = KOI[i]
      const mesh = koiRefs.current[i]
      if (!k || !mesh) continue
      const a = k.a + t * (i % 2 === 0 ? 1 : -0.8)
      mesh.position.set(Math.cos(a) * k.r, 0.1, Math.sin(a) * k.r)
      mesh.rotation.y = -a + (i % 2 === 0 ? 0 : Math.PI)
    }
  })

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={iceGeo} material={pencil(P.coolLight)} position={[0, 0.04, 0]} receiveShadow />
      <mesh geometry={sheenGeo} material={glow(P.coolLight, 0.8)} position={[0, 0.085, 0]} />
      {KOI.map((k, i) => (
        <mesh
          key={i}
          ref={(el) => {
            koiRefs.current[i] = el
          }}
          geometry={fishGeo}
          material={pencil(k.c)}
          position={[Math.cos(k.a) * k.r, 0.1, Math.sin(k.a) * k.r]}
          rotation={[0, -k.a, 0]}
          scale={[0.42, 0.03, 0.17]}
        />
      ))}
      <primitive object={rocks} />
      <mesh geometry={snowGeo} material={pencil(P.snow)} position={[-r + 0.15, 0.36, 0.4]} scale={0.35} />

      {/* arched bridge along x: stepped planks rising to the middle, red rails */}
      {[-1.1, -0.65, -0.2, 0.2, 0.65, 1.1].map((px, i) => {
        const h = [0.16, 0.34, 0.48, 0.48, 0.34, 0.16][i] ?? 0.2
        return <Box key={px} size={[0.5, 0.1, 1.0]} pos={[px, h, 0]} color={P.vermilion} />
      })}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box size={[0.1, 0.1, 0.1]} pos={[-1.35, 0.62, s * 0.5]} color={P.vermilion} />
          <Box size={[0.1, 0.1, 0.1]} pos={[1.35, 0.62, s * 0.5]} color={P.vermilion} />
          {[-1.0, -0.45, 0, 0.45, 1.0].map((px, i) => (
            <Box key={px} size={[0.08, 0.35, 0.08]} pos={[px, [0.44, 0.58, 0.74, 0.58, 0.44][i] ?? 0.5, s * 0.5]} color={P.vermilion} />
          ))}
          <Box size={[2.6, 0.07, 0.07]} pos={[0, 0.95, s * 0.5]} color={P.vermilion} rot={[0, 0, 0]} />
          <Box size={[2.7, 0.04, 0.12]} pos={[0, 1.0, s * 0.5]} color={P.snow} />
        </group>
      ))}
    </group>
  )
}
