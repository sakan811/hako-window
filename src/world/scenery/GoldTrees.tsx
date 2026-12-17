import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Collide } from '../props/parts'
import { instanced, rng, xf } from './util'
import { spreadOrder } from '../core/quality'
import { useTierCount } from '../core/useTierCount'

const TRUNK_H = 2.1
const CANOPY_Y = 2.75
const CANOPY_R = 1.0
const BULBS_PER_TREE = 30
const BRANCHES_PER_TREE = 5
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const UP = new THREE.Vector3(0, 1, 0)
const _dir = new THREE.Vector3()
const _quat = new THREE.Quaternion()
const _pos = new THREE.Vector3()
const _scale = new THREE.Vector3()

/** Thin branch starting at (x, y, z), leaning out by `tilt` radians towards azimuth `a`. */
function branchMatrix(x: number, y: number, z: number, a: number, tilt: number, len: number): THREE.Matrix4 {
  _dir.set(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a))
  _quat.setFromUnitVectors(UP, _dir)
  _pos.set(x + _dir.x * len * 0.5, y + _dir.y * len * 0.5, z + _dir.z * len * 0.5)
  _scale.set(1, len, 1)
  return new THREE.Matrix4().compose(_pos, _quat, _scale)
}

/**
 * Bare-ish winter trees wrapped in warm gold fairy lights (Marunouchi-style). Dark pencil trunks and
 * branches, a rounded canopy of instanced gold bulbs, and a little snow at the base. One collider per trunk.
 */
export function GoldTrees() {
  const { trunks, branches, bulbsGold, bulbsLight, snow } = useMemo(() => {
    const r = rng(7741)
    const trunkMs: THREE.Matrix4[] = []
    const branchMs: THREE.Matrix4[] = []
    const goldMs: THREE.Matrix4[] = []
    const lightMs: THREE.Matrix4[] = []
    const snowMs: THREE.Matrix4[] = []

    for (const t of LAYOUT.goldTrees) {
      trunkMs.push(xf(t.x, TRUNK_H / 2, t.z, { sy: TRUNK_H, rx: (r() - 0.5) * 0.04, rz: (r() - 0.5) * 0.04 }))

      for (let b = 0; b < BRANCHES_PER_TREE; b++) {
        const y = 1.2 + (b / BRANCHES_PER_TREE) * 1.1 + r() * 0.2
        const a = (b / BRANCHES_PER_TREE) * Math.PI * 2 + r() * 0.8
        const tilt = 0.5 + r() * 0.4
        const len = 0.9 + r() * 0.5
        branchMs.push(branchMatrix(t.x, y, t.z, a, tilt, len))
      }

      for (let i = 0; i < BULBS_PER_TREE; i++) {
        // Fibonacci points over the upper part of a sphere, flattened a little vertically.
        const u = (i + 0.5) / BULBS_PER_TREE
        const cosPhi = 1 - 1.2 * u
        const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi))
        const theta = i * GOLDEN_ANGLE + r() * 0.3
        const k = 1.0 + r() * 0.08
        const px = t.x + Math.cos(theta) * sinPhi * CANOPY_R * k
        const py = CANOPY_Y + cosPhi * CANOPY_R * 0.85 * k
        const pz = t.z + Math.sin(theta) * sinPhi * CANOPY_R * k
        const m = xf(px, py, pz)
        if (i % 2 === 0) goldMs.push(m)
        else lightMs.push(m)
      }

      snowMs.push(xf(t.x, 0.04, t.z, { sx: 0.9 + r() * 0.3, sy: 0.25, sz: 0.9 + r() * 0.3 }))
    }

    return {
      trunks: instanced(new THREE.CylinderGeometry(0.07, 0.11, 1, 6), pencil(P.woodDark), trunkMs),
      branches: instanced(new THREE.CylinderGeometry(0.02, 0.045, 1, 5), pencil(P.woodDark), branchMs),
      bulbsGold: instanced(new THREE.SphereGeometry(0.075, 6, 4), glow(P.gold, 1.6), spreadOrder(goldMs)),
      bulbsLight: instanced(new THREE.SphereGeometry(0.075, 6, 4), glow(P.goldLight, 1.6), spreadOrder(lightMs)),
      snow: instanced(new THREE.SphereGeometry(0.4, 6, 4), pencil(P.snow, { kind: 'snow' }), snowMs),
    }
  }, [])

  useTierCount([bulbsGold, bulbsLight], [bulbsGold.count, bulbsLight.count])

  return (
    <group>
      <primitive object={trunks} />
      <primitive object={branches} />
      <primitive object={bulbsGold} />
      <primitive object={bulbsLight} />
      <primitive object={snow} />
      {LAYOUT.goldTrees.map((t, i) => (
        <Collide key={i} x={t.x} z={t.z} r={0.35} />
      ))}
    </group>
  )
}
