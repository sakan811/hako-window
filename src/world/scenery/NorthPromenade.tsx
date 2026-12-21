import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { Box, Collide } from '../props/parts'
import { farBankSpots } from './farBankSpots'
import { instanced, xf } from './util'

const N = LAYOUT.north
const FB = N.footbridge
const { kerbX, minZ: PZ0, maxZ: PZ1 } = N.promenade
const HEDGE_H = 0.55
const HEDGE_W = 0.7
const PIER_H = 1.0
const DECK_T = 0.3
const WORLD_X = 40.5

/** A tilted plank slab whose top surface runs from (zA, yA) to (zB, yB), with its upper face exactly on that line. */
function Ramp({ zA, yA, zB, yB }: { zA: number; yA: number; zB: number; yB: number }) {
  const dz = zB - zA
  const dy = yB - yA
  const len = Math.hypot(dz, dy) + 0.3
  // box local +z points down-slope toward +z world; rotating about x by `a` tilts it
  const a = Math.atan2(dy, -dz)
  const nz = Math.sin(a)
  const ny = Math.cos(a)
  const mz = (zA + zB) / 2
  const my = (yA + yB) / 2
  return (
    <Box
      size={[FB.halfWidth * 2, DECK_T, len]}
      pos={[0, my - (DECK_T / 2) * ny, mz - (DECK_T / 2) * nz]}
      rot={[a, 0, 0]}
      color={P.wood}
      receive
    />
  )
}

/**
 * The way north on the hallway axis: a planked footbridge over the river (above the Tower-Bridge deck), then the promenade
 * lined with low snowy hedges like the hallway, across the old far bank to the North sections. NPCs are kept on it by
 * `NO_GO` (core/store.ts); the far bank backdrops (pagoda, Tokyo Tower, skyline, cottages) stay where they were.
 */
