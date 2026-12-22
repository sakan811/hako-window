import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { WORLD } from '../core/store'
import { pencil } from '../core/materials'
import { sectionDef } from '../core/sections'
import { Collide } from '../props/parts'
import { bermY, instanced, rng, xf } from './util'

interface Seg {
  ax: number
  az: number
  bx: number
  bz: number
  w: number
  /** defaults to the sandy path colour */
  color?: string
}

const PLAZA = { x: LAYOUT.bigTree.x, z: LAYOUT.bigTree.z, r: LAYOUT.plazaRadius }

const HALL = LAYOUT.hallway

const PATHS: Seg[] = [
  // the hallway: a broad paved promenade from the riverside walk to the market hall
  { ax: 0, az: HALL.minZ, bx: 0, bz: HALL.maxZ + 0.5, w: HALL.halfWidth * 2 },
  { ax: 0, az: -22, bx: 0, bz: -42.4, w: 10.4 }, // north promenade over the far bank (the footbridge has its own deck, the streets their own planes)
  { ax: -39, az: -10.5, bx: 39, bz: -10.5, w: 1.4 }, // riverside walkway (full width)
  // west (London): lanes to the pub, wheel, carousel, rink and the chalet street
  { ax: -5, az: -4.5, bx: -22, bz: -4.5, w: 2.2 },
  { ax: -15, az: -4.5, bx: -15, bz: -6.5, w: 1.4 }, // spur to the double-decker
  { ax: -22, az: -4.5, bx: -23.4, bz: -4.2, w: 1.6 }, // forecourt to the pub door
  { ax: -22, az: -4.5, bx: -22, bz: -10.2, w: 1.6 }, // spur north around the pub to Elizabeth Tower
  { ax: -22, az: -10.2, bx: -32, bz: -10.2, w: 1.6 },
  { ax: -32, az: -10.2, bx: -32, bz: -6.8, w: 1.6 },
  { ax: -32, az: -6.8, bx: -30.5, bz: -2.0, w: 1.5 }, // loop south around Elizabeth Tower to carousel
  { ax: -30.5, az: -2.0, bx: -29, bz: 2.5, w: 1.5 },
  { ax: -29, az: 2.5, bx: -39.5, bz: 4.5, w: 1.4 }, // spur to the west gate
  { ax: -5, az: 5, bx: -23, bz: 5, w: 1.8 },
  { ax: -12, az: 5, bx: -12, bz: 12.5, w: 1.4 }, // spur to the warming hut
  { ax: -15.65, az: 11.5, bx: -12, bz: 11.5, w: 1.4 }, // spur to the rink's east gate
  // round the outside of the hut's east end to the +z door and bench
  { ax: -12, az: 12.5, bx: -9.8, bz: 12.5, w: 1.4 },
  { ax: -9.8, az: 12.5, bx: -9.8, bz: 16.4, w: 1.4 },
  { ax: -9.8, az: 16.4, bx: -12.3, bz: 16.4, w: 1.4 },
  { ax: -23, az: 5, bx: -23, bz: 6.6, w: 1.4 },
  { ax: -23, az: 6.6, bx: -37.6, bz: 6.6, w: 1.4 }, // link west around the igloo
  { ax: -37.6, az: 6.6, bx: -37.6, bz: 14.2, w: 1.4 },
  { ax: -37.6, az: 14.2, bx: -34.8, bz: 14.2, w: 1.4 }, // igloo +z doorstep
  { ax: -34.8, az: 14.2, bx: -34.5, bz: 16.2, w: 1.4 }, // spur to the Christmas fir lot
  { ax: -5, az: 22, bx: -33, bz: 22, w: 2.0 }, // chalet street aisle
  { ax: -33, az: 22, bx: -33, bz: 26.2, w: 1.4 }, // spur around to the reindeer pen gate
  { ax: -33, az: 26.2, bx: -36.5, bz: 26.2, w: 1.4 },
  { ax: -5, az: 30.5, bx: -22, bz: 30.5, w: 1.6 },
  { ax: -14.5, az: 30.5, bx: -14.5, bz: 33.5, w: 1.4 }, // spur to the west pavilion
  // spur round the east side of the bandstand to its front steps (the stage itself is walkable, keep the path off it)
  { ax: -19.2, az: 30.5, bx: -15.9, bz: 32.4, w: 1.4 },
  { ax: -15.9, az: 32.4, bx: -15.9, bz: 40.2, w: 1.4 },
  { ax: -15.9, az: 40.2, bx: -19.2, bz: 40.3, w: 1.4 },
  { ax: -22, az: 30.5, bx: -23.5, bz: 36.8, w: 1.4 }, // spur to the snowman family
  { ax: -23.5, az: 36.8, bx: -32.9, bz: 38, w: 1.4 }, // lane to the cottage door
  { ax: -32.9, az: 38, bx: -32.9, bz: 36.8, w: 1.8 }, // doorstep
  { ax: -23, az: 5, bx: -29, bz: 2.5, w: 1.6 }, // spur to the carousel
  // east (Tokyo): Nakamise lane (pale gravel) to the shrine, tunnel lane, cocoa lane, alley, south plaza
  { ax: 5, az: -4.5, bx: 36, bz: -4.5, w: 3.2, color: P.stone },
  { ax: 35, az: -4.5, bx: 35, bz: -6.5, w: 2.4, color: P.stone }, // forecourt in front of the shrine steps
  { ax: 30.5, az: 7.4, bx: 33.0, bz: 7.4, w: 1.4 }, // spur to the mochitsuki corner
  { ax: 34.2, az: 26.0, bx: 35.4, bz: 26.0, w: 1.4 }, // stub to the ashiyu foot bath
  { ax: 5, az: 10.5, bx: 28, bz: 10.5, w: 2.6 },
  { ax: 7.6, az: 10.5, bx: 7.6, bz: 16.7, w: 1.4 }, // stub to the omikuji rack
  { ax: 28, az: 10.5, bx: 34.6, bz: 13.2, w: 1.8 }, // spur to the star flyer
  { ax: 5, az: 5.0, bx: 21, bz: 5.0, w: 2.2 },
  { ax: 24, az: 5.0, bx: 30.5, bz: 5.0, w: 1.8 }, // continue east from koi pond bridge
  { ax: 30.5, az: 5.0, bx: 30.5, bz: 10.8, w: 1.8 }, // link south to the flyer spur
  { ax: 30.5, az: 5.0, bx: 39.5, bz: 6.5, w: 1.4 }, // spur to the east gate
  { ax: 30.5, az: 5.0, bx: 31.4, bz: 4.6, w: 1.4 }, // stub to the kumade stall
  { ax: 5, az: 22, bx: 34.2, bz: 22, w: 2.2 },
  { ax: 34.2, az: 22, bx: 34.2, bz: 28.3, w: 1.6 }, // east link around izakaya row B
  { ax: 34.2, az: 28.3, bx: 28.5, bz: 28.3, w: 1.6 },
  { ax: 28.5, az: 28.3, bx: 28.5, bz: 35.5, w: 1.6 },
  { ax: 5, az: 30.5, bx: 28.5, bz: 30.5, w: 1.8 },
  { ax: 14.5, az: 30.5, bx: 14.5, bz: 33.5, w: 1.4 }, // spur to the east pavilion
  { ax: 22.0, az: 30.5, bx: 22.0, bz: 33.6, w: 1.4 }, // spur to the imagawayaki cart's +x counter
  { ax: 28.5, az: 35.5, bx: 34.5, bz: 35.5, w: 1.8 }, // konbini entrance apron
  { ax: 29.6, az: 35.5, bx: 29.6, bz: 38.0, w: 1.4 }, // stub to the tea pavilion door
  { ax: 29.6, az: 38.0, bx: 32.5, bz: 38.6, w: 1.4 }, // stub to the kotatsu terrace
]

