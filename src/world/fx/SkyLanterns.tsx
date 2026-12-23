import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { motion } from '../core/motion'
import { quality, PARTICLE_SHARE } from '../core/quality'
import { LAYOUT } from '../core/layout'
import { eventSignals } from '../core/events'
import { debug } from '../core/debug'
import { rabbit } from '../core/rabbit'
import { day } from '../core/daycycle'

const MAX = 9
/** extra slots for the late-phase release (core/events.ts 'lantern-release'): a cluster let go together from the hall plaza */
const CLUSTER = 7
const TOTAL = MAX + CLUSTER
const LIFE = 46
const RISE = 0.32
const TOP = 3

/** A few glowing paper sky lanterns that drift up and away from the Tokyo side, one after another, plus a cluster let go together in the late phase. */
export function SkyLanterns() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const st = useRef({
    born: Float32Array.from({ length: TOTAL }, (_, i) => (i < MAX ? -(i / MAX) * LIFE : -1e9)),
    x: new Float32Array(TOTAL),
    z: new Float32Array(TOTAL),
    ph: new Float32Array(TOTAL),
    ready: false,
    released: 0,
  })
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.34, 0.22, 0.5, 8, 1, true)
    return g
  }, [])
  const mat = useMemo(() => {
    // glow() is cached and shared (domed hall, lamps, bridge...): clone before changing side.
    const m = glow(P.warmLight, 2.2).clone()
    m.side = THREE.DoubleSide
    return m
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  useEffect(() => () => mat.dispose(), [mat])

  const respawn = (i: number, t: number) => {
    const s = st.current
    const sh = LAYOUT.shrine
    s.born[i] = t
    s.x[i] = sh.x - 22 + Math.random() * 18
    s.z[i] = 2 + Math.random() * 26
    s.ph[i] = Math.random() * 6.28
  }

  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    const s = st.current
    if (!s.ready) {
      s.ready = true
      for (let i = 0; i < MAX; i++) {
        const b = s.born[i] as number
        respawn(i, b)
      }
    }
    if (s.released !== eventSignals.lanterns) {
      // a cluster rises together from the hall plaza, staggered a breath apart, and drifts north-west over the hallway
      s.released = eventSignals.lanterns
      const hall = LAYOUT.marketHall
      for (let j = 0; j < CLUSTER; j++) {
        const i = MAX + j
        s.born[i] = t + j * 0.45
        s.x[i] = hall.x + 1.5 + (Math.random() - 0.5) * 3
        s.z[i] = hall.z - hall.depth / 2 - 4 + (Math.random() - 0.5) * 2.5
        s.ph[i] = Math.random() * 6.28
      }
    }
    const held = debug.hold?.lanterns
    if (held !== undefined && s.released > 0) for (let j = 0; j < CLUSTER; j++) s.born[MAX + j] = t - held + j * 0.45
    const share = Math.max(1, Math.round(MAX * PARTICLE_SHARE[quality.level]))
    const clusterShare = Math.max(4, Math.round(CLUSTER * PARTICLE_SHARE[quality.level]))
    const slow = motion.reduced ? 0.5 : 1
    let dirty = false
    for (let i = 0; i < TOTAL; i++) {
      const cluster = i >= MAX
      // the single lanterns rise over Tokyo, the cluster over the hall plaza: drawn only where that ground is
      const here = rabbit.section === '' || rabbit.section === (cluster ? 'hall' : 'tokyo')
      const shown = cluster ? i - MAX < clusterShare : i < share
      if (!shown) {
        if (s.born[i] === -1e10) continue
        s.born[i] = -1e10
        dummy.scale.setScalar(0.0001)
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
        dirty = true
        continue
      }
      if (!cluster && t - (s.born[i] as number) > LIFE) respawn(i, t)
      // clamped, so idle cluster slots (born far in the past or the future) stay at their spawn point, not at x = -1e8
      const age = Math.min(LIFE, Math.max(0, (t - (s.born[i] as number)) * slow))
      const k = age / LIFE
      // fades in over the first and out over the last few seconds by scaling
      const vis = here && k > 0 && k < 1 ? Math.min(1, k * 12, (1 - k) * 8) : 0
      dummy.position.set(
        (s.x[i] as number) - age * 0.22 + Math.sin(age * 0.5 + (s.ph[i] as number)) * 0.5,
        TOP + age * RISE + Math.sin(age * 1.3 + (s.ph[i] as number)) * 0.08,
        (s.z[i] as number) - age * 0.18,
      )
      dummy.rotation.set(0, (s.ph[i] as number) + age * 0.15, 0)
      // only seen in the dark, like the release itself (core/events.ts)
      dummy.scale.setScalar(Math.max(0.0001, vis * day.lamp) * (1 - k * 0.3))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      dirty = true
    }
    if (dirty) m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geo, mat, TOTAL]} frustumCulled={false} />
}
