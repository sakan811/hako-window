import { create } from 'zustand'
import { LAYOUT } from './layout'

/** Circle collider on the XZ ground plane. */
export type Collider = { id: string; x: number; z: number; r: number }

type WorldState = {
  /**
   * The ground point the camera looks at. CameraRig mutates this object in place every frame (it is never
   * replaced, so it causes no re-renders): read it with getState() in frames or poll it, never subscribe to it.
   */
  focus: { x: number; z: number }

  /** Camera rotation around the Y axis (radians). 0 = default iso view. Read with getState() in frames. */
  camYaw: number
  setCamYaw: (a: number) => void

  colliders: Record<string, Collider>
  addCollider: (c: Collider) => void
  removeCollider: (id: string) => void

  /** NPC the camera is following; the HUD shows their overheard lines. Click a person to set, Esc / pan to clear. */
  watching: string | null
  setWatching: (id: string | null) => void
  /** NPC under the pointer (HUD shows their name). */
  hovered: string | null
  setHovered: (id: string | null) => void

  /** Photo mode: HUD hidden, NPCs frozen, camera still free. Toggled with P. */
  photo: boolean
  setPhoto: (p: boolean) => void

  /** Sound is muted (toggled with M or the HUD button). */
  muted: boolean
  setMuted: (m: boolean) => void
}

export const useWorld = create<WorldState>((set) => ({
  focus: { x: LAYOUT.cameraStart.x, z: LAYOUT.cameraStart.z },

  camYaw: 0,
  setCamYaw: (a) => set({ camYaw: a }),

  colliders: {},
  addCollider: (c) => set((s) => ({ colliders: { ...s.colliders, [c.id]: c } })),
  removeCollider: (id) =>
    set((s) => {
      const next = { ...s.colliders }
      delete next[id]
      return { colliders: next }
    }),

  watching: null,
  setWatching: (id) => set((s) => (s.watching === id ? s : { watching: id })),
  hovered: null,
  setHovered: (id) => set((s) => (s.hovered === id ? s : { hovered: id })),

  photo: false,
  setPhoto: (p) => set({ photo: p }),

  muted: false,
  setMuted: (m) => set({ muted: m }),
}))

// Coarse spatial hash grid (4 m cells) for O(1) static collider lookup in resolveMovement.
const GRID_CELL = 4
let cachedFor: Record<string, Collider> | null = null
let cachedGrid = new Map<number, Collider[]>()

const cellKey = (cx: number, cz: number) => ((cx + 512) << 10) | (cz + 512)

/** Spatial grid rebuilt only when the store's collider map changes (not per call). */
function colliderGrid(): Map<number, Collider[]> {
  const { colliders } = useWorld.getState()
  if (colliders !== cachedFor) {
    cachedFor = colliders
    const grid = new Map<number, Collider[]>()
    for (const c of Object.values(colliders)) {
      // pad by 0.6 m (covers max agent radius) so every nearby query only inspects the single cell of (x, z)
      const pad = c.r + 0.6
      const x0 = Math.floor((c.x - pad) / GRID_CELL)
      const x1 = Math.floor((c.x + pad) / GRID_CELL)
      const z0 = Math.floor((c.z - pad) / GRID_CELL)
      const z1 = Math.floor((c.z + pad) / GRID_CELL)
      for (let gx = x0; gx <= x1; gx++) {
        for (let gz = z0; gz <= z1; gz++) {
          const k = cellKey(gx, gz)
          let bucket = grid.get(k)
          if (!bucket) {
            bucket = []
            grid.set(k, bucket)
          }
          bucket.push(c)
        }
      }
    }
    cachedGrid = grid
  }
  return cachedGrid
}

/** Push a point out of every collider and clamp to world bounds. Repeats so a push never ends inside a neighbour. */
export function resolveMovement(x: number, z: number, selfR = 0.4): { x: number; z: number } {
  const grid = colliderGrid()
  // Overlapping circles (shop fronts, rail chains) can push a point back and forth, so allow several passes.
  for (let pass = 0; pass < 8; pass++) {
    let moved = false
    const bucket = grid.get(cellKey(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)))
    if (bucket) {
      for (let i = 0; i < bucket.length; i++) {
        const c = bucket[i]!
        const dx = x - c.x
        const dz = z - c.z
        const min = c.r + selfR
        const d2 = dx * dx + dz * dz
        if (d2 < min * min) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2)
            x = c.x + (dx / d) * min
            z = c.z + (dz / d) * min
          } else {
            x = c.x + min // dead centre: pick a fixed direction
          }
          moved = true
        }
      }
    }
    // Clamp inside the loop without per-pass object allocations.
    const cx = Math.max(WORLD.minX, Math.min(WORLD.maxX, x))
    const cz = Math.max(WORLD.minZ, Math.min(WORLD.maxZ, z))
    const hitX = cx !== x
    const hitZ = cz !== z
    x = cx
    z = cz
    if (hitX || hitZ) {
      const clampBucket = grid.get(cellKey(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)))
      if (clampBucket) {
        for (let i = 0; i < clampBucket.length; i++) {
          const c = clampBucket[i]!
          const min = c.r + selfR
          const dx = x - c.x
          const dz = z - c.z
          if (dx * dx + dz * dz >= min * min) continue
          if (hitZ && Math.abs(dz) < min) x = c.x + (dx >= 0 ? 1 : -1) * Math.sqrt(min * min - dz * dz)
          else if (hitX && Math.abs(dx) < min) z = c.z + (dz >= 0 ? 1 : -1) * Math.sqrt(min * min - dx * dx)
          moved = true
        }
      }
      x = Math.max(WORLD.minX, Math.min(WORLD.maxX, x))
      z = Math.max(WORLD.minZ, Math.min(WORLD.maxZ, z))
    }
    if (!moved) break
  }
  return { x, z }
}

export function clampToWorld(x: number, z: number) {
  return {
    x: Math.max(WORLD.minX, Math.min(WORLD.maxX, x)),
    z: Math.max(WORLD.minZ, Math.min(WORLD.maxZ, z)),
  }
}

/** Walkable bounds for NPCs. The river (z < minZ) is not walkable. */
export const WORLD = { minX: -40, maxX: 40, minZ: -11, maxZ: 41 } as const