const FLOWERBEDS = LAYOUT.flowerbeds

// The grass covers the base board of the display case south of the river; the far bank fills it north of the river.
const D = LAYOUT.diorama
const GRASS = { minX: D.minX, maxX: D.maxX, minZ: -12, maxZ: D.maxZ }
const FAR_BANK = { minZ: LAYOUT.fuyuCore.minZ, maxZ: LAYOUT.river.z - LAYOUT.river.width / 2 + 0.5 }

/** Metres the berm takes to come down to the slab at the cut edge of a section. */
const EDGE = 1.6

const FLOWER_COLS = [P.pink, P.red, P.cream, P.gold, P.purple]

function distToSeg(px: number, pz: number, s: Seg): number {
  const dx = s.bx - s.ax
  const dz = s.bz - s.az
  const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(px - (s.ax + dx * t), pz - (s.az + dz * t))
}

const RINK = LAYOUT.iceRink
/** Cobble border sits this far outside the rink's fence. */
const RINK_BORDER = 0.7

/** Round props (star flyer, light tree, statue, igloo) that snow should stay off. */
const SOLID_DISCS = [
  { x: LAYOUT.starFlyer.x, z: LAYOUT.starFlyer.z, r: 2.9 },
  { x: LAYOUT.carousel.x, z: LAYOUT.carousel.z, r: 3.3 },
  { x: LAYOUT.ferrisWheel.x, z: LAYOUT.ferrisWheel.z, r: 4 },
  { x: LAYOUT.pub.x, z: LAYOUT.pub.z, r: 5.3 },
  { x: LAYOUT.elizabethTower.x, z: LAYOUT.elizabethTower.z, r: 3.5 },
  { x: LAYOUT.konbini.x, z: LAYOUT.konbini.z, r: 5.3 },
  { x: LAYOUT.kaminarimon.x, z: LAYOUT.kaminarimon.z, r: 5 },
  { x: LAYOUT.doubleDecker.x, z: LAYOUT.doubleDecker.z, r: 5.2 },
  { x: LAYOUT.shrine.x, z: LAYOUT.shrine.z, r: 3.6 },
  { x: LAYOUT.pond.x, z: LAYOUT.pond.z, r: LAYOUT.pond.r + 0.8 },
  { x: LAYOUT.cocoaHut.x, z: LAYOUT.cocoaHut.z, r: 2 },
  { x: LAYOUT.lightTree.x, z: LAYOUT.lightTree.z, r: 1.6 },
  { x: LAYOUT.statue.x, z: LAYOUT.statue.z, r: 1.4 },
  { x: LAYOUT.reindeerPen.x, z: LAYOUT.reindeerPen.z, r: 3.8 },
  { x: LAYOUT.igloo.x, z: LAYOUT.igloo.z, r: LAYOUT.igloo.r + 0.4 },
  ...LAYOUT.pavilions.map((p) => ({ x: p.x, z: p.z, r: 2.2 })),
  ...LAYOUT.marketStalls.map((p) => ({ x: p.x, z: p.z, r: 2.2 })),
  ...LAYOUT.yatai.map((p) => ({ x: p.x, z: p.z, r: 2.2 })),
  ...LAYOUT.izakayas.map((p) => ({ x: p.x, z: p.z, r: 2.6 })),
  ...LAYOUT.blackCabs.map((p) => ({ x: p.x, z: p.z, r: 2.4 })),
]

