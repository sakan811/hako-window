import { create } from 'zustand'
import { LAYOUT } from './layout'

/** Circle collider on the XZ ground plane. */
export type Collider = { id: string; x: number; z: number; r: number }

export type Dialogue = { speaker: string; lines: string[]; index: number }

type WorldState = {
  player: { x: number; z: number }
  setPlayer: (x: number, z: number) => void

  /** Camera rotation around the Y axis (radians). 0 = default iso view. Read with getState() in frames. */
  camYaw: number
  setCamYaw: (a: number) => void

  colliders: Record<string, Collider>
  addCollider: (c: Collider) => void
  removeCollider: (id: string) => void

  /** NPC the player is near enough to talk to (shown as a prompt). */
  nearbyNpc: { id: string; name: string } | null
  setNearbyNpc: (n: { id: string; name: string } | null) => void

  dialogue: Dialogue | null
  openDialogue: (speaker: string, lines: string[]) => void
  advanceDialogue: () => void
  closeDialogue: () => void
}

export const useWorld = create<WorldState>((set) => ({
  player: { x: LAYOUT.playerSpawn.x, z: LAYOUT.playerSpawn.z },
  setPlayer: (x, z) => set({ player: { x, z } }),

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

  nearbyNpc: null,
  setNearbyNpc: (n) => set((s) => (s.nearbyNpc?.id === n?.id ? s : { nearbyNpc: n })),

  dialogue: null,
  openDialogue: (speaker, lines) => set({ dialogue: { speaker, lines, index: 0 } }),
  advanceDialogue: () =>
    set((s) => {
      if (!s.dialogue) return s
      const i = s.dialogue.index + 1
      return i >= s.dialogue.lines.length ? { dialogue: null } : { dialogue: { ...s.dialogue, index: i } }
    }),
  closeDialogue: () => set({ dialogue: null }),
}))

/** Push a point out of every collider and clamp to world bounds. */
export function resolveMovement(x: number, z: number, selfR = 0.4): { x: number; z: number } {
  const { colliders } = useWorld.getState()
  for (const c of Object.values(colliders)) {
    const dx = x - c.x
    const dz = z - c.z
    const min = c.r + selfR
    const d2 = dx * dx + dz * dz
    if (d2 < min * min && d2 > 1e-6) {
      const d = Math.sqrt(d2)
      x = c.x + (dx / d) * min
      z = c.z + (dz / d) * min
    }
  }
  return clampToWorld(x, z)
}

export function clampToWorld(x: number, z: number) {
  return {
    x: Math.max(WORLD.minX, Math.min(WORLD.maxX, x)),
    z: Math.max(WORLD.minZ, Math.min(WORLD.maxZ, z)),
  }
}

/** Walkable bounds. The river (z < minZ) is not walkable. */
export const WORLD = { minX: -27, maxX: 27, minZ: -11, maxZ: 29 } as const
