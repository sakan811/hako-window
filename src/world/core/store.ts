import { create } from 'zustand'
import { useSettings } from './settings'
import { LAYOUT } from './layout'
import type { SectionId } from './sections'

/** Circle collider on the XZ ground plane. */
export type Collider = { id: string; x: number; z: number; r: number; /** the person standing here: it never pushes them */ owner?: string }

/** Smooth camera glide destination consumed by CameraRig. */
export type GlideTarget = { x: number; z: number; zoom?: number; yaw?: number; pitch?: number; /** take a few seconds over it (the guided tour) */ slow?: boolean }

/** A place to look at, on whichever layer shows it (`showSpot`, core/rabbit.ts): inside building `room`, the `overview`, else its district (`section`, or the one that owns the ground). */
export type ViewSpot = GlideTarget & { room?: string; overview?: boolean; section?: SectionId }

/** A saved viewpoint: listed in the guide (Places, Districts) and reached with number keys 1-6. */
export type SavedView = ViewSpot & { id: string; label: string; subtitle: string }

/** Brief poetic notification emitted when an evening clock beat fires, with a location to jump to. */
export type EventWhisper = { id: string; text: string; x: number; z: number; zoom: number; expiresAt: number; /** the sight it announces (core/sights.ts), started or restarted by the jump */ sight?: string; /** it is going on in front of the visitor already */ here?: boolean }

const PITCH_ISO = Math.atan2(20, 20 * Math.SQRT2)
const CASE_CX = (LAYOUT.diorama.minX + LAYOUT.diorama.maxX) / 2
const CASE_CZ = (LAYOUT.diorama.minZ + LAYOUT.diorama.maxZ) / 2

function avgPoint(pts: readonly { x: number; z: number }[]): { x: number; z: number } {
  let sx = 0
  let sz = 0
  for (let i = 0; i < pts.length; i++) {
    sx += pts[i]!.x
    sz += pts[i]!.z
  }
  const n = Math.max(1, pts.length)
  return { x: sx / n, z: sz / n }
}

const CHALET_CENTER = avgPoint(LAYOUT.marketStalls)
const YATAI_MAX_X = LAYOUT.yatai.reduce<number>((m, s) => Math.max(m, s.x), LAYOUT.kaminarimon.x)

/** The six saved viewpoints, derived from LAYOUT. */
export const SAVED_VIEWS: readonly SavedView[] = [
  {
    id: 'whole-case',
    label: 'Whole Case',
    subtitle: 'The Diorama',
    overview: true,
    x: CASE_CX,
    z: CASE_CZ,
    zoom: 10,
    yaw: 0,
    pitch: PITCH_ISO,
  },
  {
    id: 'london-chalets',
    label: 'London Chalets',
    subtitle: 'London',
    x: CHALET_CENTER.x,
    z: CHALET_CENTER.z,
    zoom: 44,
    yaw: 0,
    pitch: PITCH_ISO,
  },
  {
    id: 'nakamise-lane',
    label: 'Nakamise Lane',
    subtitle: 'Tokyo',
    x: (LAYOUT.kaminarimon.x + YATAI_MAX_X) / 2,
    z: LAYOUT.kaminarimon.z,
    zoom: 44,
    yaw: 0,
    pitch: PITCH_ISO,
  },
  {
    id: 'shrine-pond',
    label: 'Shrine & Koi Pond',
    subtitle: 'Tokyo',
    x: (LAYOUT.shrine.x + LAYOUT.pond.x) / 2,
    z: (LAYOUT.shrine.z + LAYOUT.pond.z) / 2,
    zoom: 38,
    yaw: 0,
    pitch: PITCH_ISO,
  },
  {
    id: 'pub-interior',
    label: 'Pub Interior',
    subtitle: 'London',
    room: 'pub',
    x: LAYOUT.pub.x,
    z: LAYOUT.pub.z,
    zoom: 85,
    yaw: 0,
    pitch: PITCH_ISO,
  },
  {
    id: 'market-hall',
    label: 'Market Hall',
    subtitle: 'Market Hall',
    x: LAYOUT.marketHall.x,
    z: LAYOUT.marketHall.z,
    zoom: 72,
    yaw: 0,
    pitch: PITCH_ISO,
  },
] as const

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

  /** Smooth camera glide target; cleared on arrival or on any manual camera input. */
  glideTarget: GlideTarget | null
  glideTo: (target: GlideTarget) => void
  clearGlide: () => void

  /** Photo mode: HUD hidden, camera free, moment pauseable. Toggled with P. */
  photo: boolean
  setPhoto: (p: boolean) => void
  /** Whether simulation & props pause (defaults to true when entering photo mode, toggleable with Space). */
  photoPaused: boolean
  setPhotoPaused: (paused: boolean) => void
  /** Miniature tilt-shift blur multiplier (0..2, default 1). */
  photoTiltShift: number
  setPhotoTiltShift: (v: number) => void
  /** Warm-paper postcard border + HAKO WINDOW stamp toggle. */
  photoPostcardFrame: boolean
  setPhotoPostcardFrame: (framed: boolean) => void

  /** Quiet timed-beat whisper shown briefly in the HUD with a camera jump link. */
  eventWhisper: EventWhisper | null
  /** Seconds left of the old year while its last minute is counted down, 0 while the new one is greeted, else null (core/events.ts). */
  countdown: number | null
  setEventWhisper: (w: EventWhisper | null) => void

  /** Sound is muted (toggled with M or the HUD button); kept in the settings for the next visit. */
  muted: boolean
  setMuted: (m: boolean) => void
}