/** True where decorative ground (snow, grass tufts) should be kept off. */
function blocked(x: number, z: number): boolean {
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.4) return true
  if (PATHS.some((s) => distToSeg(x, z, s) < s.w / 2 + 1.2)) return true
  if (FLOWERBEDS.some((b) => Math.hypot(x - b.x, z - b.z) < 1.4)) return true
  if (Math.abs(x - RINK.x) < RINK.width / 2 + 0.6 && Math.abs(z - RINK.z) < RINK.depth / 2 + 0.6) return true
  return SOLID_DISCS.some((d) => Math.hypot(x - d.x, z - d.z) < d.r)
}

function PathStrip({ seg }: { seg: Seg }) {
  const dx = seg.bx - seg.ax
  const dz = seg.bz - seg.az
  const len = Math.hypot(dx, dz)
  const yaw = Math.atan2(-dz, dx)
  const geo = useMemo(() => new THREE.PlaneGeometry(len, seg.w), [len, seg.w])
  return (
    <group position={[(seg.ax + seg.bx) / 2, 0.018, (seg.az + seg.bz) / 2]} rotation={[0, yaw, 0]}>
      <mesh geometry={geo} material={pencil(seg.color ?? P.path)} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    </group>
  )
}

function clipSegX(seg: Seg, xRange: readonly [number, number]): Seg | null {
  const [minX, maxX] = xRange
  const dx = seg.bx - seg.ax
  if (Math.abs(dx) < 1e-6) {
    return seg.ax >= minX && seg.ax <= maxX ? seg : null
  }
  const t0 = (minX - seg.ax) / dx
  const t1 = (maxX - seg.ax) / dx
  const lo = Math.max(0, Math.min(t0, t1))
  const hi = Math.min(1, Math.max(t0, t1))
  if (lo >= hi) return null
  return {
    ...seg,
    ax: seg.ax + dx * lo,
    az: seg.az + (seg.bz - seg.az) * lo,
    bx: seg.ax + dx * hi,
    bz: seg.az + (seg.bz - seg.az) * hi,
  }
}

