import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { glow, pencil } from '../core/materials'
import { useCollider } from '../core/useCollider'

export type V3 = [number, number, number]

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
export function cylGeo(r: number, h: number, seg: number): THREE.CylinderGeometry {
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
}

export function Box({ size, pos, rot, color, lit, receive = false }: BoxProps) {
  return (
    <mesh
      position={pos}
      rotation={rot}
      geometry={boxGeo(size)}
      material={lit !== undefined ? glow(color, lit) : pencil(color)}
      castShadow={lit === undefined}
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
}

export function Cyl({ r, h, pos, rot, color, seg = 12, lit, receive = false }: CylProps) {
  return (
    <mesh
      position={pos}
      rotation={rot}
      geometry={cylGeo(r, h, seg)}
      material={lit !== undefined ? glow(color, lit) : pencil(color)}
      castShadow={lit === undefined}
      receiveShadow={receive}
    />
  )
}

/**
 * Many small identical spheres (bulbs, berries, plush bodies) as one instancedMesh.
 * `points` and `material` should be stable references (module constants or memoized).
 */
export function Dots({ points, material, radius = 0.05 }: { points: V3[]; material: THREE.Material; radius?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.SphereGeometry(radius, 8, 6), [radius])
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
