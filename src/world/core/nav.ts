import { NO_GO, WORLD, useWorld, type Collider } from './store'

/**
 * Grid A* over the walkable plane, built from the registered circle colliders (so it is map-agnostic).
 * Used by NPC routes and outings so walkers go around stalls instead of pinning against them.
 */

export type NavPoint = { x: number; z: number }

const CELL = 0.5
/** Agent radius used to inflate colliders, matching `resolveMovement(..., 0.4)`. */
const PAD = 0.4
const COLS = Math.ceil((WORLD.maxX - WORLD.minX) / CELL)
const ROWS = Math.ceil((WORLD.maxZ - WORLD.minZ) / CELL)
const SQRT2 = Math.SQRT2

let gridFor: Record<string, Collider> | null = null
let blocked = new Uint8Array(COLS * ROWS)
/** Bumped whenever the grid is rebuilt, so followers know to re-plan. */
let gridVersion = 0

const cx = (col: number) => WORLD.minX + (col + 0.5) * CELL
const cz = (row: number) => WORLD.minZ + (row + 0.5) * CELL
const colOf = (x: number) => Math.max(0, Math.min(COLS - 1, Math.floor((x - WORLD.minX) / CELL)))
const rowOf = (z: number) => Math.max(0, Math.min(ROWS - 1, Math.floor((z - WORLD.minZ) / CELL)))

/** Which connected area each free cell belongs to (0 = blocked), and each area's cell count. Rebuilt with the grid. */
const area = new Int32Array(COLS * ROWS)
let areaSize: number[] = [0]
/** The open ground: the largest area. */
let openArea = 0
const stack = new Int32Array(COLS * ROWS)
/** An area this small (4 m2) is a nook between props that nobody belongs in, not a room. */
const NOOK_CELLS = 16

function labelAreas(): void {
  area.fill(0)
  areaSize = [0]
  for (let i = 0; i < area.length; i++) {
    if (blocked[i] || area[i]) continue
    const id = areaSize.length
    let size = 0
    let n = 0
    stack[n++] = i
    area[i] = id
    while (n > 0) {
      const cur = stack[--n] as number
      size++
      const c = cur % COLS
      if (c > 0 && !blocked[cur - 1] && !area[cur - 1]) area[(stack[n++] = cur - 1)] = id
      if (c < COLS - 1 && !blocked[cur + 1] && !area[cur + 1]) area[(stack[n++] = cur + 1)] = id
      if (cur >= COLS && !blocked[cur - COLS] && !area[cur - COLS]) area[(stack[n++] = cur - COLS)] = id
      if (cur + COLS < area.length && !blocked[cur + COLS] && !area[cur + COLS]) area[(stack[n++] = cur + COLS)] = id
    }
    areaSize.push(size)
  }
  openArea = areaSize.indexOf(Math.max(...areaSize))
}

function ensureGrid(): void {
  const { colliders } = useWorld.getState()
  if (colliders === gridFor) return
  gridFor = colliders
  gridVersion++
  blocked.fill(0)
  for (const n of NO_GO) {
    for (let r = rowOf(n.minZ - PAD); r <= rowOf(n.maxZ + PAD); r++) {
      for (let k = colOf(n.minX - PAD); k <= colOf(n.maxX + PAD); k++) {
        if (cx(k) > n.minX - PAD && cx(k) < n.maxX + PAD && cz(r) > n.minZ - PAD && cz(r) < n.maxZ + PAD) blocked[r * COLS + k] = 1
      }
    }
  }
  for (const c of Object.values(colliders)) {
    const rad = c.r + PAD
    const c0 = colOf(c.x - rad)
    const c1 = colOf(c.x + rad)
    const r0 = rowOf(c.z - rad)
    const r1 = rowOf(c.z + rad)
    for (let r = r0; r <= r1; r++) {
      for (let k = c0; k <= c1; k++) {
        const dx = cx(k) - c.x
        const dz = cz(r) - c.z
        if (dx * dx + dz * dz < rad * rad) blocked[r * COLS + k] = 1
      }
    }
  }
  labelAreas()
}