/** Collider adds/removes made in the same tick (a mount burst of ~100 `useCollider` users) are applied in one store update, so the map is copied once, not once per call. */
const pendingColliders = new Map<string, Collider | null>()
function queueCollider(id: string, c: Collider | null): void {
  if (pendingColliders.size === 0) queueMicrotask(flushColliders)
  pendingColliders.set(id, c)
}
function flushColliders(): void {
  useWorld.setState((s) => {
    const next = { ...s.colliders }
    for (const [id, c] of pendingColliders) {
      if (c) next[id] = c
      else delete next[id]
    }
    pendingColliders.clear()
    return { colliders: next }
  })
}

export const useWorld = create<WorldState>((set) => ({
  focus: { x: LAYOUT.cameraStart.x, z: LAYOUT.cameraStart.z },

  camYaw: 0,
  setCamYaw: (a) => set({ camYaw: a }),

  colliders: {},
  addCollider: (c) => queueCollider(c.id, c),
  removeCollider: (id) => queueCollider(id, null),

  watching: null,
  setWatching: (id) =>
    set((s) => (s.watching === id && (!id || s.glideTarget === null) ? s : { watching: id, glideTarget: id ? null : s.glideTarget })),
  hovered: null,
  setHovered: (id) => set((s) => (s.hovered === id ? s : { hovered: id })),

  glideTarget: null,
  glideTo: (target) => set({ glideTarget: target, watching: null }),
  clearGlide: () => set((s) => (s.glideTarget === null ? s : { glideTarget: null })),

  photo: false,
  setPhoto: (p) => set({ photo: p, photoPaused: p }),
  photoPaused: false,
  setPhotoPaused: (paused) => set({ photoPaused: paused }),
  photoTiltShift: 1,
  setPhotoTiltShift: (v) => set({ photoTiltShift: Math.max(0, Math.min(2, Number.isFinite(v) ? v : 1)) }),
  photoPostcardFrame: false,
  setPhotoPostcardFrame: (framed) => set({ photoPostcardFrame: framed }),

  eventWhisper: null,
  countdown: null,
  setEventWhisper: (w) => set({ eventWhisper: w }),

  muted: useSettings.getState().muted,
  setMuted: (m) => {
    set({ muted: m })
    useSettings.getState().setMuted(m)
  },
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

/** True when a walker of radius `selfR` centred at (x, z) overlaps a no-go rectangle (strictly inside its padded edge). */
function inNoGo(x: number, z: number, selfR: number): boolean {
  for (let i = 0; i < NO_GO.length; i++) {
    const n = NO_GO[i]!
    if (x > n.minX - selfR && x < n.maxX + selfR && z > n.minZ - selfR && z < n.maxZ + selfR) return true
  }
  return false
}

/** Push a point out of every collider (but `self`'s own) and clamp to world bounds. Repeats so a push never ends inside a neighbour. */
export function resolveMovement(x: number, z: number, selfR = 0.4, self?: string): { x: number; z: number } {
  const grid = colliderGrid()
  // Overlapping circles (shop fronts, rail chains) can push a point back and forth, so allow several passes.
  for (let pass = 0; pass < 8; pass++) {
    let moved = false
    const bucket = grid.get(cellKey(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)))
    if (bucket) {
      for (let i = 0; i < bucket.length; i++) {
        const c = bucket[i]!
        if (self !== undefined && c.owner === self) continue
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
    // No-go rectangles (water, far bank): leave by the nearest side that stays inside WORLD and is not inside another rectangle.
    for (let i = 0; i < NO_GO.length; i++) {
      const n = NO_GO[i]!
      const x0 = n.minX - selfR
      const x1 = n.maxX + selfR
      const z0 = n.minZ - selfR
      const z1 = n.maxZ + selfR
      if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue
      let best = Infinity
      let nx = x
      let nz = z
      // a shallow overlap leaves by the nearest side (the next pass settles a corner between two rectangles); a deep one
      // (a teleport or a spawn) must land on a spot that is not inside another rectangle
      const shallow = Math.min(x - x0, x1 - x, z - z0, z1 - z) < 0.5
      for (let k = 0; k < 4; k++) {
        const cx = k === 0 ? x0 : k === 1 ? x1 : Math.max(WORLD.minX, Math.min(WORLD.maxX, x))
        const cz = k === 2 ? z0 : k === 3 ? z1 : Math.max(WORLD.minZ, Math.min(WORLD.maxZ, z))
        const d = k === 0 ? x - x0 : k === 1 ? x1 - x : k === 2 ? z - z0 : z1 - z
        if (d >= best || cx < WORLD.minX || cx > WORLD.maxX || cz < WORLD.minZ || cz > WORLD.maxZ) continue
        if (!shallow && inNoGo(cx, cz, selfR)) continue
        best = d
        nx = cx
        nz = cz
      }
      if (best < Infinity) {
        x = nx
        z = nz
        moved = true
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

/** Walkable bounds for NPCs (the river and far bank inside it are carved out by NO_GO). */
export const WORLD = { minX: -40, maxX: 40, minZ: -86, maxZ: 122 } as const

/** Rectangles inside WORLD that nobody can enter: the river and the far bank, apart from the footbridge and promenade (LAYOUT.north), and the pine wood round the Christmas Grove. */
export const NO_GO = [...LAYOUT.north.noGo, ...LAYOUT.grove.noGo]