const inX = (x: number, xRange?: readonly [number, number]) => !xRange || (x >= xRange[0] && x <= xRange[1])

/** Small cobbles scattered over the paths and plaza. */
function Pebbles({ paths: activePaths, xRange }: { paths: Seg[]; xRange?: readonly [number, number] }) {
  const { paths, plaza } = useMemo(() => {
    const r = rng(7)
    const pathMs: THREE.Matrix4[] = []
    for (const s of activePaths) {
      const dx = s.bx - s.ax
      const dz = s.bz - s.az
      const len = Math.hypot(dx, dz)
      const nx = -dz / len
      const nz = dx / len
      const n = Math.round(len * Math.max(1.5, s.w * 0.8))
      for (let k = 0; k < n; k++) {
        const t = r()
        const off = (r() - 0.5) * s.w * 0.9
        const x = s.ax + dx * t + nx * off
        const z = s.az + dz * t + nz * off
        pathMs.push(xf(x, 0.035, z, { ry: r() * Math.PI, sx: 0.7 + r() * 0.5, sz: 0.7 + r() * 0.4 }))
      }
    }
    const plazaMs: THREE.Matrix4[] = []
    if (inX(PLAZA.x, xRange)) {
      // Ring of larger setts around the plaza edge.
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2
        plazaMs.push(
          xf(PLAZA.x + Math.cos(a) * (PLAZA.r - 0.55), 0.06, PLAZA.z + Math.sin(a) * (PLAZA.r - 0.55), {
            ry: Math.atan2(-Math.cos(a), -Math.sin(a)),
          }),
        )
      }
      for (let i = 0; i < 70; i++) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * (PLAZA.r - 0.8)
        plazaMs.push(xf(PLAZA.x + Math.cos(a) * d, 0.06, PLAZA.z + Math.sin(a) * d, { ry: r() * Math.PI }))
      }
    }
    // Cobble border running round the outside of the ice rink.
    const rinkMs: THREE.Matrix4[] = []
    if (inX(RINK.x, xRange)) {
      const hw = RINK.width / 2 + RINK_BORDER
      const hd = RINK.depth / 2 + RINK_BORDER
      const corners = [
        [-hw, -hd],
        [hw, -hd],
        [hw, hd],
        [-hw, hd],
      ]
      for (let e = 0; e < 4; e++) {
        const [ax, az] = corners[e] ?? [0, 0]
        const [bx, bz] = corners[(e + 1) % 4] ?? [0, 0]
        const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.4)
        for (let k = 0; k < n; k++) {
          const t = k / n
          rinkMs.push(xf(RINK.x + ax + (bx - ax) * t, 0.03, RINK.z + az + (bz - az) * t, { ry: r() * Math.PI }))
        }
      }
    }
    return {
      paths: instanced(new THREE.BoxGeometry(0.12, 0.02, 0.09), pencil(P.path), pathMs),
      plaza: instanced(new THREE.BoxGeometry(0.22, 0.04, 0.16), pencil(P.stoneShade), [...plazaMs, ...rinkMs]),
    }
  }, [activePaths, xRange])
  return (
    <>
      <primitive object={paths} />
      <primitive object={plaza} />
    </>
  )
}

const SOFT_SNOW = P.softSnow

