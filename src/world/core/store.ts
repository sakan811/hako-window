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

let cachedFor: Record<string, Collider> | null = null
let cachedList: Collider[] = []

/** Collider list rebuilt only when the store's collider map changes (not per call). */
function colliderList(): Collider[] {
  const { colliders } = useWorld.getState()
  if (colliders !== cachedFor) {
    cachedFor = colliders
    cachedList = Object.values(colliders)
  }
  return cachedList
}

/** Push a point out of every collider and clamp to world bounds. Repeats so a push never ends inside a neighbour. */
export function resolveMovement(x: number, z: number, selfR = 0.4): { x: number; z: number } {
  const list = colliderList()
  // Overlapping circles (shop fronts, rail chains) can push a point back and forth, so allow several passes.
  for (let pass = 0; pass < 8; pass++) {
    let moved = false
    for (const c of list) {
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
    // Clamp inside the loop. If the clamp drags the point back into a collider that sits against a world edge
    // (a lamp on the riverbank), slide along the edge instead of ghosting through it.
    const cl = clampToWorld(x, z)
    const hitX = cl.x !== x
    const hitZ = cl.z !== z
    x = cl.x
    z = cl.z
    if (hitX || hitZ) {
      for (const c of list) {
        const min = c.r + selfR
        const dx = x - c.x
        const dz = z - c.z
        if (dx * dx + dz * dz >= min * min) continue
        if (hitZ && Math.abs(dz) < min) x = c.x + (dx >= 0 ? 1 : -1) * Math.sqrt(min * min - dz * dz)
        else if (hitX && Math.abs(dx) < min) z = c.z + (dz >= 0 ? 1 : -1) * Math.sqrt(min * min - dx * dx)
        moved = true
      }
      const again = clampToWorld(x, z)
      x = again.x
      z = again.z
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
