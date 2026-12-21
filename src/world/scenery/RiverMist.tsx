import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { gust } from '../core/wind'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { quality } from '../core/quality'
import { rng } from './util'

const COUNT = 14
const HALF = 50

/** Soft wisps of cold mist sliding over the river, drifting east and thickening a little in gusts. */
export function RiverMist() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const { geo, mat, seeds } = useMemo(() => {
    const r = rng(909)
    const seeds = Array.from({ length: COUNT }, (_, i) => ({
      x: r() * HALF * 2 - HALF,
      z: LAYOUT.river.z + (r() - 0.5) * (LAYOUT.river.width - 1.5),
      y: -0.3 + i * 0.012,
      sp: 0.15 + r() * 0.2,
      w: 4 + r() * 5,
      d: 0.9 + r() * 0.9,
      ph: r() * 6.28,
    }))
    return {
      geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      mat: new THREE.MeshBasicMaterial({ color: P.snow, transparent: true, opacity: 0.1, depthWrite: false }),
      seeds,
    }
  }, [])
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime
    const g = gust(t)
    const calm = motion.reduced ? 0.3 : 1
    const count = quality.level === 0 ? 6 : COUNT
    for (let i = 0; i < count; i++) {
      const w = seeds[i]
      if (!w) continue
      const x = ((((w.x + t * w.sp * calm * (1 + g * 2) + HALF) % (HALF * 2)) + HALF * 2) % (HALF * 2)) - HALF
      const pulse = 0.8 + 0.2 * Math.sin(t * 0.2 + w.ph)
      p.set(x, w.y, w.z)
      s.set(w.w * pulse, 1, w.d * pulse)
      mesh.setMatrixAt(i, m.compose(p, q, s))
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={ref} args={[geo, mat, COUNT]} frustumCulled={false} />
}