function Snowdrifts({ xRange }: { xRange?: readonly [number, number] }) {
  const { snow, dark } = useMemo(() => {
    const r = rng(21)
    const snowMs: THREE.Matrix4[] = []
    const darkMs: THREE.Matrix4[] = []
    // Drifts follow a smooth noise field, so snow lies in connected sheets with grassy gaps instead of polka dots.
    const cover = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.21 + z * 0.13) + 0.25 * Math.sin(z * 0.37 - x * 0.17 + 1.3)
    for (let i = 0; i < 9000 && snowMs.length < 900; i++) {
      const x = -40 + r() * 80
      const z = -11 + r() * 52
      if (!inX(x, xRange) || blocked(x, z) || cover(x, z) < 0.42 + r() * 0.3) continue
      const s = 0.45 + r() * 0.7
      snowMs.push(xf(x, 0.032, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    // the margins of the base board, beyond the fence: denser snowfield, kept off the berm's slope
    if (!xRange || xRange[0] < WORLD.minX - 1 || xRange[1] > WORLD.maxX + 1) {
      for (let i = 0; i < 6000 && snowMs.length < 1400; i++) {
        const x = D.minX + 1 + r() * (D.maxX - D.minX - 2)
        const z = -11 + r() * (LAYOUT.fuyuCore.maxZ - 1 + 11)
        // on a section's slab, clear of the strip where the berm runs down to the cut edge
        if (xRange && (x < xRange[0] + EDGE + 1.5 || x > xRange[1] - EDGE - 1.5 || z > 44 - EDGE - 1.5)) continue
        if (Object.values(LAYOUT.lawnScenes).some((l) => Math.hypot(x - l.x, z - l.z) < 3.4)) continue // they bring their own ground
        const out = z < 46 ? Math.max(x - 41, 0) : 0
        const margin = x < WORLD.minX - 1 || x > WORLD.maxX + 1 || z > LAYOUT.south.oldFenceZ + 0.5
        const onDome = Math.abs(x - LAYOUT.domedHall.x) < 4.5 && Math.abs(z - LAYOUT.domedHall.z) < LAYOUT.domedHall.length / 2 + 1.5
        if (!margin || onDome || (out > 0 && out < 4.5) || blocked(x, z) || cover(x, z) < 0.3 + r() * 0.3) continue
        const s = 0.6 + r() * 0.9
        // tilted with the berm, or a wide drift hovers over the downhill side
        const slopeX = bermY(x + 0.5, z) - bermY(x - 0.5, z)
        const slopeZ = bermY(x, z + 0.5) - bermY(x, z - 0.5)
        snowMs.push(xf(x, bermY(x, z) + 0.04, z, { rx: -Math.atan(slopeZ), rz: Math.atan(slopeX), sx: s * (1 + r() * 0.6), sz: s }))
      }
    }
    for (let i = 0; i < 4000 && darkMs.length < 170; i++) {
      const x = -40 + r() * 80
      const z = -11 + r() * 52
      if (!inX(x, xRange) || blocked(x, z)) continue
      const s = 0.8 + r() * 1.4
      darkMs.push(xf(x, 0.01, z, { sx: s, sz: s * (0.6 + r() * 0.6), ry: r() * Math.PI }))
    }
    const disc = new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2)
    const discDark = new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2)
    return {
      snow: instanced(disc, pencil(SOFT_SNOW, { kind: 'snow' }), snowMs),
      dark: instanced(discDark, pencil(P.grassDark), darkMs),
    }
  }, [xRange])
  return (
    <>
      <primitive object={snow} />
      <primitive object={dark} />
    </>
  )
}

