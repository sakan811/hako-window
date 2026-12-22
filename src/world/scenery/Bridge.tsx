import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from './util'

const BZ = LAYOUT.bridge.z
const DECK_Y = 1.0
const DECK_HALF = LAYOUT.diorama.maxX // spans the whole river to the rim of the display case, so the deck never ends in midair
const CABLE_TOP_Y = 9.4
const CABLE_MID_Y = 3.5 // over the heads of people on the footbridge (deck 1.4)
const CABLE_END_Y = DECK_Y + 0.4

/** Stylised Gothic stone tower with slate spire, corner turrets and lit windows. */
function Tower({ x }: { x: number }) {
  const g = useMemo(
    () => ({
      base: new THREE.BoxGeometry(3.0, 1.6, 3.0),
      shaft: new THREE.BoxGeometry(2.2, 8.2, 2.2),
      ledge: new THREE.BoxGeometry(2.6, 0.25, 2.6),
      roof: new THREE.ConeGeometry(1.75, 2.9, 4).rotateY(Math.PI / 4),
      turret: new THREE.CylinderGeometry(0.28, 0.3, 2.2, 8),
      turretCap: new THREE.ConeGeometry(0.36, 1.0, 8),
    }),
    [],
  )

  const windows = useMemo(() => {
    const faces = [
      { dx: 0, dz: 1.11, ry: 0 },
      { dx: 0, dz: -1.11, ry: 0 },
      { dx: 1.11, dz: 0, ry: Math.PI / 2 },
      { dx: -1.11, dz: 0, ry: Math.PI / 2 },
    ]
    const ms: THREE.Matrix4[] = []
    for (const f of faces) {
      for (const y of [3.2, 5.6, 7.6]) ms.push(xf(f.dx, y, f.dz, { ry: f.ry }))
    }
    return instanced(new THREE.BoxGeometry(0.34, 0.5, 0.06), glow(P.warmLight, 2.2), ms)
  }, [])

  const corners = [
    [0.95, 0.95],
    [-0.95, 0.95],
    [0.95, -0.95],
    [-0.95, -0.95],
  ]

  return (
    <group position={[x, 0, BZ]}>
      <mesh geometry={g.base} material={pencil(P.stoneShade)} position={[0, 0, 0]} castShadow receiveShadow />
      <mesh geometry={g.shaft} material={pencil(P.stone)} position={[0, 4.9, 0]} castShadow receiveShadow />
      <mesh geometry={g.ledge} material={pencil(P.stoneShade)} position={[0, 9.12, 0]} castShadow />
      <mesh geometry={g.roof} material={pencil(P.roofBlue)} position={[0, 10.7, 0]} castShadow />
      {corners.map(([cx, cz], i) => (
        <group key={i}>
          <mesh geometry={g.turret} material={pencil(P.stone)} position={[cx ?? 0, 7.9, cz ?? 0]} castShadow />
          <mesh geometry={g.turretCap} material={pencil(P.roofBlue)} position={[cx ?? 0, 9.5, cz ?? 0]} castShadow />
        </group>
      ))}
      <primitive object={windows} />
    </group>
  )
}

/** Two pale-blue high walkways strung between the towers. */
function Walkways() {
  const [a, b] = LAYOUT.bridge.towerXs
  const span = b - a - 2.2
  const cx = (a + b) / 2
  const slab = useMemo(() => new THREE.BoxGeometry(span, 0.22, 1.2), [span])
  const strip = useMemo(() => new THREE.BoxGeometry(span, 0.06, 0.06), [span])
  return (
    <>
      {[5.4, 8.4].map((y) => (
        <group key={y} position={[cx, y, BZ]}>
          <mesh geometry={slab} material={pencil(P.coolLight)} castShadow receiveShadow />
          <mesh geometry={strip} material={glow(P.coolLight, 0.95)} position={[0, 0.13, 0.6]} />
          <mesh geometry={strip} material={glow(P.coolLight, 0.95)} position={[0, 0.13, -0.6]} />
        </group>
      ))}
    </>
  )
}

/** Deck slab with a string of cool lights along each edge. */
function Deck() {
  const geo = useMemo(() => new THREE.BoxGeometry(DECK_HALF * 2, 0.3, 2.4), [])
  const lights = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    for (let x = -DECK_HALF + 0.5; x <= DECK_HALF - 0.5; x += 0.5) {
      for (const dz of [-1.25, 1.25]) ms.push(xf(x, DECK_Y + 0.25, BZ + dz))
    }
    return instanced(new THREE.SphereGeometry(0.06, 6, 4), glow(P.coolLight, 2), ms)
  }, [])
  return (
    <>
      <mesh geometry={geo} material={pencil(P.wood)} position={[0, DECK_Y, BZ]} castShadow receiveShadow />
      <primitive object={lights} />
    </>
  )
}

/** Suspension cables, hangers and light strings. */
function Cables() {
  const { tubes, hangers, bulbs } = useMemo(() => {
    const tubeGeos: THREE.BufferGeometry[] = []
    const hangerMs: THREE.Matrix4[] = []
    const bulbMs: THREE.Matrix4[] = []

    for (const dz of [-1.1, 1.1]) {
      const z = BZ + dz
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-DECK_HALF, CABLE_END_Y, z),
        new THREE.Vector3(-8, CABLE_TOP_Y, z),
        new THREE.Vector3(0, CABLE_MID_Y, z),
        new THREE.Vector3(8, CABLE_TOP_Y, z),
        new THREE.Vector3(DECK_HALF, CABLE_END_Y, z),
      ])
      tubeGeos.push(new THREE.TubeGeometry(curve, 90, 0.06, 6, false))

      const samples = curve.getPoints(200)
      const cableYAt = (x: number): number => {
        for (let i = 1; i < samples.length; i++) {
          const p0 = samples[i - 1]
          const p1 = samples[i]
          if (!p0 || !p1) continue
          if (x >= p0.x && x <= p1.x) {
            const t = (x - p0.x) / Math.max(1e-6, p1.x - p0.x)
            return p0.y + (p1.y - p0.y) * t
          }
        }
        return CABLE_END_Y
      }

      for (let x = -DECK_HALF + 1.5; x <= DECK_HALF - 1.5; x += 1.1) {
        if (Math.abs(Math.abs(x) - 8) < 1.5) continue
        if (Math.abs(x) < LAYOUT.north.footbridge.halfWidth + 0.3) continue // the footbridge crosses here
        const top = cableYAt(x)
        const bottom = DECK_Y + 0.15
        const h = top - bottom
        if (h < 0.3) continue
        hangerMs.push(xf(x, (top + bottom) / 2, z, { sy: h }))
      }

      for (const p of curve.getPoints(90)) bulbMs.push(xf(p.x, p.y + 0.04, p.z))
    }

    return {
      tubes: tubeGeos,
      hangers: instanced(new THREE.CylinderGeometry(0.02, 0.02, 1, 4), pencil(P.iron), hangerMs),
      bulbs: instanced(new THREE.SphereGeometry(0.07, 6, 4), glow(P.coolLight, 2), bulbMs),
    }
  }, [])

  return (
    <>
      {tubes.map((geo, i) => (
        <mesh key={i} geometry={geo} material={pencil(P.iron)} castShadow />
      ))}
      <primitive object={hangers} />
      <primitive object={bulbs} />
    </>
  )
}

/** Stylised twin-tower bridge over the river, backdrop only. */
export function Bridge() {
  const [t0, t1] = LAYOUT.bridge.towerXs
  return (
    <group>
      <Tower x={t0} />
      <Tower x={t1} />
      <Walkways />
      <Deck />
      <Cables />
    </group>
  )
}
