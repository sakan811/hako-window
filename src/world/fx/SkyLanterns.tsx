import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { glow } from '../core/materials'
import { motion } from '../core/motion'
import { quality, PARTICLE_SHARE } from '../core/quality'
import { LAYOUT } from '../core/layout'

const MAX = 9
const LIFE = 46
const RISE = 0.32
const TOP = 3

/** A few glowing paper sky lanterns that drift up and away from the Tokyo side, one after another. */
export function SkyLanterns() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const st = useRef({
    born: Float32Array.from({ length: MAX }, (_, i) => -(i / MAX) * LIFE),
    x: new Float32Array(MAX),
    z: new Float32Array(MAX),
    ph: new Float32Array(MAX),
    ready: false,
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
    const share = Math.max(1, Math.round(MAX * PARTICLE_SHARE[quality.level]))
    const slow = motion.reduced ? 0.5 : 1
    for (let i = 0; i < MAX; i++) {
      if (t - (s.born[i] as number) > LIFE) respawn(i, t)
      const age = (t - (s.born[i] as number)) * slow
      const k = age / LIFE
      // fades in over the first and out over the last few seconds by scaling
      const vis = i < share && k > 0 ? Math.min(1, k * 12, (1 - k) * 8) : 0
      dummy.position.set(
        (s.x[i] as number) - age * 0.22 + Math.sin(age * 0.5 + (s.ph[i] as number)) * 0.5,
        TOP + age * RISE + Math.sin(age * 1.3 + (s.ph[i] as number)) * 0.08,
        (s.z[i] as number) - age * 0.18,
      )
      dummy.rotation.set(0, (s.ph[i] as number) + age * 0.15, 0)
      dummy.scale.setScalar(Math.max(0.0001, vis) * (1 - k * 0.3))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geo, mat, MAX]} frustumCulled={false} />
}