function FlowerBed({ x, z, seed }: { x: number; z: number; seed: number }) {
  const rimGeo = useMemo(() => new THREE.CylinderGeometry(0.95, 1.0, 0.22, 12), [])
  const soilGeo = useMemo(() => new THREE.CylinderGeometry(0.8, 0.8, 0.04, 12), [])
  const { flowers, bushes } = useMemo(() => {
    const r = rng(seed)
    const fMs: THREE.Matrix4[] = []
    const fCols: string[] = []
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * 0.62
      fMs.push(xf(Math.cos(a) * d, 0.3 + r() * 0.04, Math.sin(a) * d, { s: 0.8 + r() * 0.4 }))
      fCols.push(FLOWER_COLS[Math.floor(r() * FLOWER_COLS.length)] ?? P.pink)
    }
    const bMs: THREE.Matrix4[] = []
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      bMs.push(xf(Math.cos(a) * 1.0, 0.2, Math.sin(a) * 1.0, { sy: 0.8, s: 1 }))
    }
    return {
      flowers: instanced(new THREE.SphereGeometry(0.1, 6, 4), pencil(P.white), fMs, fCols),
      bushes: instanced(new THREE.IcosahedronGeometry(0.3, 0), pencil(P.pine, { kind: 'foliage' }), bMs),
    }
  }, [seed])
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={rimGeo} material={pencil(P.stone)} position={[0, 0.11, 0]} castShadow receiveShadow />
      <mesh geometry={soilGeo} material={pencil(P.woodDark)} position={[0, 0.23, 0]} receiveShadow />
      <primitive object={flowers} />
      <primitive object={bushes} />
      <Collide x={x} z={z} r={1.0} />
    </group>
  )
}

/** Grass ground, paths, plaza, snow dusting, flowerbeds and far bank. Optionally clipped to `xRange` for a single city section. */
export function Ground({ xRange }: { xRange?: readonly [number, number] }) {
  const minX = xRange ? xRange[0] : GRASS.minX
  const maxX = xRange ? xRange[1] : GRASS.maxX
  const maxZ = xRange ? 44 : GRASS.maxZ
  const plazaGeo = useMemo(() => new THREE.CylinderGeometry(PLAZA.r, PLAZA.r, 0.04, 28), [])
  const gw = maxX - minX
  const gd = maxZ - GRASS.minZ
  const grassGeo = useMemo(() => {
    // Subdivided so the margin beyond the walkable area can roll up into a soft berm (only the east margin does).
    if (bermY(maxX, 0) <= 0) return new THREE.PlaneGeometry(gw, gd)
    const g = new THREE.PlaneGeometry(gw, gd, Math.round(gw / 1.5), Math.round(gd / 1.5))
    const pos = g.attributes.position as THREE.BufferAttribute
    const cx = (minX + maxX) / 2
    const cz = (GRASS.minZ + maxZ) / 2
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx
      const wz = -pos.getY(i) + cz
      // a section's slab has no case rim to hide its cut edge, so there the berm comes down to the deck
      const edge = xRange ? Math.min(1, (maxX - wx) / EDGE, (maxZ - wz) / EDGE, (wz - GRASS.minZ) / EDGE) : 1
      const y = bermY(wx, wz) * edge
      if (y > 0) pos.setZ(i, y)
    }
    g.computeVertexNormals()
    return g
  }, [gw, gd, minX, maxX, maxZ, xRange])
  const farBankGeo = useMemo(() => new THREE.PlaneGeometry(D.maxX - D.minX, FAR_BANK.maxZ - FAR_BANK.minZ), [])
  // the North section's ground, beyond the original far bank (empty for now)
  const northGeo = useMemo(() => new THREE.PlaneGeometry(D.maxX - D.minX, FAR_BANK.minZ - D.minZ), [])
  const activePaths = useMemo(
    () => (xRange ? PATHS.filter((s) => s.az > FAR_BANK.maxZ).map((s) => clipSegX(s, xRange)).filter((s): s is Seg => s !== null) : PATHS),
    [xRange],
  )
  const activeFlowerbeds = useMemo(
    () => (xRange ? FLOWERBEDS.filter((b) => inX(b.x, xRange)) : FLOWERBEDS),
    [xRange],
  )
  return (
    <group>
      <mesh
        geometry={grassGeo}
        material={pencil(P.grass)}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(minX + maxX) / 2, 0, (GRASS.minZ + maxZ) / 2]}
        receiveShadow
      />
      {!xRange && (
        <>
          <mesh geometry={farBankGeo} material={pencil(P.grassDark)} rotation={[-Math.PI / 2, 0, 0]}
            position={[(D.minX + D.maxX) / 2, 0, (FAR_BANK.minZ + FAR_BANK.maxZ) / 2]}
            receiveShadow
          />

          <mesh geometry={northGeo} material={pencil(P.grass)} rotation={[-Math.PI / 2, 0, 0]}
            position={[(D.minX + D.maxX) / 2, 0, (D.minZ + FAR_BANK.minZ) / 2]}
            receiveShadow
          />
        </>
      )}

      {activePaths.map((s, i) => (
        <PathStrip key={i} seg={s} />
      ))}
      {inX(PLAZA.x, xRange) && (
        <mesh geometry={plazaGeo} material={pencil(P.cobble)} position={[PLAZA.x, 0.02, PLAZA.z]} receiveShadow />
      )}
      <Pebbles paths={activePaths} xRange={xRange} />
      <Snowdrifts xRange={xRange} />

      {activeFlowerbeds.map((b, i) => (
        <FlowerBed key={i} x={b.x} z={b.z} seed={100 + i} />
      ))}
    </group>
  )
}

