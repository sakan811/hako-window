import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, rng, xf } from './util'

const STALKS_PER_GROVE = 14

/** Clusters of bamboo wearing a little snow; instanced stalks, leaf tufts and snow caps. One collider per grove. */
export function BambooGroves() {
  const { stalks, tufts, snow } = useMemo(() => {
    const r = rng(2024)
    const stalkMs: THREE.Matrix4[] = []
    const stalkCols: string[] = []
    const tuftMs: THREE.Matrix4[] = []
    const snowMs: THREE.Matrix4[] = []
    for (const g of LAYOUT.bambooGroves) {
      for (let i = 0; i < STALKS_PER_GROVE; i++) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * g.r
        const px = g.x + Math.cos(a) * d
        const pz = g.z + Math.sin(a) * d
        const h = 3.2 + r() * 2.3
        const lean = (r() - 0.5) * 0.12
        stalkMs.push(xf(px, h / 2, pz, { sy: h, rz: lean, rx: (r() - 0.5) * 0.1 }))
        stalkCols.push(r() < 0.5 ? P.bamboo : P.pineLight)
        tuftMs.push(xf(px + lean * -h * 0.5, h - 0.35, pz, { sx: 1 + r() * 0.5, sy: 0.9, sz: 1 + r() * 0.5, ry: r() * Math.PI }))
        snowMs.push(xf(px + lean * -h * 0.5, h - 0.05, pz, { sx: 0.9, sz: 0.9 }))
      }
    }
    return {
      stalks: instanced(new THREE.CylinderGeometry(0.045, 0.06, 1, 6), pencil('#ffffff'), stalkMs, stalkCols),
      tufts: instanced(new THREE.IcosahedronGeometry(0.42, 0).scale(1, 0.55, 1), pencil(P.pineLight), tuftMs),
      snow: instanced(new THREE.SphereGeometry(0.3, 6, 4).scale(1, 0.3, 1), pencil(P.snow), snowMs),
    }
  }, [])

  return (
    <group>
      <primitive object={stalks} />
      <primitive object={tufts} />
      <primitive object={snow} />
      {LAYOUT.bambooGroves.map((g, i) => (
        <Collide key={i} x={g.x} z={g.z} r={g.r * 0.85} />
      ))}
    </group>
  )
}
