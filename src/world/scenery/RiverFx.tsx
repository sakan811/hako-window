import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { quality } from '../core/quality'
import { rng } from './util'

const WATER_Y = -0.45
const HALF = 50
const FLOES = 9
const GLITTER = 28
const PIER_RINGS = 3

/** Slow ice floes bobbing east on the river, moon glitter, and gentle animated ripples around the bridge piers. */
export function RiverFx() {
  const floeRef = useRef<THREE.InstancedMesh>(null)
  const glitRef = useRef<THREE.InstancedMesh>(null)
  const pierRingRefs = useRef<(THREE.Mesh | null)[]>([])
  const { floeGeo, glitGeo, pierRingGeo, pierRingMats, floes, glit } = useMemo(() => {
    const r = rng(5150)
    const floes = Array.from({ length: FLOES }, () => ({
      x: r() * HALF * 2 - HALF,
      z: LAYOUT.river.z + (r() - 0.5) * 4.5,
      sp: 0.12 + r() * 0.12,
      s: 0.5 + r() * 0.6,
      rot: r() * 6.28,
      ph: r() * 6.28,
    }))
    // glitter clusters in a loose column below the moon (toward the camera side of the water)
    const glit = Array.from({ length: GLITTER }, () => ({
      x: 6 + (r() - 0.5) * 8,
      z: LAYOUT.river.z + (r() - 0.5) * 6,
      ph: r() * 6.28,
      sp: 1.5 + r() * 2.5,
    }))
    const pierRingMats = Array.from(
      { length: PIER_RINGS },
      () =>
        new THREE.MeshBasicMaterial({
          color: P.waterLight,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        }),
    )
    return {
      floeGeo: new THREE.CylinderGeometry(1, 1.1, 0.08, 7).scale(1, 1, 0.7),
      glitGeo: new THREE.PlaneGeometry(0.22, 0.05).rotateX(-Math.PI / 2),
      pierRingGeo: new THREE.RingGeometry(0.92, 1.0, 28).rotateX(-Math.PI / 2),
      pierRingMats,
      floes,
      glit,
    }
  }, [])
  useEffect(
    () => () => {
      floeGeo.dispose()
      glitGeo.dispose()
      pierRingGeo.dispose()
      for (const mat of pierRingMats) mat.dispose()
    },
    [floeGeo, glitGeo, pierRingGeo, pierRingMats],
  )
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  const ax = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const pierRingMatsRef = useRef(pierRingMats)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const calm = motion.reduced ? 0.3 : 1
    const fm = floeRef.current
    if (fm) {
      const floeCount = quality.level === 0 ? 4 : FLOES
      for (let i = 0; i < floeCount; i++) {
        const f = floes[i]
        if (!f) continue
        const x = ((((f.x + t * f.sp * calm + HALF) % (HALF * 2)) + HALF * 2) % (HALF * 2)) - HALF
        p.set(x, WATER_Y + 0.03 + Math.sin(t * 0.9 + f.ph) * 0.015 * calm, f.z)
        q.setFromAxisAngle(ax, f.rot + t * 0.03 * calm)
        s.set(f.s, 1, f.s)
        fm.setMatrixAt(i, m.compose(p, q, s))
      }
      fm.count = floeCount
      fm.instanceMatrix.needsUpdate = true
    }
    const gm = glitRef.current
    if (gm) {
      const glitCount = quality.level === 0 ? 10 : quality.level === 1 ? 18 : GLITTER
      q.identity()
      for (let i = 0; i < glitCount; i++) {
        const g = glit[i]
        if (!g) continue
        const k = Math.max(0, Math.sin(t * g.sp + g.ph))
        p.set(g.x + Math.sin(t * 0.4 + g.ph) * 0.3, WATER_Y + 0.1, g.z)
        s.set(k * k + 0.001, 1, 1)
        gm.setMatrixAt(i, m.compose(p, q, s))
      }
      gm.count = glitCount
      gm.instanceMatrix.needsUpdate = true
    }
    // Gentle expanding water ripples around each bridge pier
    for (let ringIdx = 0; ringIdx < PIER_RINGS; ringIdx++) {
      const phase = (t * 0.24 * calm + ringIdx / PIER_RINGS) % 1
      const radius = 2.15 + phase * 1.45
      const mat = pierRingMatsRef.current[ringIdx]
      if (mat) mat.opacity = Math.sin(phase * Math.PI) * 0.42
      for (let pIdx = 0; pIdx < LAYOUT.bridge.towerXs.length; pIdx++) {
        const mesh = pierRingRefs.current[pIdx * PIER_RINGS + ringIdx]
        if (mesh) mesh.scale.set(radius, 1, radius * 0.92)
      }
    }
  })

  return (
    <group>
      <instancedMesh ref={floeRef} args={[floeGeo, pencil(P.snow, { kind: 'snow' }), FLOES]} frustumCulled={false} />
      <instancedMesh ref={glitRef} args={[glitGeo, glow(P.coolLight, 1.6), GLITTER]} frustumCulled={false} />
      {LAYOUT.bridge.towerXs.map((tx, pIdx) =>
        Array.from({ length: PIER_RINGS }, (_, ringIdx) => (
          <mesh
            key={`${tx}_${ringIdx}`}
            ref={(el) => {
              pierRingRefs.current[pIdx * PIER_RINGS + ringIdx] = el
            }}
            geometry={pierRingGeo}
            material={pierRingMats[ringIdx]}
            position={[tx, WATER_Y + 0.032 + ringIdx * 0.013, LAYOUT.bridge.z]}
          />
        )),
      )}
    </group>
  )
}
