import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { DependencyList } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { glow, pencil, type PencilKind } from '../core/materials'
import { P } from '../core/palette'
import { useCollider } from '../core/useCollider'
import { tierShare } from '../core/quality'
import { getStallClosed } from './shutterState'

export type V3 = [number, number, number]

/** Memoizes a Three.js resource (BufferGeometry, Material, etc.) and disposes it on change/unmount. */
export function useDisposable<T extends { dispose(): void }>(factory: () => T, deps: DependencyList): T {
  // oxlint-disable-next-line react-hooks/exhaustive-deps, react/use-memo
  const res = useMemo(factory, deps)
  useEffect(() => () => res.dispose(), [res])
  return res
}

// Geometries are shared by size so repeated boxes/cylinders cost one buffer each.
const boxCache = new Map<string, THREE.BoxGeometry>()
export function boxGeo(size: V3): THREE.BoxGeometry {
  const key = size.join(',')
  let g = boxCache.get(key)
  if (!g) {
    g = new THREE.BoxGeometry(size[0], size[1], size[2])
    boxCache.set(key, g)
  }
  return g
}

const cylCache = new Map<string, THREE.CylinderGeometry>()
function cylGeo(r: number, h: number, seg: number): THREE.CylinderGeometry {
  const key = `${r},${h},${seg}`
  let g = cylCache.get(key)
  if (!g) {
    g = new THREE.CylinderGeometry(r, r, h, seg)
    cylCache.set(key, g)
  }
  return g
}

interface BoxProps {
  size: V3
  pos: V3
  rot?: V3
  color: string
  /** If set, the box is an unlit glowing surface with this intensity. */
  lit?: number
  receive?: boolean
  /** pencil() surface preset; boxes coloured P.snow default to 'snow'. */
  kind?: PencilKind
}

/** Snow-coloured primitives are snow caps, so they get the snow preset unless told otherwise. */
const kindFor = (color: string, kind?: PencilKind): PencilKind => kind ?? (color === P.snow ? 'snow' : 'default')

/** Trim (thin strips, mullions, small knobs) casts no shadow: too small to see one, and there are thousands of them. */
const TRIM = 0.05
const TRIM_WIDTH = 0.15
/** True when a box is under 5 cm thick and under 15 cm across; a thin but broad panel (awning, sign, roof sheet) still casts. */
function isTrim(a: number, b: number, c: number): boolean {
  const thin = Math.min(a, b, c)
  const long = Math.max(a, b, c)
  return thin < TRIM && a + b + c - thin - long < TRIM_WIDTH
}

export function Box({ size, pos, rot, color, lit, receive = false, kind }: BoxProps) {
  return (
    <mesh
      position={pos}
      rotation={rot}
      geometry={boxGeo(size)}
      material={lit !== undefined ? glow(color, lit) : pencil(color, { kind: kindFor(color, kind) })}
      castShadow={lit === undefined && !isTrim(size[0], size[1], size[2])}
      receiveShadow={receive}
    />
  )
}

interface CylProps {
  r: number
  h: number
  pos: V3
  rot?: V3
  color: string
  seg?: number
  lit?: number
  receive?: boolean
  /** pencil() surface preset; cylinders coloured P.snow default to 'snow'. */
  kind?: PencilKind
}

export function Cyl({ r, h, pos, rot, color, seg = 12, lit, receive = false, kind }: CylProps) {
  return (
    <mesh
      position={pos}
      rotation={rot}
      geometry={cylGeo(r, h, seg)}
      material={lit !== undefined ? glow(color, lit) : pencil(color, { kind: kindFor(color, kind) })}
      castShadow={lit === undefined && !isTrim(r * 2, r * 2, h)}
      receiveShadow={receive}
    />
  )
}

const sphereCache = new Map<number, THREE.SphereGeometry>()
function sphereGeo(radius: number): THREE.SphereGeometry {
  let g = sphereCache.get(radius)
  if (!g) {
    g = new THREE.SphereGeometry(radius, 8, 6)
    sphereCache.set(radius, g)
  }
  return g
}

/**
 * Many small identical spheres (bulbs, berries, plush bodies) as one instancedMesh.
 * `points` and `material` should be stable references (module constants or memoized).
 */
