import { useEffect, useMemo, useRef } from 'react'
import { PaneGlow } from './PaneGlow'
import type { ReactNode } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { LIVE, RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import type { PencilKind } from '../core/materials'
import { useWorld } from '../core/store'
import { isCutaway, setCutawayShadow } from '../core/view'
import { npcPoses } from '../characters/npcPoses'
import { Box, boxGeo, Collide, Dots, facesCamera } from './parts'
import type { V3 } from './parts'
import { ChristmasHouseInterior } from './ChristmasHouseInterior'
import { InteriorDoor } from './InteriorDoor'
import { ChristmasHouseAnnex } from './MoreAnnexes'
import { useRabbit } from '../core/rabbit'
import { registerFootprint } from '../core/interiors'
import { Swept } from '../scenery/Swept'

// Local frame: origin at the house centre on the ground, +z is the front (door), +x east.
// When the camera zooms in close (core/view.ts isCutaway), the walls facing the current camera (from camYaw) drop to a
// low curb, the roof fades out, and the chimney breast drops with the north wall when that wall faces the camera.
const WALL_H = 3.0
const T = 0.3 // wall thickness
const DOOR_H = 2.3
const FLOOR_TOP = 0.06
const WALL_R = 0.45 // wall collider radius
const LOW_WALL = 0.5 // height the camera-facing walls drop to while cut away
const EAVE_Y = 2.9
const RIDGE_Y = 4.9
const OVERHANG = 0.5
const FADE_RATE = 5
/** Fraction of its height the chimney breast keeps when the north wall drops (about the curb height). */
const CHIMNEY_STUB = 0.1

/** Evenly spaced circle centres from a to b (inclusive) with spacing <= maxStep. */
function chain(ax: number, az: number, bx: number, bz: number, maxStep = 0.75): [number, number][] {
  const len = Math.hypot(bx - ax, bz - az)
  const n = Math.max(1, Math.ceil(len / maxStep))
  return Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n])
}

const NO_SHIFT = [0]

function Window({ x, y = 1.75 }: { x: number; y?: number }) {
  return (
    <group position={[x, y, 0]}>
      <Box size={[1.3, 1.2, T + 0.1]} pos={[0, 0, 0]} color={P.woodDark} />
      <Box size={[1.05, 0.95, T + 0.14]} pos={[0, 0, 0]} color={P.warmLight} lit={1.7} />
      <PaneGlow xs={NO_SHIFT} y={0} z={T / 2 + 0.082} color={P.warmLight} seed={x * 0.61 + y} />
      <Box size={[0.07, 0.95, T + 0.18]} pos={[0, 0, 0]} color={P.woodDark} />
      <Box size={[1.05, 0.07, T + 0.18]} pos={[0, 0, 0]} color={P.woodDark} />
      <Box size={[0.28, 1.2, 0.06]} pos={[-0.78, 0, T / 2 + 0.03]} color={P.clay} />
      <Box size={[0.28, 1.2, 0.06]} pos={[0.78, 0, T / 2 + 0.03]} color={P.clay} />
      <Box size={[1.5, 0.1, 0.34]} pos={[0, -0.65, T / 2 + 0.1]} color={P.snow} />
    </group>
  )
}

function wallSegs(length: number, gap?: number): [number, number][] {
  return gap
    ? [
        [-length / 2, -gap / 2],
        [gap / 2, length / 2],
      ]
    : [[-length / 2, length / 2]]
}

/** Low permanent curb (y = 0..LOW_WALL) under each wall's upper part, which drops away while it faces the camera. */
function LowWallRun({ length, gap }: { length: number; gap?: number }) {
  return (
    <group>
      {wallSegs(length, gap).map(([a, b], i) => {
        const len = b - a
        const c = (a + b) / 2
        return (
          <group key={i}>
            <Box size={[len, 0.36, T + 0.08]} pos={[c, 0.18, 0]} color={P.stoneShade} />
            <Box size={[len, 0.12, T]} pos={[c, 0.42, 0]} color={P.cream} receive />
            <Box size={[len, 0.04, T + 0.06]} pos={[c, 0.5, 0]} color={P.woodDark} />
          </group>
        )
      })}
      {gap !== undefined && (
        <>
          <Box size={[0.16, LOW_WALL, T + 0.1]} pos={[-gap / 2, LOW_WALL / 2, 0]} color={P.woodDark} />
          <Box size={[0.16, LOW_WALL, T + 0.1]} pos={[gap / 2, LOW_WALL / 2, 0]} color={P.woodDark} />
        </>
      )}
    </group>
  )
}