/** Nearest unblocked cell index to (x, z), searching outward in rings; -1 if none within `maxRing`. `inArea` limits it to one connected area. */
function nearestFree(x: number, z: number, maxRing = 12, inArea = 0): number {
  const c0 = colOf(x)
  const r0 = rowOf(z)
  if (!blocked[r0 * COLS + c0] && (!inArea || area[r0 * COLS + c0] === inArea)) return r0 * COLS + c0
  let best = -1
  let bestD = Infinity
  for (let ring = 1; ring <= maxRing && best < 0; ring++) {
    for (let r = r0 - ring; r <= r0 + ring; r++) {
      for (let k = c0 - ring; k <= c0 + ring; k++) {
        if (Math.max(Math.abs(r - r0), Math.abs(k - c0)) !== ring) continue
        if (r < 0 || r >= ROWS || k < 0 || k >= COLS || blocked[r * COLS + k] || (inArea && area[r * COLS + k] !== inArea)) continue
        const d = (cx(k) - x) ** 2 + (cz(r) - z) ** 2
        if (d < bestD) {
          bestD = d
          best = r * COLS + k
        }
      }
    }
  }
  return best
}

/** True when the straight segment crosses no blocked cell (sampled every ~0.25 m). */
function lineClear(x0: number, z0: number, x1: number, z1: number): boolean {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const n = Math.max(1, Math.ceil(len / (CELL * 0.5)))
  for (let i = 1; i <= n; i++) {
    const t = i / n
    if (blocked[rowOf(z0 + (z1 - z0) * t) * COLS + colOf(x0 + (x1 - x0) * t)]) return false
  }
  return true
}

// ---- binary min-heap keyed by f-score (parallel typed arrays, reused between searches) ----
const heapIdx = new Int32Array(COLS * ROWS * 8)
const heapF = new Float32Array(COLS * ROWS * 8)
let heapN = 0
function push(i: number, f: number): void {
  let n = heapN++
  while (n > 0) {
    const p = (n - 1) >> 1
    if ((heapF[p] as number) <= f) break
    heapIdx[n] = heapIdx[p] as number
    heapF[n] = heapF[p] as number
    n = p
  }
  heapIdx[n] = i
  heapF[n] = f
}
function pop(): number {
  const top = heapIdx[0] as number
  heapN--
  if (heapN > 0) {
    const i = heapIdx[heapN] as number
    const f = heapF[heapN] as number
    let n = 0
    for (;;) {
      let c = 2 * n + 1
      if (c >= heapN) break
      if (c + 1 < heapN && (heapF[c + 1] as number) < (heapF[c] as number)) c++
      if ((heapF[c] as number) >= f) break
      heapIdx[n] = heapIdx[c] as number
      heapF[n] = heapF[c] as number
      n = c
    }
    heapIdx[n] = i
    heapF[n] = f
  }
  return top
}

const gScore = new Float32Array(COLS * ROWS)
const cameFrom = new Int32Array(COLS * ROWS)
const closed = new Uint8Array(COLS * ROWS)
const DIRS: Array<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, 1, SQRT2],
  [-1, -1, SQRT2],
]

/**
 * Waypoints from (x0, z0) to (x1, z1), smoothed, excluding the start. When the goal is unreachable the path
 * leads to the reachable cell closest to it. Returns [] when already there or nothing is reachable.
 */
