import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { RIGID } from '../core/batches'
import { P } from '../core/palette'
import { useWorld } from '../core/store'
import { isCutaway, setCutawayShadow } from '../core/view'
import { registerFootprint, type InteriorId } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { InteriorDoor } from './InteriorDoor'
import { npcPoses } from '../characters/npcPoses'
import { Box, Collide, Cyl, facesCamera, localToWorld } from './parts'
import { easeTo } from '../core/math'
import { PaneGlow } from './PaneGlow'
import { Swept } from '../scenery/Swept'

// Generic rabbit-hole building shell. Local frame: origin at the footprint centre on the ground,
// +z is the front (door), +x east, footprint W (x) x D (z). rotY must be a multiple of PI/2.
// From outside it is a closed box: click it (InteriorDoor) and core/rabbit.ts hides the rest of the world and drops you in.
// While you are in this building (core/view.ts isCutaway), the walls facing the camera (decided per frame
// from camYaw, so it works from every orbit angle) shrink to a low curb and the `roof` group squashes flat,
// so the room and the people in it stay visible. Nothing else is on screen, so nothing can block the view.
// Those parts are merged inside their own RIGID group (scenery/StaticBatch.tsx), one level below the group that drops:
// `setCutawayShadow` keeps its state in the userData of the latter.

const WALL_T = 0.3
const DOOR_H = 2.3
const LOW_WALL = 0.5
const WALL_R = 0.3 // collider radius along walls
const FADE_RATE = 6

type Side = { name: 'front' | 'back' | 'right' | 'left'; angle: number; len: 'W' | 'D' }
const SIDES: Side[] = [
  { name: 'front', angle: 0, len: 'W' },
  { name: 'back', angle: Math.PI, len: 'W' },
  { name: 'right', angle: Math.PI / 2, len: 'D' },
  { name: 'left', angle: -Math.PI / 2, len: 'D' },
]

/** Corners as local [sx, sz] signs, with the indices (into SIDES) of the two walls that meet there. */
const CORNERS: { sx: number; sz: number; a: number; b: number }[] = [
  { sx: -1, sz: -1, a: 1, b: 3 },
  { sx: 1, sz: -1, a: 1, b: 2 },
  { sx: -1, sz: 1, a: 0, b: 3 },
  { sx: 1, sz: 1, a: 0, b: 2 },
]

export type EnterableProps = {
  /** key in core/interiors.ts INTERIORS: the click target, the footprint registry and the hide-the-world isolation use it */
  id: InteriorId
  x: number
  z: number
  rotY: number
  W: number
  D: number
  wallH: number
  doorW?: number
  wall: string
  trim: string
  plinth?: string
  floor: string
  /** window centres (local x along the side) per side */
  windows?: Partial<Record<Side['name'], number[]>>
  /** glow tint of the window panes */
  pane?: string
  /** windows get a slow warm flicker, as if a fire or lamp burned inside (PaneGlow) */
  flicker?: boolean
  /** optional animated doorway that opens when an NPC walks in or out */
  door?: 'swing' | 'slide' | 'noren'
  /** colour for the door leaves or noren fabric */
  doorColor?: string
  /** everything above the walls: upper floor, roof, chimney, string lights. Squashes while inside. */
  roof?: ReactNode
  /** rest-of-building decoration that stays put (porch, sign, outside clutter) */
  children?: ReactNode
  /** interior furniture; also local, floor top at y = 0.06 */
  interior?: ReactNode
  /** extra rooms that exist only inside (props/Annex.tsx): mounted while the visitor is in this building, local frame, free to reach past the footprint */
  annex?: ReactNode
}

function Windows({ xs, y, wallH, color, baseY, pane, flicker, seed }: { xs: number[]; y: number; wallH: number; color: string; baseY: number; pane: string; flicker?: boolean; seed: number }) {
  if (y - 0.6 < baseY + 0.05 || y + 0.6 > wallH) return null
  return (
    <>
      {flicker && xs.length > 0 && <PaneGlow xs={xs} y={y - baseY} z={WALL_T / 2 + 0.082} color={pane} seed={seed} />}
      {xs.map((wx) => (
        <group key={wx} position={[wx, y - baseY, 0]}>
          <Box size={[1.3, 1.2, WALL_T + 0.1]} pos={[0, 0, 0]} color={color} />
          <Box size={[1.05, 0.95, WALL_T + 0.14]} pos={[0, 0, 0]} color={pane} lit={1.35} />
          <Box size={[0.07, 0.95, WALL_T + 0.18]} pos={[0, 0, 0]} color={color} />
          <Box size={[1.05, 0.07, WALL_T + 0.18]} pos={[0, 0, 0]} color={color} />
          <Box size={[1.5, 0.1, 0.34]} pos={[0, -0.65, WALL_T / 2 + 0.1]} color={P.snow} />
        </group>
      ))}
    </>
  )
}

