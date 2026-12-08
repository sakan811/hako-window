import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { gust } from '../core/wind'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { PARTICLE_SHARE, quality } from '../core/quality'
import { glow } from '../core/materials'
import { rng } from './util'

interface Source {
  x: number
  y: number
  z: number
}

const PUFFS = 6
const EMBERS = 5

const SMOKE: Source[] = [
  { x: LAYOUT.cocoaHut.x, y: 3.0, z: LAYOUT.cocoaHut.z },
  { x: LAYOUT.warmingHut.x + 0.6, y: 2.8, z: LAYOUT.warmingHut.z },
  { x: LAYOUT.imagawayakiCart.x, y: 1.9, z: LAYOUT.imagawayakiCart.z },
  { x: LAYOUT.pub.x - 1.5, y: 6.4, z: LAYOUT.pub.z + 1 },
  { x: LAYOUT.firePit.x, y: 0.9, z: LAYOUT.firePit.z },
  { x: LAYOUT.chestnutCart.x + 0.45, y: 1.9, z: LAYOUT.chestnutCart.z - 0.25 }, // the drum's chimney pipe (cart rotY 0)
  ...LAYOUT.yatai
    .filter((y) => y.kind === 'yakitori' || y.kind === 'takoyaki' || y.kind === 'oden')
    .slice(0, 5)
    .map((y) => ({ x: y.x, y: 2.9, z: y.z })),
  ...LAYOUT.izakayas.filter((_, i) => i % 4 === 0).map((i) => ({ x: i.x + 0.8, y: 3.9, z: i.z })),
]

const EMBER_SRC: Source[] = [
  { x: LAYOUT.warmingHut.x + 0.6, y: 2.8, z: LAYOUT.warmingHut.z },
  { x: LAYOUT.pub.x - 1.5, y: 6.4, z: LAYOUT.pub.z + 1 },
  { x: LAYOUT.cocoaHut.x, y: 3.0, z: LAYOUT.cocoaHut.z },
  { x: LAYOUT.imagawayakiCart.x, y: 1.9, z: LAYOUT.imagawayakiCart.z },
  { x: LAYOUT.firePit.x, y: 0.5, z: LAYOUT.firePit.z },
]

/** Chimney and grill smoke columns that lean with the wind, plus a few embers drifting off the fires. No colliders. */
export function Smoke() {
  const smokeRef = useRef<THREE.InstancedMesh>(null)
  const emberRef = useRef<THREE.InstancedMesh>(null)

  const { smokeGeo, smokeMat, emberGeo, smokeSeed, emberSeed } = useMemo(() => {
    const r = rng(77)
    const mk = (n: number) => {
      const a = new Float32Array(n * 3)
      for (let i = 0; i < a.length; i++) a[i] = r()
      return a
    }
    return {
      smokeGeo: new THREE.IcosahedronGeometry(1, 0),
      smokeMat: new THREE.MeshBasicMaterial({
        color: P.snow,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
      emberGeo: new THREE.OctahedronGeometry(0.035, 0),
      smokeSeed: mk(SMOKE.length * PUFFS),
      emberSeed: mk(EMBER_SRC.length * EMBERS),
    }
  }, [])

  useEffect(
    () => () => {
      smokeGeo.dispose()
      smokeMat.dispose()
      emberGeo.dispose()
    },
    [smokeGeo, smokeMat, emberGeo],
  )

  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const g = gust(t)
    const calm = motion.reduced ? 0.5 : 1
    const share = PARTICLE_SHARE[quality.level] ?? 1
    const sm = smokeRef.current
    if (sm) {
      const n = SMOKE.length * PUFFS
      for (let i = 0; i < n; i++) {
        const src = SMOKE[Math.floor(i / PUFFS)] as Source
        const a = (smokeSeed[i * 3] as number) * 6.28
        const sp = (0.07 + (smokeSeed[i * 3 + 1] as number) * 0.04) * calm
        const u = (t * sp + (i % PUFFS) / PUFFS + (smokeSeed[i * 3 + 2] as number) * 0.1) % 1
        const lean = u * u * (0.8 + g * 3.2)
        p.set(
          src.x + lean + Math.sin(t * 0.7 + a) * 0.12 * u,
          src.y + u * 3.2,
          src.z + lean * 0.35 + Math.cos(t * 0.6 + a) * 0.1 * u,
        )
        const k = Math.sin(Math.PI * u) * (0.12 + u * 0.4)
        s.setScalar(Math.max(0.001, k))
        sm.setMatrixAt(i, m.compose(p, q, s))
      }
      sm.count = Math.floor(n * share)
      sm.instanceMatrix.needsUpdate = true
    }
    const em = emberRef.current
    if (em) {
      const n = EMBER_SRC.length * EMBERS
      for (let i = 0; i < n; i++) {
        const src = EMBER_SRC[Math.floor(i / EMBERS)] as Source
        const a = (emberSeed[i * 3] as number) * 6.28
        const u = (t * (0.18 + (emberSeed[i * 3 + 1] as number) * 0.15) * calm + (emberSeed[i * 3 + 2] as number)) % 1
        const lean = u * (0.6 + g * 2.5)
        p.set(src.x + lean + Math.sin(t * 2 + a) * 0.2 * u, src.y + 0.2 + u * 2.4, src.z + Math.cos(t * 1.7 + a) * 0.25 * u)
        s.setScalar(Math.max(0.001, 1 - u * u))
        em.setMatrixAt(i, m.compose(p, q, s))
      }
      em.count = Math.floor(n * share)
      em.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <instancedMesh ref={smokeRef} args={[smokeGeo, smokeMat, SMOKE.length * PUFFS]} frustumCulled={false} />
      <instancedMesh
        ref={emberRef}
        args={[emberGeo, glow(P.ember, 2.2), EMBER_SRC.length * EMBERS]}
        frustumCulled={false}
      />
    </group>
  )
}