/** An x range without the hallway plaza and the rink, whose cobbles are not on this slab. */
const NO_PLAZA = [Infinity, Infinity] as const
const RIVER = sectionDef('river')
const SOUTH_EDGE = RIVER?.maxZ ?? GRASS.minZ
const PROMENADE = LAYOUT.north.promenade
/** The promenade and the riverside walk, plus the start of the hallway up to the cut edge. */
const RIVER_PATHS: Seg[] = [
  ...PATHS.filter((s) => s.az < HALL.minZ + 0.01 && s.bz < HALL.minZ + 0.01),
  { ax: 0, az: HALL.minZ + 0.7, bx: 0, bz: SOUTH_EDGE, w: HALL.halfWidth * 2 },
]

/** Both banks of the river section: the far bank with the promenade, and the strip of the south bank that holds the riverside walk. */
export function RiverBanks() {
  const { far, south } = useMemo(
    () => ({
      far: new THREE.PlaneGeometry(D.maxX - D.minX, FAR_BANK.maxZ - FAR_BANK.minZ),
      south: new THREE.PlaneGeometry(D.maxX - D.minX, SOUTH_EDGE - GRASS.minZ),
    }),
    [],
  )
  const snow = useMemo(() => {
    const r = rng(77)
    const ms: THREE.Matrix4[] = []
    for (let i = 0; i < 4000 && ms.length < 520; i++) {
      const x = D.minX + 2 + r() * (D.maxX - D.minX - 4)
      const north = r() < 0.85
      const z = north ? FAR_BANK.minZ + 1.5 + r() * (FAR_BANK.maxZ - FAR_BANK.minZ - 3.5) : GRASS.minZ + 1.2 + r() * (SOUTH_EDGE - GRASS.minZ - 2.4)
      const cover = 0.5 + 0.25 * Math.sin(x * 0.21 + z * 0.13) + 0.25 * Math.sin(z * 0.37 - x * 0.17 + 1.3)
      if (cover < 0.35 + r() * 0.3 || (Math.abs(x - 41) < 3 && Math.abs(z + 25.8) < 4)) continue // off the lantern path (FarBankRocks.tsx)
      if (north ? Math.abs(x) < PROMENADE.kerbX + 1.2 : RIVER_PATHS.some((s) => distToSeg(x, z, s) < s.w / 2 + 1)) continue
      const s = 0.5 + r() * 0.8
      ms.push(xf(x, 0.032, z, { sx: s * (1 + r() * 0.6), sz: s }))
    }
    return instanced(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), pencil(SOFT_SNOW, { kind: 'snow' }), ms)
  }, [])
  const cx = (D.minX + D.maxX) / 2
  return (
    <group>
      <mesh geometry={far} material={pencil(P.grassDark)} rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, (FAR_BANK.minZ + FAR_BANK.maxZ) / 2]} receiveShadow />
      <mesh geometry={south} material={pencil(P.grass)} rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, (GRASS.minZ + SOUTH_EDGE) / 2]} receiveShadow />
      {RIVER_PATHS.map((s, i) => (
        <PathStrip key={i} seg={s} />
      ))}
      <Pebbles paths={RIVER_PATHS} xRange={NO_PLAZA} />
      <primitive object={snow} />
    </group>
  )
}