/** One wall run along local x (outward +z) covering y in [baseY, h]: plaster, optional door gap and windows. */
function WallBody({
  length,
  h,
  baseY,
  gap,
  windows,
  wall,
  trim,
  plinth,
  pane,
  flicker,
  seed,
}: {
  length: number
  h: number
  baseY: number
  gap?: number
  windows: number[]
  wall: string
  trim: string
  plinth?: string
  pane: string
  flicker?: boolean
  seed: number
}) {
  const segs: [number, number][] = gap
    ? [
        [-length / 2, -gap / 2],
        [gap / 2, length / 2],
      ]
    : [[-length / 2, length / 2]]
  const bh = h - baseY
  const doorTop = DOOR_H - baseY
  return (
    <group userData={RIGID}>
      {segs.map(([a, b], i) => {
        const l = b - a
        const c = (a + b) / 2
        return (
          <group key={i}>
            <Box size={[l, bh, WALL_T]} pos={[c, bh / 2, 0]} color={wall} receive />
            {baseY === 0 && plinth && <Box size={[l, 0.4, WALL_T + 0.08]} pos={[c, 0.2, 0]} color={plinth} />}
            <Box size={[l, 0.16, WALL_T + 0.08]} pos={[c, bh - 0.08, 0]} color={trim} />
          </group>
        )
      })}
      {gap !== undefined && (
        <>
          <Box size={[gap, h - DOOR_H, WALL_T]} pos={[0, doorTop + (h - DOOR_H) / 2, 0]} color={wall} />
          <Box size={[gap + 0.4, 0.22, WALL_T + 0.12]} pos={[0, doorTop + 0.11, 0]} color={trim} />
          <Box size={[0.16, doorTop, WALL_T + 0.1]} pos={[-gap / 2, doorTop / 2, 0]} color={trim} />
          <Box size={[0.16, doorTop, WALL_T + 0.1]} pos={[gap / 2, doorTop / 2, 0]} color={trim} />
        </>
      )}
      <Windows xs={windows} y={1.75} wallH={h} color={trim} baseY={baseY} pane={pane} flicker={flicker} seed={seed} />
    </group>
  )
}

/** Low permanent curb (0..LOW_WALL) that stays under a dropping wall. */
function Curb({ length, gap, wall, trim, plinth }: { length: number; gap?: number; wall: string; trim: string; plinth: string }) {
  const segs: [number, number][] = gap
    ? [
        [-length / 2, -gap / 2],
        [gap / 2, length / 2],
      ]
    : [[-length / 2, length / 2]]
  return (
    <group>
      {segs.map(([a, b], i) => (
        <group key={i}>
          <Box size={[b - a, 0.36, WALL_T + 0.08]} pos={[(a + b) / 2, 0.18, 0]} color={plinth} />
          <Box size={[b - a, 0.12, WALL_T]} pos={[(a + b) / 2, 0.42, 0]} color={wall} />
          <Box size={[b - a, 0.04, WALL_T + 0.06]} pos={[(a + b) / 2, LOW_WALL - 0.02, 0]} color={trim} />
        </group>
      ))}
      {gap !== undefined &&
        [-1, 1].map((s) => <Box key={s} size={[0.16, LOW_WALL, WALL_T + 0.1]} pos={[(s * gap) / 2, LOW_WALL / 2, 0]} color={trim} />)}
    </group>
  )
}

function chain(ax: number, az: number, bx: number, bz: number, maxStep = 0.7): [number, number][] {
  const len = Math.hypot(bx - ax, bz - az)
  const n = Math.max(1, Math.ceil(len / maxStep))
  return Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n])
}

