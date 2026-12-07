import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from './util'

// Dimensions in metres. The hall is built around its centre with the long facade
// facing +x (toward the walkable map), its 20 m length running along z.
const W = LAYOUT.domedHall.length // length along z
const D = 6 // depth along x
const H = 6.6 // eaves height
const DRUM_Y = H + 0.3 + 1.6 // centre of the drum
const DRUM_R = 3.2
const DOME_BASE = H + 0.3 + 3.2 // top of the drum
const DOME_R = 3.4

/** Baroque domed hall (Greenwich-like) as a distant, glowing backdrop. No colliders. */
export function DomedHall() {
  const { x, z } = LAYOUT.domedHall
  const parts = useMemo(() => {
    // Pilasters sit between the windows on the facade; the central drum takes the middle.
    const pilasterMs: THREE.Matrix4[] = []
    const windowMs: THREE.Matrix4[] = []
    for (let k = 0; k < 8; k++) {
      const wz = -8.75 + k * 2.5
      if (Math.abs(wz) > 3.6) {
        for (const y of [2.2, 4.6]) windowMs.push(xf(D / 2 + 0.03, y, wz))
      }
      const pz = -7.5 + k * 2.5
      if (Math.abs(pz) > 3.6 && Math.abs(pz) < W / 2 - 0.2) pilasterMs.push(xf(D / 2 + 0.12, H / 2, pz))
    }

    // Round-topped windows around the drum, skipping the front where the clock sits.
    const drumWinMs: THREE.Matrix4[] = []
    for (let k = 1; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      drumWinMs.push(xf(Math.cos(a) * (DRUM_R + 0.02), DRUM_Y, Math.sin(a) * (DRUM_R + 0.02), { ry: Math.PI / 2 - a }))
    }

    // Two glowing windows on the corner tower's facade.
    const towerWinMs = [xf(1.62, 8.5, -8.8), xf(1.62, 10.6, -8.8), xf(1.62, 8.5, -7.9), xf(1.62, 10.6, -7.9)]

    return {
      pilasters: instanced(new THREE.BoxGeometry(0.3, H - 0.6, 0.36), pencil(P.cream), pilasterMs),
      windows: instanced(new THREE.BoxGeometry(0.08, 1.1, 0.6), glow(P.warmLight, 2.2), windowMs),
      drumWindows: instanced(new THREE.BoxGeometry(0.08, 1.2, 0.4), glow(P.warmLight, 2.2), drumWinMs),
      towerWindows: instanced(new THREE.BoxGeometry(0.08, 0.9, 0.5), glow(P.warmLight, 2.2), towerWinMs),
    }
  }, [])

  const lanternGlow = useMemo(() => new THREE.SphereGeometry(0.4, 10, 6), [])
  const dome = useMemo(() => new THREE.SphereGeometry(DOME_R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), [])
  const drumGeo = useMemo(() => new THREE.CylinderGeometry(DRUM_R, DRUM_R + 0.1, 3.2, 20), [])
  const clockGeo = useMemo(() => new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16).rotateZ(Math.PI / 2), [])
  const handGeo = useMemo(() => new THREE.BoxGeometry(0.04, 0.5, 0.04), [])
  const handLongGeo = useMemo(() => new THREE.BoxGeometry(0.04, 0.04, 0.45), [])
  const lanternGeo = useMemo(() => new THREE.CylinderGeometry(0.55, 0.5, 1.0, 10), [])
  const lanternCap = useMemo(() => new THREE.ConeGeometry(0.7, 0.9, 10), [])
  const towerGeo = useMemo(() => new THREE.BoxGeometry(3.2, 5.4, 3.2), [])
  const towerRoof = useMemo(() => new THREE.ConeGeometry(2.3, 2.2, 4).rotateY(Math.PI / 4), [])
  const plinthGeo = useMemo(() => new THREE.BoxGeometry(D + 0.4, 0.8, W + 0.4), [])
  const blockGeo = useMemo(() => new THREE.BoxGeometry(D, H, W), [])
  const cornice = useMemo(() => new THREE.BoxGeometry(D + 0.3, 0.3, W + 0.3), [])

  const lanternY = DOME_BASE + DOME_R + 0.5
  const towerZ = -8.8

  return (
    <group position={[x, 0, z]}>
      <mesh geometry={plinthGeo} material={pencil(P.stoneShade)} position={[0.2, 0.4, 0]} receiveShadow />
      <mesh geometry={blockGeo} material={pencil(P.stone)} position={[0, 0.8 + (H - 0.8) / 2, 0]} castShadow receiveShadow />
      <mesh geometry={cornice} material={pencil(P.cream)} position={[0, H + 0.15, 0]} castShadow />
      <primitive object={parts.pilasters} />
      <primitive object={parts.windows} />

      {/* Central drum with the clock on its front */}
      <mesh geometry={drumGeo} material={pencil(P.cream)} position={[0, DRUM_Y, 0]} castShadow receiveShadow />
      <primitive object={parts.drumWindows} />
      <mesh geometry={clockGeo} material={glow(P.cream, 1.2)} position={[DRUM_R + 0.02, DRUM_Y, 0]} />
      <mesh geometry={handGeo} material={pencil(P.iron)} position={[DRUM_R + 0.1, DRUM_Y + 0.2, 0]} />
      <mesh geometry={handLongGeo} material={pencil(P.iron)} position={[DRUM_R + 0.1, DRUM_Y, 0.2]} />

      {/* Copper-green (verdigris) dome, lantern and spire */}
      <mesh geometry={dome} material={pencil(P.teal)} position={[0, DOME_BASE, 0]} castShadow />
      <mesh geometry={lanternGeo} material={pencil(P.cream)} position={[0, lanternY, 0]} />
      <mesh geometry={lanternGlow} material={glow(P.warmLight, 2.6)} position={[0, lanternY, 0]} />
      <mesh geometry={lanternCap} material={pencil(P.teal)} position={[0, lanternY + 0.95, 0]} />

      {/* Corner tower at the far (-z) end */}
      <mesh geometry={towerGeo} material={pencil(P.stone)} position={[0, H + 2.7, towerZ]} castShadow receiveShadow />
      <mesh geometry={towerRoof} material={pencil(P.teal)} position={[0, H + 5.4 + 1.1, towerZ]} castShadow />
      <primitive object={parts.towerWindows} />
    </group>
  )
}
