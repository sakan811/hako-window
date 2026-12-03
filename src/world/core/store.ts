import { create } from 'zustand'
import { LAYOUT } from './layout'

/** Circle collider on the XZ ground plane. */
export type Collider = { id: string; x: number; z: number; r: number }

/** A thing the player can use with E (ring a bell, sit on a bench...). Registered by props; `run` is called on E. */
export type Interactable = { id: string; x: number; z: number; r: number; prompt: string; run: () => void }
export type Emote = 'wave' | 'dance' | 'sit'
export type Seat = { x: number; y: number; z: number; rotY: number; exitX: number; exitZ: number }

/** A reply option shown after the last line of a conversation. `set` raises a flag the NPC can remember. */
export type DialogueChoice = { label: string; reply: string[]; set?: string }
export type Dialogue = { speaker: string; lines: string[]; index: number; choices?: DialogueChoice[] }

type WorldState = {
  player: { x: number; z: number }
  setPlayer: (x: number, z: number) => void

  /** Camera rotation around the Y axis (radians). 0 = default iso view. Read with getState() in frames. */
  camYaw: number
  setCamYaw: (a: number) => void

  /** Player facing yaw (radians). Used to initialize Street View PoV direction. */
  playerYaw: number
  setPlayerYaw: (a: number) => void

  /** First-person Street View PoV mode (toggled with V or the HUD button). */
  pov: boolean
  setPov: (p: boolean) => void

  colliders: Record<string, Collider>
  addCollider: (c: Collider) => void
  removeCollider: (id: string) => void

  /** NPC the player is near enough to talk to (shown as a prompt). */
  nearbyNpc: { id: string; name: string } | null
  setNearbyNpc: (n: { id: string; name: string } | null) => void

  interactables: Record<string, Interactable>
  addInteractable: (i: Interactable) => void
  removeInteractable: (id: string) => void
  /** Nearest interactable in range (drives the prompt). */
  nearbyInteract: { id: string; prompt: string } | null
  setNearbyInteract: (n: { id: string; prompt: string } | null) => void

  /** Current emote, cancelled by walking. Keys 1 wave, 2 dance, 3 sit. */
  emote: Emote | null
  setEmote: (e: Emote | null) => void

  /** Active bench seat when sitting via interactable; cleared on stand-up or walking. */
  seat: Seat | null
  setSeat: (s: Seat | null) => void

  /** Photo mode: HUD hidden, NPCs frozen, player input ignored. Toggled with P. */
  photo: boolean
  setPhoto: (p: boolean) => void

  /** Click/tap-to-move destination on the ground plane. */
  moveTarget: { x: number; z: number } | null
  setMoveTarget: (t: { x: number; z: number } | null) => void

  /** Sound is muted (toggled with M or the HUD button). */
  muted: boolean
  setMuted: (m: boolean) => void

  dialogue: Dialogue | null
  /** How many times the player has talked to each NPC this session (id -> count). */
  talked: Record<string, number>
  /** Returns the previous count and increments it. */
  markTalked: (id: string) => number
  openDialogue: (speaker: string, lines: string[], choices?: DialogueChoice[]) => void
  chooseDialogue: (i: number) => void
  /** Things the player has done or said (set by dialogue choices). */
  flags: Record<string, boolean>
  advanceDialogue: () => void
  closeDialogue: () => void
}

export const useWorld = create<WorldState>((set, get) => ({
  player: { x: LAYOUT.playerSpawn.x, z: LAYOUT.playerSpawn.z },
  setPlayer: (x, z) => set({ player: { x, z } }),

  camYaw: 0,
  setCamYaw: (a) => set({ camYaw: a }),

  playerYaw: Math.PI / 4,
  setPlayerYaw: (a) => set({ playerYaw: a }),

  pov: false,
  setPov: (p) => set(p ? { pov: true, moveTarget: null } : { pov: false }),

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

  interactables: {},
  addInteractable: (i) => set((s) => ({ interactables: { ...s.interactables, [i.id]: i } })),
  removeInteractable: (id) =>
    set((s) => {
      const next = { ...s.interactables }
      delete next[id]
      return { interactables: next }
    }),
  nearbyInteract: null,
  setNearbyInteract: (n) => set((s) => (s.nearbyInteract?.id === n?.id ? s : { nearbyInteract: n })),

  emote: null,
  setEmote: (e) => set({ emote: e }),

  seat: null,
  setSeat: (s) => set(s ? { seat: s, emote: 'sit', moveTarget: null } : { seat: null }),

  photo: false,
  setPhoto: (p) => set(p ? { photo: true, moveTarget: null } : { photo: false }),

  moveTarget: null,
  setMoveTarget: (t) => set({ moveTarget: t }),

  muted: false,
  setMuted: (m) => set({ muted: m }),

  dialogue: null,
  talked: {},
  markTalked: (id) => {
    const n = get().talked[id] ?? 0
    set((s) => ({ talked: { ...s.talked, [id]: n + 1 } }))
    return n
  },
  openDialogue: (speaker, lines, choices) => set({ dialogue: { speaker, lines, index: 0, choices }, moveTarget: null }),
  flags: {},
  chooseDialogue: (i) =>
    set((s) => {
      const d = s.dialogue
      const c = d?.choices?.[i]
      if (!d || !c || d.index < d.lines.length - 1) return s
      return {
        dialogue: { speaker: d.speaker, lines: c.reply, index: 0 },
        flags: c.set ? { ...s.flags, [c.set]: true } : s.flags,
      }
    }),
  advanceDialogue: () =>
    set((s) => {
      if (!s.dialogue) return s
      const i = s.dialogue.index + 1
      if (i >= s.dialogue.lines.length && s.dialogue.choices) return s // waiting for a choice
      return i >= s.dialogue.lines.length ? { dialogue: null } : { dialogue: { ...s.dialogue, index: i } }
    }),
  closeDialogue: () => set({ dialogue: null }),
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

/** Walkable bounds. The river (z < minZ) is not walkable. */
export const WORLD = { minX: -40, maxX: 40, minZ: -11, maxZ: 41 } as const
