import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { gust } from '../core/wind'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { PARTICLE_SHARE, quality } from '../core/quality'
import { glow } from '../core/materials'
import { occupied } from '../interact/activities'
import { sim } from '../sim/core'
import { rng } from './util'

interface Source {
  x: number
  y: number
  z: number
  /** Hearth / fireplace activity ids that thicken this chimney's smoke while an NPC is warming up nearby. */
  warmIds?: readonly string[]
}

const PUFFS = 6
const EMBERS = 5

const ALL_SMOKE: Source[] = [
  { x: LAYOUT.cocoaHut.x + 0.8, y: 3.9, z: LAYOUT.cocoaHut.z - 0.9 },
  { x: LAYOUT.warmingHut.x + 0.6, y: 2.8, z: LAYOUT.warmingHut.z, warmIds: ['warming-hut', 'warming-hut-bench'] },
  { x: LAYOUT.imagawayakiCart.x, y: 1.9, z: LAYOUT.imagawayakiCart.z },
  { x: LAYOUT.pub.x - 1.5, y: 6.4, z: LAYOUT.pub.z + 1, warmIds: ['pub-fire'] },
  { x: LAYOUT.christmasHouse.x + 2.5, y: 5.4, z: LAYOUT.christmasHouse.z - 1.5, warmIds: ['fireplace'] },
  { x: LAYOUT.firePit.x, y: 0.9, z: LAYOUT.firePit.z, warmIds: ['fire-pit-0', 'fire-pit-2', 'fire-pit-east'] },
  { x: LAYOUT.chestnutCart.x + 0.45, y: 1.9, z: LAYOUT.chestnutCart.z - 0.25 }, // the drum's chimney pipe (cart rotY 0)
  ...LAYOUT.yatai
    .filter((y) => y.kind === 'yakitori' || y.kind === 'takoyaki' || y.kind === 'oden')
    .slice(0, 5)
    .map((y) => ({ x: y.x, y: 2.9, z: y.z })),
  ...LAYOUT.izakayas.filter((_, i) => i % 4 === 0).map((i) => ({ x: i.x + 0.8, y: 3.9, z: i.z })),
]

function isHearthStoked(src: Source): boolean {
  if (!src.warmIds) return false
  for (const id of src.warmIds) {
    const npcId = occupied.get(id)
    if (!npcId) continue
    const a = sim.agents.get(npcId)
    if (a && Math.hypot(a.x - src.x, a.z - src.z) < 5.5) return true
  }
  for (const a of sim.agents.values()) {
    if (a.gone) continue
    if (!a.moving && a.emote === 'warm' && Math.hypot(a.x - src.x, a.z - src.z) < 4.5) return true
  }
  return false
}

const ALL_EMBERS: Source[] = [
  { x: LAYOUT.warmingHut.x + 0.6, y: 2.8, z: LAYOUT.warmingHut.z },
  { x: LAYOUT.pub.x - 1.5, y: 6.4, z: LAYOUT.pub.z + 1 },
  { x: LAYOUT.cocoaHut.x + 0.8, y: 3.9, z: LAYOUT.cocoaHut.z - 0.9 },
  { x: LAYOUT.imagawayakiCart.x, y: 1.9, z: LAYOUT.imagawayakiCart.z },
  { x: LAYOUT.firePit.x, y: 0.5, z: LAYOUT.firePit.z },
]

/** Chimney and grill smoke columns that lean with the wind, plus a few embers drifting off the fires. No colliders. */
export function Smoke({ bounds }: { bounds?: Bounds }) {
  const SMOKE = useMemo(() => ALL_SMOKE.filter((s) => inBounds(bounds, s.x, s.z)), [bounds])
  const EMBER_SRC = useMemo(() => ALL_EMBERS.filter((s) => inBounds(bounds, s.x, s.z)), [bounds])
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
  }, [SMOKE, EMBER_SRC])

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
  const smokeMatRef = useRef(smokeMat)
  const hearthBoostRef = useRef<Float32Array | null>(null)
  const hearthPhaseRef = useRef<Float32Array | null>(null)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    const g = gust(t)
    const calm = motion.reduced ? 0.5 : 1
    const share = PARTICLE_SHARE[quality.level] ?? 1
    const sm = smokeRef.current
    if (sm) {
      const hearthBoost = (hearthBoostRef.current ??= new Float32Array(SMOKE.length))
      const hearthPhase = (hearthPhaseRef.current ??= new Float32Array(SMOKE.length))
      let maxBoost = 0
      for (let si = 0; si < SMOKE.length; si++) {
        const src = SMOKE[si] as Source
        const target = isHearthStoked(src) ? 1 : 0
        const prev = hearthBoost[si] ?? 0
        const next = prev + (target - prev) * Math.min(1, dt * 1.5)
        hearthBoost[si] = next
        hearthPhase[si] = (hearthPhase[si] ?? 0) + dt * calm * (1 + next * 0.35)
        if (next > maxBoost) maxBoost = next
      }
      smokeMatRef.current.opacity = 0.22 + maxBoost * 0.08
      const n = SMOKE.length * PUFFS
      const active = Math.floor(n * share)
      for (let i = 0; i < active; i++) {
        const si = Math.floor(i / PUFFS)
        const src = SMOKE[si] as Source
        const b = hearthBoost[si] ?? 0
        const a = (smokeSeed[i * 3] as number) * 6.28
        const sp = 0.07 + (smokeSeed[i * 3 + 1] as number) * 0.04
        const u = ((hearthPhase[si] ?? 0) * sp + (i % PUFFS) / PUFFS + (smokeSeed[i * 3 + 2] as number) * 0.1) % 1
        const lean = u * u * (0.8 + g * 3.2)
        p.set(
          src.x + lean + Math.sin(t * 0.7 + a) * 0.12 * u,
          src.y + u * (3.2 + b * 0.8),
          src.z + lean * 0.35 + Math.cos(t * 0.6 + a) * 0.1 * u,
        )
        const k = Math.sin(Math.PI * u) * (0.12 + u * 0.4) * (1 + b * 0.55)
        s.setScalar(Math.max(0.001, k))
        sm.setMatrixAt(i, m.compose(p, q, s))
      }
      sm.count = active
      sm.instanceMatrix.needsUpdate = true
    }
    const em = emberRef.current
    if (em) {
      const n = EMBER_SRC.length * EMBERS
      const active = Math.floor(n * share)
      for (let i = 0; i < active; i++) {
        const src = EMBER_SRC[Math.floor(i / EMBERS)] as Source
        const a = (emberSeed[i * 3] as number) * 6.28
        const u = (t * (0.18 + (emberSeed[i * 3 + 1] as number) * 0.15) * calm + (emberSeed[i * 3 + 2] as number)) % 1
        const lean = u * (0.6 + g * 2.5)
        p.set(src.x + lean + Math.sin(t * 2 + a) * 0.2 * u, src.y + 0.2 + u * 2.4, src.z + Math.cos(t * 1.7 + a) * 0.25 * u)
        s.setScalar(Math.max(0.001, 1 - u * u))
        em.setMatrixAt(i, m.compose(p, q, s))
      }
      em.count = active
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