export function Dots({ points, material, radius = 0.05, tiered = false }: { points: V3[]; material: THREE.Material; radius?: number; tiered?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  // tiered: draw fewer dots at low quality tiers (pass points in spreadOrder so the prefix stays even)
  useFrame(() => {
    const mesh = ref.current
    if (!tiered || !mesh) return
    const share = tierShare()
    const n = share >= 1 ? points.length : Math.max(1, Math.ceil(points.length * share))
    if (mesh.count !== n) mesh.count = n
  })
  const geo = sphereGeo(radius)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    points.forEach(([px, py, pz], i) => {
      m.makeTranslation(px, py, pz)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [points, geo, material])
  return <instancedMesh ref={ref} args={[geo, material, points.length]} />
}

/** Registers a static circle collider in world coordinates. Renders nothing. */
export function Collide({ x, z, r }: { x: number; z: number; r: number }) {
  useCollider(x, z, r)
  return null
}

/** Converts an offset in a prop's local frame (rotated by rotY) to world XZ. */
export function localToWorld(x: number, z: number, rotY: number, lx: number, lz: number): [number, number] {
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  return [x + lx * c + lz * s, z - lx * s + lz * c]
}

/**
 * Colliders for a walk-behind booth: a ring of small circles round the counter line (front), back wall and side posts, so a
 * keeper can stand inside while passers-by cannot walk through. Local frame: front/counter at +z. Spacing <= 0.8 m with r 0.28
 * leaves no gap an NPC (r 0.4) can slip through. Returns world [x, z] centres.
 */
export const BOOTH_R = 0.28
export function boothRing(x: number, z: number, rotY: number, hw: number, front: number, back: number): [number, number][] {
  const xs: number[] = []
  const n = Math.max(2, Math.ceil((2 * hw) / 0.75))
  for (let i = 0; i < n; i++) xs.push(-hw + (hw * 2 * (i + 0.5)) / n)
  const pts: [number, number][] = []
  for (const lx of xs) {
    pts.push([lx, front])
    pts.push([lx, back])
  }
  const m = Math.max(1, Math.ceil((front - back) / 0.75) - 1)
  for (let i = 1; i <= m; i++) {
    const lz = back + ((front - back) * i) / (m + 1)
    pts.push([-hw, lz])
    pts.push([hw, lz])
  }
  return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
}

/**
 * True when a wall whose outward normal points along world angle `a` (0 = +z, PI/2 = +x) faces the
 * orbiting camera. CameraRig orbits the (+1, +1) offset by camYaw, so the camera sits along
 * (cos y + sin y, cos y - sin y). Used to drop the camera-side walls of cut-away buildings.
 */
export function facesCamera(a: number, camYaw: number): boolean {
  const c = Math.cos(camYaw)
  const s = Math.sin(camYaw)
  return Math.sin(a) * (c + s) + Math.cos(a) * (c - s) > 0.5
}

/** Evenly spaced points on a horizontal circle (XZ plane) at height y. */
export function ringPoints(n: number, r: number, y: number): V3[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return [Math.cos(a) * r, y, Math.sin(a) * r] as V3
  })
}

/** Flat five-point star lying in the XY plane (face normal +Z, centred on its origin). */
export function starGeometry(outer: number, inner: number, depth: number): THREE.ExtrudeGeometry {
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

/** Half-ellipse arch in the YZ plane centred on z = 0: feet at z = ±span/2 (y = baseY), crown at baseY + rise. */
export function archCurve(span: number, rise: number, baseY = 0): THREE.CatmullRomCurve3 {
  const pts = Array.from({ length: 25 }, (_, i) => {
    const a = (Math.PI * i) / 24
    return new THREE.Vector3(0, baseY + Math.sin(a) * rise, -Math.cos(a) * (span / 2))
  })
  return new THREE.CatmullRomCurve3(pts)
}

/** Paper lantern (chōchin): tangerine glowing drum with dark caps. */
export function Chochin({ pos }: { pos: V3 }) {
  return (
    <group position={pos}>
      <Cyl r={0.17} h={0.34} pos={[0, 0, 0]} color={P.tangerine} lit={2.2} seg={10} />
      <Cyl r={0.14} h={0.04} pos={[0, 0.19, 0]} color={P.iron} seg={10} />
      <Cyl r={0.14} h={0.04} pos={[0, -0.19, 0]} color={P.iron} seg={10} />
    </group>
  )
}

/** A point on a sagging wire between a and b (t in 0..1). */
export function wirePoint(
  a: { x: number; z: number; y?: number },
  b: { x: number; z: number; y?: number },
  t: number,
  sag: number,
  defaultY = 0,
): THREE.Vector3 {
  const ay = a.y ?? defaultY
  const by = b.y ?? defaultY
  return new THREE.Vector3(a.x + (b.x - a.x) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t)
}

/** TubeGeometry along a sagging wire between a and b. */
export function wireGeometry(
  a: { x: number; z: number; y?: number },
  b: { x: number; z: number; y?: number },
  sag: number,
  defaultY = 0,
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => wirePoint(a, b, i / 8, sag, defaultY)))
  return new THREE.TubeGeometry(curve, 32, 0.012, 4, false)
}

/** The shutter moves, so a StaticBatch leaves it alone. */
const LIVE = { live: true }

/** Wooden counter shutter that eases between tucked under the top beam (open) and covering the opening (closed). */
export function StallShutter({
  stallKey,
  width,
  height,
  topY,
  z,
  depth = 0.06,
  color = P.woodDark,
}: {
  stallKey: string
  width: number
  height: number
  topY: number
  z: number
  depth?: number
  color?: string
}) {
  const ref = useRef<THREE.Mesh>(null)
  const progress = useRef(0)

  useFrame((_, dt) => {
    const target = getStallClosed(stallKey) ? 1 : 0
    if (progress.current === target) return
    const next = progress.current + (target - progress.current) * Math.min(1, dt * 4)
    progress.current = Math.abs(next - target) < 0.002 ? target : next
    const sy = 0.05 + progress.current * 0.95
    if (ref.current) {
      ref.current.scale.y = sy
      ref.current.position.set(0, topY - sy * height * 0.5, z)
    }
  })

  const initSy = 0.05
  return (
    <mesh
      ref={ref}
      geometry={boxGeo([width, height, depth])}
      material={pencil(color)}
      position={[0, topY - initSy * height * 0.5, z]}
      scale={[1, initSy, 1]}
      userData={LIVE}
      castShadow
      receiveShadow
    />
  )
}