export function findPath(x0: number, z0: number, x1: number, z1: number): NavPoint[] {
  ensureGrid()
  if (!blocked[rowOf(z1) * COLS + colOf(x1)] && lineClear(x0, z0, x1, z1)) return [{ x: x1, z: z1 }]
  let s = nearestFree(x0, z0)
  const g = nearestFree(x1, z1)
  if (s < 0 || g < 0) return []
  // wedged beside a nook between props: start from the nearest cell of the goal's area instead, or they would never get out
  if (area[s] !== area[g] && (areaSize[area[s] as number] as number) < NOOK_CELLS) {
    const out = nearestFree(x0, z0, 3, area[g])
    if (out >= 0) s = out
  }
  const gc = g % COLS
  const gr = (g / COLS) | 0
  const h = (c: number, r: number) => {
    const dx = Math.abs(c - gc)
    const dz = Math.abs(r - gr)
    return dx + dz + (SQRT2 - 2) * Math.min(dx, dz)
  }

  gScore.fill(Infinity)
  closed.fill(0)
  heapN = 0
  gScore[s] = 0
  cameFrom[s] = -1
  push(s, h(s % COLS, (s / COLS) | 0))
  let best = s
  let bestH = h(s % COLS, (s / COLS) | 0)
  let found = false
  while (heapN > 0) {
    const cur = pop()
    if (closed[cur]) continue
    closed[cur] = 1
    const c = cur % COLS
    const r = (cur / COLS) | 0
    const ch = h(c, r)
    if (ch < bestH) {
      bestH = ch
      best = cur
    }
    if (cur === g) {
      found = true
      break
    }
    for (const [dc, dr, cost] of DIRS) {
      const nc = c + dc
      const nr = r + dr
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue
      const ni = nr * COLS + nc
      if (blocked[ni] || closed[ni]) continue
      // no cutting corners past a blocked neighbour
      if (dc !== 0 && dr !== 0 && (blocked[r * COLS + nc] || blocked[nr * COLS + c])) continue
      const tg = (gScore[cur] as number) + cost
      if (tg < (gScore[ni] as number)) {
        gScore[ni] = tg
        cameFrom[ni] = cur
        push(ni, tg + h(nc, nr))
      }
    }
  }
  const end = found ? g : best
  const raw: NavPoint[] = []
  for (let i = end; i !== -1 && i !== s; i = cameFrom[i] as number) raw.push({ x: cx(i % COLS), z: cz((i / COLS) | 0) })
  raw.reverse()
  // finish exactly on the requested point, unless it sits inside an inflated collider
  if (found && !blocked[rowOf(z1) * COLS + colOf(x1)]) raw.push({ x: x1, z: z1 })

  // string-pull: from each anchor, jump to the farthest waypoint still in line of sight
  const out: NavPoint[] = []
  let ax = x0
  let az = z0
  let i = 0
  while (i < raw.length) {
    let j = raw.length - 1
    while (j > i && !lineClear(ax, az, (raw[j] as NavPoint).x, (raw[j] as NavPoint).z)) j--
    const p = raw[j] as NavPoint
    out.push(p)
    ax = p.x
    az = p.z
    i = j + 1
  }
  return out
}

/** Per-walker path state. Create one per NPC; `steerTarget` fills and advances it. */
export type Follower = { gx: number; gz: number; path: NavPoint[]; i: number; version: number }
export const newFollower = (): Follower => ({ gx: NaN, gz: NaN, path: [], i: 0, version: -1 })

const REACH = 0.25

/**
 * The point to steer at right now on the way to (tx, tz), or null once the end of the path is reached
 * (or nothing is reachable). Re-plans when the goal moves or the colliders change.
 */
export function steerTarget(f: Follower, x: number, z: number, tx: number, tz: number, endReach = REACH): NavPoint | null {
  ensureGrid()
  if (f.gx !== tx || f.gz !== tz || f.version !== gridVersion) {
    f.gx = tx
    f.gz = tz
    f.version = gridVersion
    f.path = findPath(x, z, tx, tz)
    f.i = 0
    // nothing found: forget the goal so the next frame plans again (the walker may have moved off a blocked cell)
    if (f.path.length === 0) f.gx = NaN
  }
  while (f.i < f.path.length) {
    const p = f.path[f.i] as NavPoint
    const last = f.i === f.path.length - 1
    if (Math.hypot(p.x - x, p.z - z) < (last ? endReach : REACH)) f.i++
    else return p
  }
  return null
}

/**
 * For someone caught inside a solid or shut in, away from the open ground: the nearest open cell. Null when they are on
 * (or right beside) the open ground, or belong where they are: one of `places` is close by or in the same closed space.
 */
export function wayOut(x: number, z: number, places: readonly NavPoint[]): NavPoint | null {
  ensureGrid()
  if (nearestFree(x, z, 2, openArea) >= 0) return null
  const here = nearestFree(x, z, 2)
  const same = (p: NavPoint) => {
    if (Math.hypot(p.x - x, p.z - z) < 2.5) return true
    const there = nearestFree(p.x, p.z, 2)
    return here >= 0 && there >= 0 && area[here] === area[there]
  }
  if (places.some(same)) return null
  const out = nearestFree(x, z, 60, openArea)
  return out < 0 ? null : { x: cx(out % COLS), z: cz((out / COLS) | 0) }
}

/** True when someone can stand at (x, z). */
export function isFree(x: number, z: number): boolean {
  if (x < WORLD.minX || x > WORLD.maxX || z < WORLD.minZ || z > WORLD.maxZ) return false
  ensureGrid()
  return !blocked[rowOf(z) * COLS + colOf(x)]
}

/** True when nothing solid stands between two points. */
export function canSee(x0: number, z0: number, x1: number, z1: number): boolean {
  ensureGrid()
  return lineClear(x0, z0, x1, z1)
}