/** A plaster wall run along local x (outward normal +z), with sill, top beam and optional door gap. */
function WallRun({
  length,
  gap,
  windows = [],
  baseY = 0,
  children,
}: {
  length: number
  gap?: number
  windows?: number[]
  baseY?: number
  children?: ReactNode
}) {
  const h = WALL_H - baseY
  const doorH = DOOR_H - baseY
  return (
    <group userData={RIGID}>
      {wallSegs(length, gap).map(([a, b], i) => {
        const len = b - a
        const c = (a + b) / 2
        return (
          <group key={i}>
            <Box size={[len, h, T]} pos={[c, h / 2, 0]} color={P.cream} receive />
            {baseY === 0 && <Box size={[len, 0.45, T + 0.08]} pos={[c, 0.225, 0]} color={P.stoneShade} />}
            <Box size={[len, 0.18, T + 0.08]} pos={[c, h - 0.08, 0]} color={P.woodDark} />
          </group>
        )
      })}
      {gap !== undefined && (
        <>
          <Box size={[gap, WALL_H - DOOR_H, T]} pos={[0, doorH + (WALL_H - DOOR_H) / 2, 0]} color={P.cream} />
          <Box size={[gap + 0.4, 0.24, T + 0.12]} pos={[0, doorH + 0.12, 0]} color={P.woodDark} />
          <Box size={[0.16, doorH, T + 0.1]} pos={[-gap / 2, doorH / 2, 0]} color={P.woodDark} />
          <Box size={[0.16, doorH, T + 0.1]} pos={[gap / 2, doorH / 2, 0]} color={P.woodDark} />
        </>
      )}
      {windows.map((wx) => (
        <Window key={wx} x={wx} y={1.75 - baseY} />
      ))}
      {children}
    </group>
  )
}

const WREATH_GEO = new THREE.TorusGeometry(0.3, 0.09, 8, 20)
const SMOKE_GEO = new THREE.SphereGeometry(0.28, 8, 6)
const WREATH_BERRIES: V3[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + 0.3
  return [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.09] as V3
})

/** A private clone of pencil() so it can fade without touching the shared cache; keeps the pencil surface pass. */
function fadeToon(color: string, kind: PencilKind = 'default') {
  const base = pencil(color, { kind })
  const m = base.clone()
  m.onBeforeCompile = base.onBeforeCompile
  m.customProgramCacheKey = base.customProgramCacheKey
  return m
}
function fadeGlow(color: string, k: number) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, transparent: false })
}

let _fade: { roof: THREE.MeshToonMaterial; snow: THREE.MeshToonMaterial; gable: THREE.MeshToonMaterial; warm: THREE.MeshBasicMaterial; red: THREE.MeshBasicMaterial } | null = null
/** Transparent materials for the roof fade, created once (the only place the house needs transparency). */
function fadeMaterials() {
  _fade ??= {
    roof: fadeToon(P.roof),
    snow: fadeToon(P.snow, 'snow'),
    gable: fadeToon(P.cream),
    warm: fadeGlow(P.warmLight, 2.6),
    red: fadeGlow(P.tangerine, 2.2),
  }
  return _fade
}

/** The fade materials as one array, built once so the frame loop does not allocate. */
let _fadeList: ReturnType<typeof fadeMaterials>[keyof ReturnType<typeof fadeMaterials>][] | undefined
function fadeMaterialList() {
  if (!_fadeList) {
    const fm = fadeMaterials()
    _fadeList = [fm.roof, fm.snow, fm.gable, fm.warm, fm.red]
  }
  return _fadeList
}