export function Enterable({
  id,
  x,
  z,
  rotY,
  W,
  D,
  wallH,
  doorW = 2,
  wall,
  trim,
  plinth = P.stoneShade,
  floor,
  windows = {},
  pane = P.warmLight,
  flicker = false,
  door,
  doorColor,
  roof,
  children,
  interior,
  annex,
}: EnterableProps) {
  const here = useRabbit((s) => s.inside === id)
  const sideRefs = useRef<(THREE.Group | null)[]>([])
  const cornerRefs = useRef<(THREE.Group | null)[]>([])
  const roofRef = useRef<THREE.Group>(null)
  const interiorRef = useRef<THREE.Group>(null)
  const doorLRef = useRef<THREE.Group>(null)
  const doorRRef = useRef<THREE.Group>(null)
  const doorMRef = useRef<THREE.Group>(null)
  const doorOpen = useRef(0)
  const fade = useRef(0)
  // per-wall drop amount (0 standing .. 1 down to the curb), in SIDES order
  const sideFade = useRef([0, 0, 0, 0])
  const halfW = W / 2
  const halfD = D / 2
  const [doorWx, doorWz] = useMemo(() => localToWorld(x, z, rotY, 0, halfD), [x, z, rotY, halfD])
  useEffect(() => registerFootprint(id, x, z, rotY, W, D), [id, x, z, rotY, W, D])

  const colliders = useMemo(() => {
    const g = doorW / 2 + WALL_R
    const local = [
      ...chain(-halfW, -halfD, halfW, -halfD),
      ...chain(-halfW, -halfD, -halfW, halfD),
      ...chain(halfW, -halfD, halfW, halfD),
      ...chain(-halfW, halfD, -g, halfD),
      ...chain(g, halfD, halfW, halfD),
    ]
    const seen = new Set<string>()
    return local
      .map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
      .filter(([wx, wz]) => {
        const k = `${wx.toFixed(2)},${wz.toFixed(2)}`
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
  }, [x, z, rotY, halfW, halfD, doorW])

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    const { camYaw } = useWorld.getState()
    const target = isCutaway(x, z, camera.zoom) ? 1 : 0
    const ease = Math.min(1, dt * FADE_RATE)

    // roof squashes whenever the building is cut away
    if (fade.current !== target) {
      fade.current = easeTo(fade.current, target, ease)
      const k = fade.current
      if (roofRef.current) {
        roofRef.current.scale.y = Math.max(0.001, 1 - k)
        roofRef.current.visible = k < 0.98
      }
    }
    // the roof shades the interior only while it stands fully: no shadow pop when it vanishes
    setCutawayShadow(roofRef.current, fade.current === 0 && target === 0)

    // walls: only the ones facing the current camera drop
    const sf = sideFade.current
    let changed = false
    for (let i = 0; i < 4; i++) {
      const t = target && facesCamera(SIDES[i].angle + rotY, camYaw) ? 1 : 0
      setCutawayShadow(sideRefs.current[i], sf[i] === 0 && t === 0)
      if (sf[i] === t) continue
      sf[i] = easeTo(sf[i], t, ease)
      changed = true
      const g = sideRefs.current[i]
      if (g) {
        g.scale.y = Math.max(0.001, 1 - sf[i])
        g.visible = sf[i] < 0.98
      }
    }
    if (changed) {
      for (let i = 0; i < 4; i++) {
        const { a, b } = CORNERS[i]
        const k = Math.min(sf[a], sf[b])
        const g = cornerRefs.current[i]
        setCutawayShadow(g, k === 0)
        if (g) {
          g.scale.y = Math.max(0.001, 1 - k)
          g.visible = k < 0.98
        }
      }
    }

    // animated door / noren: opens when any NPC approaches the doorway
    if (door) {
      let near = false
      for (const pose of npcPoses.values()) {
        const dx = pose.x - doorWx
        const dz = pose.z - doorWz
        if (dx * dx + dz * dz < 4.41) {
          near = true
          break
        }
      }
      const dtgt = near ? 1 : 0
      if (doorOpen.current !== dtgt) {
        doorOpen.current = easeTo(doorOpen.current, dtgt, Math.min(1, dt * 7))
        const o = doorOpen.current
        if (door === 'swing') {
          if (doorLRef.current) doorLRef.current.rotation.y = o * 1.45
          if (doorRRef.current) doorRRef.current.rotation.y = -o * 1.45
        } else if (door === 'slide') {
          const slide = o * (doorW * 0.44)
          if (doorLRef.current) doorLRef.current.position.x = -doorW / 4 - slide
          if (doorRRef.current) doorRRef.current.position.x = doorW / 4 + slide
        } else if (door === 'noren') {
          if (doorLRef.current) doorLRef.current.rotation.x = -o * 0.65
          if (doorMRef.current) doorMRef.current.rotation.x = -o * 0.85
          if (doorRRef.current) doorRRef.current.rotation.x = -o * 0.65
        }
      }
    }
    if (interiorRef.current) {
      interiorRef.current.visible = fade.current > 0.01
    }
  })

  const sideLen = (sd: Side) => (sd.len === 'W' ? W : D)
  const sidePos = (sd: Side): [number, number, number] =>
    sd.name === 'front' ? [0, 0, halfD] : sd.name === 'back' ? [0, 0, -halfD] : sd.name === 'right' ? [halfW, 0, 0] : [-halfW, 0, 0]

  return (
    <>
      <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: id, ...RIGID }}>
        <InteriorDoor id={id} W={W} D={D} H={wallH + 2} />
        {/* floor and doorstep */}
        <Box size={[W - WALL_T, 0.06, D - WALL_T]} pos={[0, 0.03, 0]} color={floor} receive />
        <Box size={[doorW + 0.5, 0.08, 0.6]} pos={[0, 0.04, halfD + 0.4]} color={P.stone} receive />

        {/* every wall: a permanent curb, plus an upper part that drops into it while cut away and facing the camera */}
        {SIDES.map((sd, i) => {
          const gap = sd.name === 'front' ? doorW : undefined
          const [px, , pz] = sidePos(sd)
          return (
            <group key={sd.name} position={[px, 0, pz]} rotation={[0, sd.angle, 0]}>
              <Curb length={sideLen(sd)} gap={gap} wall={wall} trim={trim} plinth={plinth} />
              <group
                position={[0, LOW_WALL, 0]}
                ref={(g) => {
                  sideRefs.current[i] = g
                }}
              >
                <WallBody
                  length={sideLen(sd)}
                  h={wallH}
                  baseY={LOW_WALL}
                  gap={gap}
                  windows={windows[sd.name] ?? []}
                  wall={wall}
                  trim={trim}
                  pane={pane}
                  flicker={flicker}
                  seed={i + x * 0.37 + z * 0.19}
                />
                {sd.name === 'front' && door === 'swing' && (() => {
                  const leafW = doorW / 2 - 0.05
                  const leafH = DOOR_H - 0.14
                  const baseOff = -LOW_WALL + 0.08
                  const dc = doorColor ?? trim
                  return (
                    <group name="animated">
                      <group ref={doorLRef} position={[-doorW / 2 + 0.04, baseOff, 0]}>
                        <Box size={[leafW, leafH, 0.08]} pos={[leafW / 2, leafH / 2, 0]} color={dc} />
                        <Box size={[leafW * 0.58, leafH * 0.34, 0.1]} pos={[leafW / 2, leafH * 0.7, 0]} color={pane} lit={1.5} />
                        <Box size={[0.06, 0.14, 0.14]} pos={[leafW - 0.12, leafH * 0.44, 0]} color={P.gold} />
                      </group>
                      <group ref={doorRRef} position={[doorW / 2 - 0.04, baseOff, 0]}>
                        <Box size={[leafW, leafH, 0.08]} pos={[-leafW / 2, leafH / 2, 0]} color={dc} />
                        <Box size={[leafW * 0.58, leafH * 0.34, 0.1]} pos={[-leafW / 2, leafH * 0.7, 0]} color={pane} lit={1.5} />
                        <Box size={[0.06, 0.14, 0.14]} pos={[-leafW + 0.12, leafH * 0.44, 0]} color={P.gold} />
                      </group>
                    </group>
                  )
                })()}
                {sd.name === 'front' && door === 'slide' && (() => {
                  const leafW = doorW / 2 - 0.03
                  const leafH = DOOR_H - 0.14
                  const baseOff = -LOW_WALL + 0.08
                  const dc = doorColor ?? P.coolLight
                  return (
                    <group name="animated">
                      <group ref={doorLRef} position={[-doorW / 4, baseOff, 0]}>
                        <Box size={[leafW, leafH, 0.06]} pos={[0, leafH / 2, 0]} color={dc} lit={0.9} />
                        <Box size={[leafW, 0.1, 0.08]} pos={[0, leafH * 0.46, 0]} color={trim} />
                        <Box size={[0.06, leafH, 0.08]} pos={[leafW / 2 - 0.03, leafH / 2, 0]} color={trim} />
                      </group>
                      <group ref={doorRRef} position={[doorW / 4, baseOff, 0]}>
                        <Box size={[leafW, leafH, 0.06]} pos={[0, leafH / 2, 0]} color={dc} lit={0.9} />
                        <Box size={[leafW, 0.1, 0.08]} pos={[0, leafH * 0.46, 0]} color={trim} />
                        <Box size={[0.06, leafH, 0.08]} pos={[-leafW / 2 + 0.03, leafH / 2, 0]} color={trim} />
                      </group>
                    </group>
                  )
                })()}
                {sd.name === 'front' && door === 'noren' && (() => {
                  const topY = DOOR_H - LOW_WALL - 0.04
                  const pw = (doorW - 0.14) / 3
                  const dc = doorColor ?? P.indigo
                  return (
                    <group name="animated" position={[0, topY, WALL_T / 2 + 0.08]}>
                      <Cyl r={0.025} h={doorW + 0.2} pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} color={P.woodDark} seg={6} />
                      <group ref={doorLRef} position={[-(pw + 0.04), 0, 0]}>
                        <Box size={[pw, 0.72, 0.03]} pos={[0, -0.36, 0]} color={dc} kind="paper" />
                        <Box size={[0.14, 0.14, 0.036]} pos={[0, -0.36, 0.01]} color={P.cream} />
                      </group>
                      <group ref={doorMRef} position={[0, 0, 0]}>
                        <Box size={[pw, 0.72, 0.03]} pos={[0, -0.36, 0]} color={dc} kind="paper" />
                        <Box size={[0.14, 0.14, 0.036]} pos={[0, -0.36, 0.01]} color={P.cream} />
                      </group>
                      <group ref={doorRRef} position={[pw + 0.04, 0, 0]}>
                        <Box size={[pw, 0.72, 0.03]} pos={[0, -0.36, 0]} color={dc} kind="paper" />
                        <Box size={[0.14, 0.14, 0.036]} pos={[0, -0.36, 0.01]} color={P.cream} />
                      </group>
                    </group>
                  )
                })()}
              </group>
            </group>
          )
        })}

        {/* corner posts: a low stub, and an upper post that drops when both walls meeting there drop */}
        {CORNERS.map(({ sx, sz }, i) => (
          <group key={`${sx}${sz}`} position={[sx * halfW, 0, sz * halfD]}>
            <Box size={[0.4, LOW_WALL + 0.04, 0.4]} pos={[0, (LOW_WALL + 0.04) / 2, 0]} color={trim} />
            <group
              position={[0, LOW_WALL + 0.04, 0]}
              ref={(g) => {
                cornerRefs.current[i] = g
              }}
            >
              <group userData={RIGID}>
                <Box size={[0.4, wallH + 0.06 - LOW_WALL, 0.4]} pos={[0, (wallH + 0.06 - LOW_WALL) / 2, 0]} color={trim} />
              </group>
            </group>
          </group>
        ))}

        {/* upper floor + roof: squashes flat onto the wall tops */}
        <group position={[0, wallH, 0]} ref={roofRef}>
          <group position={[0, -wallH, 0]} userData={RIGID}>{roof}</group>
        </group>

        {children}
        {here && <Swept>{annex}</Swept>}
        {interior && (
          <group ref={interiorRef} visible={false}>
            {interior}
          </group>
        )}
      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={WALL_R} />
      ))}
    </>
  )
}

/** Registers furniture colliders given in a building's local frame as [lx, lz, r]. */
export function LocalColliders({ x, z, rotY, list }: { x: number; z: number; rotY: number; list: readonly (readonly [number, number, number])[] }) {
  const world = useMemo(
    () =>
      list.map(([lx, lz, r]) => {
        const [wx, wz] = localToWorld(x, z, rotY, lx, lz)
        return [wx, wz, r] as const
      }),
    [x, z, rotY, list],
  )
  return (
    <>
      {world.map(([wx, wz, r], i) => (
        <Collide key={i} x={wx} z={wz} r={r} />
      ))}
    </>
  )
}
