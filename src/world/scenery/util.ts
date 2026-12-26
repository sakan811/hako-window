import * as THREE from 'three'

/** Small seeded PRNG (mulberry32) so scenery layout is stable across reloads. */
export function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface XfOpts {
  rx?: number
  ry?: number
  rz?: number
  /** uniform scale */
  s?: number
  sx?: number
  sy?: number
  sz?: number
}

const _euler = new THREE.Euler()
const _quat = new THREE.Quaternion()
const _pos = new THREE.Vector3()
const _scale = new THREE.Vector3()

/** Transform matrix from position, euler rotation and scale. */
export function xf(x: number, y: number, z: number, o: XfOpts = {}): THREE.Matrix4 {
  _euler.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)
  _quat.setFromEuler(_euler)
  _pos.set(x, y, z)
  const s = o.s ?? 1
  _scale.set(o.sx ?? s, o.sy ?? s, o.sz ?? s)
  return new THREE.Matrix4().compose(_pos, _quat, _scale)
}

/** InstancedMesh with matrices (and optional per-instance colours) set up front. */
export function instanced(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  matrices: THREE.Matrix4[],
  colors?: string[],
  castShadow = false,
): THREE.InstancedMesh {
  const im = new THREE.InstancedMesh(geo, material, Math.max(1, matrices.length))
  im.count = matrices.length
  matrices.forEach((m, i) => im.setMatrixAt(i, m))
  if (colors) colors.forEach((c, i) => im.setColorAt(i, new THREE.Color(c)))
  im.instanceMatrix.needsUpdate = true
  if (im.instanceColor) im.instanceColor.needsUpdate = true
  im.castShadow = castShadow
  return im
}

/** Non-indexed copy with per-vertex jitter so shapes look hand-cut, with flat facets. */
export function faceted(geo: THREE.BufferGeometry, amt: number, seed: number): THREE.BufferGeometry {
  const g = geo.toNonIndexed()
  geo.dispose()
  const pos = g.getAttribute('position') as THREE.BufferAttribute
  const r = rng(seed)
  const seen = new Map<string, [number, number, number]>()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const key = `${x.toFixed(4)}_${y.toFixed(4)}_${z.toFixed(4)}`
    let d = seen.get(key)
    if (!d) {
      d = [(r() - 0.5) * amt, (r() - 0.5) * amt * 0.5, (r() - 0.5) * amt]
      seen.set(key, d)
    }
    pos.setXYZ(i, x + d[0], y + d[1], z + d[2])
  }
  g.computeVertexNormals()
  return g
}

export interface Tier {
  /** bottom height of the tier */
  y: number
  h: number
  /** radius at the bottom of the tier (tapers to a point at y + h) */
  r: number
}

/** Outer silhouette radius of a stack of cone tiers at height y. */
export function coneRadiusAt(tiers: readonly Tier[], y: number): number {
  let best = 0
  for (const t of tiers) {
    if (y >= t.y && y <= t.y + t.h) best = Math.max(best, t.r * (1 - (y - t.y) / t.h))
  }
  return best
}

/** Matrices for a helix of points wrapping a surface whose radius is radiusAt(y). */
export function spiral(
  count: number,
  y0: number,
  y1: number,
  turns: number,
  radiusAt: (y: number) => number,
  lift: number,
  seed: number,
): THREE.Matrix4[] {
  const r = rng(seed)
  const out: THREE.Matrix4[] = []
  for (let i = 0; i < count; i++) {
    const u = count > 1 ? i / (count - 1) : 0
    const y = y0 + (y1 - y0) * u
    const a = u * turns * Math.PI * 2 + (r() - 0.5) * 0.4
    const rad = radiusAt(y) + lift
    out.push(xf(Math.cos(a) * rad, y + (r() - 0.5) * 0.05, Math.sin(a) * rad))
  }
  return out
}

/**
 * Height of the soft berm beyond the walkable area of the original map: only the east margin rises (west holds the dome, north is
 * the river). It fades out toward the South section (z 42..46), which is open ground, so the south edge has no ridge.
 */
export function bermY(x: number, z: number): number {
  const out = Math.max(x - 41, 0) * Math.min(1, Math.max(0, (46 - z) / 4))
  if (out <= 0) return 0
  const k = Math.min(1, out / 4)
  const noise = 0.65 + 0.35 * Math.sin(x * 0.37) * Math.cos(z * 0.29)
  return k * k * (3 - 2 * k) * 0.55 * noise
}

/** Soft round falloff for a pool of light on the ground. */
export function makePoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.45)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}