const SMOKE_N = 4

/** Window centres per wall (local x along it): front, right, back, left. */
const WALL_WINDOWS = [[-3, 3], [-2, 2], [3], [0]]
/** Outward world angle (0 = +z) of each wall: front, right, back, left. */
const SIDE_ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
/** Corner posts as [x sign, z sign, wall index, wall index]: the post drops when both walls meeting there drop. */
const CORNERS: [number, number, number, number][] = [
  [-1, -1, 2, 3],
  [1, -1, 1, 2],
  [-1, 1, 0, 3],
  [1, 1, 0, 1],
]

export function ChristmasHouse() {
  const { x, z, width: W, depth: D, doorWidth } = LAYOUT.christmasHouse
  const halfW = W / 2
  const halfD = D / 2

  // per wall (front +z, right +x, back -z, left -x): the upper part's group and its drop amount
  const sideRefs = useRef<(THREE.Group | null)[]>([])
  const cornerRefs = useRef<(THREE.Group | null)[]>([])
  const sideFade = useRef([0, 0, 0, 0])
  const roofRef = useRef<THREE.Group>(null)
  const interiorRef = useRef<THREE.Group>(null)
  const smokeRef = useRef<(THREE.Mesh | null)[]>([])
  const chimneyRef = useRef<THREE.Group>(null)
  const smokeGroupRef = useRef<THREE.Group>(null)
  const doorLRef = useRef<THREE.Group>(null)
  const doorRRef = useRef<THREE.Group>(null)
  const doorOpen = useRef(0)
  const fade = useRef(0)

  const mats = fadeMaterials()

  const lights = useMemo(() => {
    const warm: V3[] = []
    const red: V3[] = []
    // along both eaves (slightly drooping between hooks), then up the rakes
    for (const s of [1, -1]) {
      const n = Math.round((W + 1) / 0.5)
      for (let i = 0; i <= n; i++) {
        const px = -halfW - 0.5 + (i / n) * (W + 1)
        const droop = Math.sin((((i % 4) + 0.5) / 4) * Math.PI) * 0.07
        ;(i % 2 ? red : warm).push([px, EAVE_Y - 0.2 - droop, s * (halfD + OVERHANG - 0.05)])
      }
    }
    for (const sx of [1, -1]) {
      for (let i = 1; i < 9; i++) {
        const t = i / 9
        ;(i % 2 ? red : warm).push([sx * (halfW + 0.55), EAVE_Y - 0.08 + t * (RIDGE_Y - EAVE_Y), (halfD + OVERHANG - 0.2) * (1 - t)])
        ;(i % 2 ? red : warm).push([sx * (halfW + 0.55), EAVE_Y - 0.08 + t * (RIDGE_Y - EAVE_Y), -(halfD + OVERHANG - 0.2) * (1 - t)])
      }
    }
    return { warm, red }
  }, [W, halfW, halfD])

  const gableGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-halfD, 0)
    s.lineTo(halfD, 0)
    s.lineTo(0, RIDGE_Y - 0.1 - WALL_H)
    s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false }).translate(0, 0, -T / 2)
  }, [halfD])
  useEffect(() => () => gableGeo.dispose(), [gableGeo])

  const run = Math.hypot(halfD + OVERHANG, RIDGE_Y - EAVE_Y)
  const slope = Math.atan2(RIDGE_Y - EAVE_Y, halfD + OVERHANG)
  const slabW = W + 2 * OVERHANG

  const colliders = useMemo(() => {
    const out: [number, number][] = []
    const g = doorWidth / 2 + WALL_R
    out.push(...chain(x - halfW, z - halfD, x + halfW, z - halfD)) // north
    out.push(...chain(x - halfW, z - halfD, x - halfW, z + halfD)) // west
    out.push(...chain(x + halfW, z - halfD, x + halfW, z + halfD)) // east
    out.push(...chain(x - halfW, z + halfD, x - g, z + halfD)) // south, left of door
    out.push(...chain(x + g, z + halfD, x + halfW, z + halfD)) // south, right of door
    // the wall runs share their corner points, so drop repeats to register each collider once
    const seen = new Set<string>()
    return out.filter(([px, pz]) => {
      const key = `${px.toFixed(3)},${pz.toFixed(3)}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [x, z, halfW, halfD, doorWidth])

  const here = useRabbit((s) => s.inside === 'christmasHouse')
  useEffect(() => registerFootprint('christmasHouse', x, z, 0, W, D), [x, z, W, D])

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    const { camYaw } = useWorld.getState()
    const target = isCutaway(x, z, camera.zoom) ? 1 : 0
    const ease = Math.min(1, dt * FADE_RATE)

    // only the walls facing the current camera drop
    const sf = sideFade.current
    let changed = false
    for (let i = 0; i < 4; i++) {
      const t = target && facesCamera(SIDE_ANGLES[i], camYaw) ? 1 : 0
      setCutawayShadow(sideRefs.current[i], sf[i] === 0 && t === 0)
      if (sf[i] === t) continue
      const n = sf[i] + (t - sf[i]) * ease
      sf[i] = Math.abs(t - n) < 0.003 ? t : n
      changed = true
      const g = sideRefs.current[i]
      if (g) {
        g.scale.y = Math.max(0.001, 1 - sf[i])
        g.visible = sf[i] < 0.98
      }
    }
    if (changed) {
      // the chimney breast stands against the north wall (side 2): it drops to a stub with it
      const ch = chimneyRef.current
      if (ch) ch.scale.y = Math.max(CHIMNEY_STUB, 1 - sf[2])
      const smoke = smokeGroupRef.current
      if (smoke) smoke.visible = sf[2] < 0.5
      for (let i = 0; i < 4; i++) {
        const k = Math.min(sf[CORNERS[i][2]], sf[CORNERS[i][3]])
        const g = cornerRefs.current[i]
        setCutawayShadow(g, k === 0)
        if (g) {
          g.scale.y = Math.max(0.001, 1 - k)
          g.visible = k < 0.98
        }
      }
    }

    // a see-through roof would still cast a full shadow: it shades the interior only while it stands fully
    setCutawayShadow(roofRef.current, fade.current === 0 && target === 0)
    if (fade.current !== target) {
      fade.current += (target - fade.current) * ease
      if (Math.abs(target - fade.current) < 0.003) fade.current = target
      const k = fade.current
      const op = 1 - k
      const needTrans = op < 1
      const fadeList = fadeMaterialList()
      for (let i = 0; i < fadeList.length; i++) {
        const m = fadeList[i]
        if (!m) continue
        m.opacity = op
        if (m.transparent !== needTrans) {
          m.transparent = needTrans
          m.needsUpdate = true
        }
      }
      if (roofRef.current) roofRef.current.visible = op > 0.01
    }

    // animated cottage door: swings inward when any NPC approaches the doorway
    let nearDoor = false
    const doorZ = z + halfD
    for (const pose of npcPoses.values()) {
      const dx = pose.x - x
      const dz = pose.z - doorZ
      if (dx * dx + dz * dz < 4.41) {
        nearDoor = true
        break
      }
    }
    const dtgt = nearDoor ? 1 : 0
    if (doorOpen.current !== dtgt) {
      const n = doorOpen.current + (dtgt - doorOpen.current) * Math.min(1, dt * 7)
      doorOpen.current = Math.abs(dtgt - n) < 0.003 ? dtgt : n
      if (doorLRef.current) doorLRef.current.rotation.y = doorOpen.current * 1.45
      if (doorRRef.current) doorRRef.current.rotation.y = -doorOpen.current * 1.45
    }

    if (interiorRef.current) {
      interiorRef.current.visible = fade.current > 0.01
    }

    // chimney smoke: puffs rise, drift and shrink away
    const t = clock.elapsedTime
    for (let i = 0; i < SMOKE_N; i++) {
      const m = smokeRef.current[i]
      if (!m) continue
      const u = (t / 5 + i / SMOKE_N) % 1
      const s = Math.sin(u * Math.PI) * (0.5 + u * 0.7)
      m.position.set(0.1 + u * 1.0 + Math.sin(u * 6 + i) * 0.12, 5.7 + u * 3.0, 0)
      m.scale.setScalar(Math.max(0.001, s))
    }
  })

  const chimneyX = -1.5
  const chimneyZ = -halfD - 0.55

  return (
    <>
      <group position={[x, 0, z]} userData={{ interiorId: 'christmasHouse', ...RIGID }}>
        <InteriorDoor id="christmasHouse" W={W} D={D} H={7} />
        {here && <Swept><ChristmasHouseAnnex /></Swept>}
        {/* floor */}
        <Box size={[W - T, FLOOR_TOP, D - T]} pos={[0, FLOOR_TOP / 2, 0]} color={P.wood} receive />
        <Box size={[doorWidth + 0.5, 0.08, 0.6]} pos={[0, 0.04, halfD + 0.4]} color={P.stone} receive />

        {/* chimney breast on the north wall; squashes to a stub with that wall when cut away */}
        <group ref={chimneyRef} visible={!here} userData={RIGID}>
          <Box size={[1.1, 5.4, 0.8]} pos={[chimneyX, 2.7, chimneyZ]} color={P.stoneShade} />
          <Box size={[1.3, 0.18, 1.0]} pos={[chimneyX, 5.45, chimneyZ]} color={P.stone} />
          <Box size={[0.6, 0.06, 0.4]} pos={[chimneyX, 5.55, chimneyZ]} color={P.warmLight} lit={2.2} />
        </group>
        <group ref={smokeGroupRef} userData={LIVE} position={[chimneyX, 0, chimneyZ]}>
          {Array.from({ length: SMOKE_N }, (_, i) => (
            <mesh
              key={i}
              ref={(m) => {
                smokeRef.current[i] = m
              }}
              geometry={SMOKE_GEO}
              material={pencil(P.snow)}
            />
          ))}
        </group>

        {/* every wall: a permanent low curb, plus an upper part that drops into it while cut away and facing the camera */}
        {(
          [
            [0, 0, halfD, W, doorWidth],
            [1, halfW, 0, D, undefined],
            [2, 0, -halfD, W, undefined],
            [3, -halfW, 0, D, undefined],
          ] as const
        ).map(([i, px, pz, len, gap]) => (
          <group key={i} position={[px, 0, pz]} rotation={[0, SIDE_ANGLES[i], 0]}>
            <LowWallRun length={len} gap={gap} />
            <group
              position={[0, LOW_WALL, 0]}
              ref={(g) => {
                sideRefs.current[i] = g
              }}
            >
              <WallRun length={len} gap={gap} windows={WALL_WINDOWS[i]} baseY={LOW_WALL}>
                {i === 0 && (
                  <>
                    {/* wreath above the door opening */}
                    <group position={[0, DOOR_H + 0.38 - LOW_WALL, T / 2 + 0.12]}>
                      <mesh geometry={WREATH_GEO} material={pencil(P.pine, { kind: 'foliage' })} castShadow />
                      <Dots points={WREATH_BERRIES} material={pencil(P.tangerine)} radius={0.05} />
                      <Box size={[0.22, 0.12, 0.05]} pos={[-0.1, -0.3, 0.1]} rot={[0, 0, 0.5]} color={P.tangerine} kind="paper" />
                      <Box size={[0.22, 0.12, 0.05]} pos={[0.1, -0.3, 0.1]} rot={[0, 0, -0.5]} color={P.tangerine} kind="paper" />
                    </group>
                    {/* porch lamp */}
                    <group position={[doorWidth / 2 + 0.6, 1.9 - LOW_WALL, T / 2]}>
                      <Box size={[0.05, 0.05, 0.3]} pos={[0, 0.2, 0.15]} color={P.iron} />
                      <Box size={[0.2, 0.34, 0.2]} pos={[0, 0, 0.3]} color={P.iron} />
                      <Box size={[0.14, 0.26, 0.14]} pos={[0, 0, 0.3]} color={P.warmLight} lit={3.2} />
                    </group>
                    {/* double swinging cottage door */}
                    {(() => {
                      const leafW = doorWidth / 2 - 0.05
                      const leafH = DOOR_H - 0.14
                      const baseOff = -LOW_WALL + 0.08
                      return (
                        <group name="animated">
                          <group ref={doorLRef} position={[-doorWidth / 2 + 0.04, baseOff, 0]}>
                            <Box size={[leafW, leafH, 0.08]} pos={[leafW / 2, leafH / 2, 0]} color={P.wood} />
                            <Box size={[leafW * 0.56, leafH * 0.32, 0.1]} pos={[leafW / 2, leafH * 0.7, 0]} color={P.warmLight} lit={1.5} />
                            <Box size={[0.06, 0.14, 0.14]} pos={[leafW - 0.1, leafH * 0.44, 0]} color={P.gold} />
                          </group>
                          <group ref={doorRRef} position={[doorWidth / 2 - 0.04, baseOff, 0]}>
                            <Box size={[leafW, leafH, 0.08]} pos={[-leafW / 2, leafH / 2, 0]} color={P.wood} />
                            <Box size={[leafW * 0.56, leafH * 0.32, 0.1]} pos={[-leafW / 2, leafH * 0.7, 0]} color={P.warmLight} lit={1.5} />
                            <Box size={[0.06, 0.14, 0.14]} pos={[-leafW + 0.1, leafH * 0.44, 0]} color={P.gold} />
                          </group>
                        </group>
                      )
                    })()}
                  </>
                )}
              </WallRun>
            </group>
          </group>
        ))}
        {CORNERS.map(([sx, sz], i) => (
          <group key={i} position={[sx * halfW, 0, sz * halfD]}>
            <Box size={[0.4, LOW_WALL + 0.04, 0.4]} pos={[0, (LOW_WALL + 0.04) / 2, 0]} color={P.woodDark} />
            <group
              position={[0, LOW_WALL + 0.04, 0]}
              ref={(g) => {
                cornerRefs.current[i] = g
              }}
            >
              <group userData={RIGID}>
                <Box size={[0.4, WALL_H + 0.16 - LOW_WALL, 0.4]} pos={[0, (WALL_H + 0.16 - LOW_WALL) / 2, 0]} color={P.woodDark} />
              </group>
            </group>
          </group>
        ))}

        {/* gabled snowy roof (ridge along x); fades out while cut away */}
        <group ref={roofRef}>
          {[1, -1].map((s) => (
            <group key={s}>
              <mesh
                position={[0, (EAVE_Y + RIDGE_Y) / 2, (s * (halfD + OVERHANG)) / 2]}
                rotation={[s * slope, 0, 0]}
                geometry={boxGeo([slabW, 0.22, run])}
                material={mats.roof}
                castShadow
              />
              <mesh
                position={[0, (EAVE_Y + RIDGE_Y) / 2 + 0.16 * Math.cos(slope), (s * (halfD + OVERHANG)) / 2 + s * 0.16 * Math.sin(slope)]}
                rotation={[s * slope, 0, 0]}
                geometry={boxGeo([slabW + 0.1, 0.14, run + 0.1])}
                material={mats.snow}
                castShadow
              />
              <mesh
                geometry={gableGeo}
                material={mats.gable}
                position={[s * (halfW - T / 2), WALL_H, 0]}
                rotation={[0, (s * Math.PI) / 2, 0]}
                castShadow
              />
            </group>
          ))}
          <mesh position={[0, RIDGE_Y + 0.2, 0]} geometry={boxGeo([slabW + 0.1, 0.25, 0.7])} material={mats.snow} castShadow />
          <Dots points={lights.warm} material={mats.warm} radius={0.06} />
          <Dots points={lights.red} material={mats.red} radius={0.06} />
        </group>
      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={WALL_R} />
      ))}
      {/* chimney breast stands proud of the north wall: block it so nobody clips into the stone */}
      <Collide x={x + chimneyX} z={z + chimneyZ} r={0.55} />

      <group ref={interiorRef} visible={false}>
        <ChristmasHouseInterior x={x} z={z} width={W} depth={D} />
      </group>
    </>
  )
}
