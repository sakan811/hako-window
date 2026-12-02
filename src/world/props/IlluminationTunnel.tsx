import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { Collide, boxGeo } from './parts'

// Arches every 1.2 m along x; the two end arches are taller and carry a gold star.
const ARCH_STEP = 1.2
const ENTRANCE_RISE = 1.0
const BULBS_PER_ARCH = 11
const WIRE_STEP = 0.35
const POST_STEP = 3.6
const POST_H = 0.9
/** Side posts stand just outside the arch feet (feet at ±2.5 m), well clear of the 3 m walkway. */
const POST_OFFSET = 2.9
const BULB_COLORS = [P.warmLight, P.coolLight, P.goldLight] as const
/** Angles (from +y, in radians) of the three longitudinal wires: crown and both shoulders. */
const WIRE_ANGLES = [Math.PI / 2, Math.PI / 2 - 0.75, Math.PI / 2 + 0.75] as const

/** Half-ellipse in the YZ plane centred on z = 0: feet at z = ±width/2, crown at y = height. */
function archCurve(width: number, height: number): THREE.CatmullRomCurve3 {
  const pts = Array.from({ length: 25 }, (_, i) => {
    const a = (Math.PI * i) / 24
    return new THREE.Vector3(0, Math.sin(a) * height, -Math.cos(a) * (width / 2))
  })
  return new THREE.CatmullRomCurve3(pts)
}

/** Flat five-point star, extruded thin, lying in the XY plane (face normal +Z). Same shape as FestiveArch. */
function starGeometry(outer: number, inner: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outer : inner
    const a = Math.PI / 2 + (i * Math.PI) / 5
    if (i === 0) s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
    else s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
}

/** Walk-through tunnel of glowing iron arches along x at LAYOUT.illuminationTunnel.z. The centre stays clear. */
export function IlluminationTunnel() {
  const { x0, x1, z, width, height } = LAYOUT.illuminationTunnel
  const length = x1 - x0
  const entranceHeight = height + ENTRANCE_RISE

  const archCurveNormal = useMemo(() => archCurve(width, height), [width, height])
  const archCurveEntrance = useMemo(() => archCurve(width, entranceHeight), [width, entranceHeight])

  const archXs = useMemo(() => {
    const n = Math.round(length / ARCH_STEP)
    return Array.from({ length: n + 1 }, (_, i) => x0 + (length * i) / n)
  }, [x0, length])

  const tubeGeo = useMemo(() => new THREE.TubeGeometry(archCurveNormal, 48, 0.035, 6, false), [archCurveNormal])
  const entranceTubeGeo = useMemo(() => new THREE.TubeGeometry(archCurveEntrance, 48, 0.05, 6, false), [archCurveEntrance])
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.07, 8, 6), [])
  const wireBulbGeo = useMemo(() => new THREE.SphereGeometry(0.05, 6, 4), [])
  const postGeo = useMemo(() => new THREE.CylinderGeometry(0.05, 0.06, POST_H, 6), [])
  const capGeo = useMemo(() => new THREE.SphereGeometry(0.08, 8, 6), [])
  const bigStarGeo = useMemo(() => starGeometry(0.4, 0.17, 0.08), [])

  // Regular arches: every interior x. Entrance arches: the two ends.
  const regularTubes = useMemo(
    () => instanced(tubeGeo, pencil(P.iron), archXs.slice(1, -1).map((ax) => xf(ax, 0, z))),
    [tubeGeo, archXs, z],
  )
  const entranceTubes = useMemo(
    () => instanced(entranceTubeGeo, pencil(P.iron), [x0, x1].map((ax) => xf(ax, 0, z))),
    [entranceTubeGeo, x0, x1, z],
  )

  // Glowing bulbs along every arch, cycling through warm, cool and gold (one instanced mesh per colour).
  const bulbs = useMemo(() => {
    const buckets: THREE.Matrix4[][] = [[], [], []]
    let n = 0
    const place = (ax: number, curve: THREE.CatmullRomCurve3) => {
      for (let k = 0; k < BULBS_PER_ARCH; k++) {
        const p = curve.getPointAt((k + 0.5) / BULBS_PER_ARCH)
        buckets[n % 3]?.push(xf(ax, p.y, z + p.z))
        n++
      }
    }
    archXs.forEach((ax, i) => place(ax, i === 0 || i === archXs.length - 1 ? archCurveEntrance : archCurveNormal))
    return BULB_COLORS.map((c, i) => instanced(bulbGeo, glow(c, 2.8), buckets[i] ?? []))
  }, [archXs, archCurveNormal, archCurveEntrance, bulbGeo, z])

  // Three longitudinal wires of low-intensity bulbs running along the crown and both shoulders.
  const wires = useMemo(() => {
    const count = Math.round(length / WIRE_STEP)
    const ms: THREE.Matrix4[] = []
    for (const a of WIRE_ANGLES) {
      const y = Math.sin(a) * height
      const wz = z - Math.cos(a) * (width / 2)
      for (let i = 0; i <= count; i++) ms.push(xf(x0 + (length * i) / count, y, wz))
    }
    return instanced(wireBulbGeo, glow(P.warmLight, 1.1), ms)
  }, [length, height, width, x0, z, wireBulbGeo])

  // Side posts with glowing caps, two rows, every 3.6 m (starting half a step in from each end).
  const postXs = useMemo(() => {
    const xs: number[] = []
    for (let x = x0 + POST_STEP / 2; x <= x1 - POST_STEP / 2 + 1e-6; x += POST_STEP) xs.push(x)
    return xs
  }, [x0, x1])
  const postZs = [z - POST_OFFSET, z + POST_OFFSET]
  const posts = useMemo(
    () => instanced(postGeo, pencil(P.iron), postXs.flatMap((px) => postZs.map((pz) => xf(px, POST_H / 2, pz)))),
    // postZs is derived from z, so depend on z directly
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [postGeo, postXs, z],
  )
  const caps = useMemo(
    () => instanced(capGeo, glow(P.warmLight, 2.2), postXs.flatMap((px) => postZs.map((pz) => xf(px, POST_H + 0.02, pz)))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [capGeo, postXs, z],
  )

  // Soft glowing strip down the middle of the walkway.
  const floorStrip = useMemo(() => boxGeo([length, 0.03, 0.6]), [length])

  return (
    <group>
      <primitive object={regularTubes} />
      <primitive object={entranceTubes} />
      {bulbs.map((b, i) => (
        <primitive key={i} object={b} />
      ))}
      <primitive object={wires} />
      <primitive object={posts} />
      <primitive object={caps} />

      <mesh geometry={floorStrip} material={glow(P.warmLight, 0.6)} position={[x0 + length / 2, 0.03, z]} />

      {/* taller entrance arches with a warm gold star on each crown, facing along the tunnel */}
      {[x0, x1].map((ax) => (
        <group key={ax} position={[ax, entranceHeight + 0.42, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={bigStarGeo} material={glow(P.goldLight, 3)} />
        </group>
      ))}

      {postXs.flatMap((px) =>
        postZs.map((pz) => <Collide key={`${px}-${pz}`} x={px} z={pz} r={0.15} />),
      )}
    </group>
  )
}