export function NorthPromenade() {
  const [aS, bS] = FB.rampS
  const [aN, bN] = FB.rampN
  const y = FB.deckY
  const hw = FB.halfWidth

  const parts = useMemo(() => {
    const bulbMs: THREE.Matrix4[] = []
    const postMs: THREE.Matrix4[] = []
    const lampMs: THREE.Matrix4[] = []
    // kerb bulbs along both promenade hedges
    for (const side of [-1, 1]) {
      const n = Math.round((PZ1 - PZ0) / 0.55)
      for (let i = 0; i <= n; i++) bulbMs.push(xf(side * kerbX - side * 0.05, HEDGE_H + 0.1, PZ0 + ((PZ1 - PZ0) * i) / n))
    }
    // footbridge rail posts and lamps along both edges of the flat deck
    for (const side of [-1, 1]) {
      for (let z = bS - 0.3; z >= aN + 0.3; z -= 1.2) {
        postMs.push(xf(side * (hw - 0.08), y + 0.5, z))
        lampMs.push(xf(side * (hw - 0.08), y + 1.02, z))
      }
    }
    return {
      bulbs: instanced(new THREE.SphereGeometry(0.05, 6, 4), glow(P.warmLight, 2.4), bulbMs),
      posts: instanced(new THREE.BoxGeometry(0.1, 1.0, 0.1), pencil(P.iron), postMs),
      lamps: instanced(new THREE.SphereGeometry(0.07, 6, 4), glow(P.warmLight, 2.2), lampMs),
    }
  }, [aN, bS, hw, y])

  const geos = useMemo(() => {
    const kerbLen = PZ1 - PZ0
    const capLen = WORLD_X - kerbX
    return {
      kerb: new THREE.BoxGeometry(HEDGE_W, HEDGE_H, kerbLen),
      kerbSnow: new THREE.BoxGeometry(HEDGE_W - 0.12, 0.08, kerbLen - 0.1),
      cap: new THREE.BoxGeometry(capLen, HEDGE_H, HEDGE_W),
      capSnow: new THREE.BoxGeometry(capLen - 0.1, 0.08, HEDGE_W - 0.12),
      pier: new THREE.BoxGeometry(0.62, PIER_H, 0.62),
      pierCap: new THREE.BoxGeometry(0.76, 0.08, 0.76),
      lantern: new THREE.BoxGeometry(0.3, 0.34, 0.3),
      rail: new THREE.BoxGeometry(0.06, 0.06, bS - aN),
      snowRail: new THREE.BoxGeometry(0.1, 0.04, bS - aN),
    }
  }, [bS, aN])

  // solid bases that stand in the promenade (Shard, far lamps, the pine) and the far bank's rocks and pines inside it
  const blockers = useMemo(() => {
    const out: Array<{ x: number; z: number; r: number }> = [...N.blockers]
    const { rocks, pines } = farBankSpots()
    for (const s of rocks) {
      const sc = 0.45 + s.k * 0.9
      if (Math.abs(s.x) < kerbX + 0.6 && s.z < PZ1 && s.z > PZ0) out.push({ x: s.x, z: s.z, r: sc * 0.75 })
    }
    for (const s of pines) {
      const sc = 0.7 + s.k * 0.7
      if (Math.abs(s.x) < kerbX + 0.6 && s.z < PZ1 && s.z > PZ0) out.push({ x: s.x, z: s.z, r: sc * 0.7 })
    }
    return out
  }, [])

  const pierZs = [PZ1, PZ0]
  return (
    <group>
      {/* footbridge: flat deck, two ramps, edge strips, rails with lamps */}
      <Box size={[hw * 2, DECK_T, bS - aN]} pos={[0, y - DECK_T / 2, (bS + aN) / 2]} color={P.wood} receive />
      <Ramp zA={aS} yA={0} zB={bS} yB={y} />
      <Ramp zA={aN} yA={y} zB={bN} yB={0} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box size={[0.14, 0.05, bS - aN]} pos={[s * (hw - 0.07), y + 0.01, (bS + aN) / 2]} color={P.woodDark} />
          <mesh geometry={geos.rail} material={pencil(P.iron)} position={[s * (hw - 0.08), y + 0.5, (bS + aN) / 2]} />
          <mesh geometry={geos.rail} material={pencil(P.iron)} position={[s * (hw - 0.08), y + 0.95, (bS + aN) / 2]} />
          <mesh geometry={geos.snowRail} material={pencil(P.snow, { kind: 'snow' })} position={[s * (hw - 0.08), y + 0.99, (bS + aN) / 2]} />
        </group>
      ))}
      <primitive object={parts.posts} />
      <primitive object={parts.lamps} />

      {/* promenade: hedge kerbs on both sides, a hedge across the far bank's north edge, piers and lanterns at the ends */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <group position={[s * kerbX, 0, (PZ0 + PZ1) / 2]}>
            <mesh geometry={geos.kerb} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
            <mesh geometry={geos.kerbSnow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
          </group>
          <group position={[s * (kerbX + WORLD_X) / 2, 0, PZ0]}>
            <mesh geometry={geos.cap} material={pencil(P.pine, { kind: 'foliage' })} position={[0, HEDGE_H / 2, 0]} castShadow receiveShadow />
            <mesh geometry={geos.capSnow} material={pencil(P.snow, { kind: 'snow' })} position={[0, HEDGE_H + 0.04, 0]} />
          </group>
          {pierZs.map((pz) => (
            <group key={pz} position={[s * kerbX, 0, pz]}>
              <mesh geometry={geos.pier} material={pencil(P.stone)} position={[0, PIER_H / 2, 0]} castShadow />
              <mesh geometry={geos.pierCap} material={pencil(P.stoneShade)} position={[0, PIER_H + 0.04, 0]} />
              <mesh geometry={geos.lantern} material={glow(P.warmLight, 2.2)} position={[0, PIER_H + 0.25, 0]} />
            </group>
          ))}
        </group>
      ))}
      <primitive object={parts.bulbs} />

      {blockers.map((b, i) => (
        <Collide key={i} x={b.x} z={b.z} r={b.r} />
      ))}
    </group>
  )
}
