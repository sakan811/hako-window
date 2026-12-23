import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { useWorld } from '../core/store'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { rideClock } from './rideState'
import { spreadOrder } from '../core/quality'

const RIM_R = 4.6
const HUB_Y = 5.9
const SPOKES = 12
const GONDOLAS = 10
const RIM_BULBS = 36
const SPEED = 0.15 // radians per second
const ROT_Y = Math.PI / 4 // puts the wheel plane face-on to the camera at (+x,+y,+z)
const FEET: [number, number][] = [
  [-2.2, -0.9],
  [2.2, -0.9],
  [-2.2, 0.9],
  [2.2, 0.9],
]
const GONDOLA_COLORS = [P.tangerine, P.teal, P.gold, P.sageMist, P.coatMustard]
// See-through fade: the wheel stands between the camera and the pub, so it thins out while the camera focus is behind it.
const FADE_OPACITY = 0.2
const FADE_RATE = 4 // per second
const FADE_REACH = RIM_R + 2.2 // rim, hanging gondolas and a margin so it thins as the view reaches the pub door
const FOCUS_Y = 1

// Scratch vectors for the per-frame projection (no per-frame allocation).
const _hub = new THREE.Vector3()
const _focus = new THREE.Vector3()
const _edge = new THREE.Vector3()
const _dir = new THREE.Vector3()

// Bulb points in the wheel's own frame (XY plane, z=0.1 facing the viewer).
const WHEEL_BULBS: V3[] = (() => {
  const pts: V3[] = []
  for (let i = 0; i < RIM_BULBS; i++) {
    const a = (i / RIM_BULBS) * Math.PI * 2
    pts.push([Math.cos(a) * RIM_R, Math.sin(a) * RIM_R, 0.1])
  }
  for (let s = 0; s < SPOKES; s++) {
    const a = (s / SPOKES) * Math.PI * 2
    for (const r of [1.5, 3.1]) pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.1])
  }
  return spreadOrder(pts)
})()

export function FerrisWheel() {
  const { x, z } = LAYOUT.ferrisWheel
  const fadeRef = useRef<THREE.Group>(null)
  const wheelRef = useRef<THREE.Group>(null)
  const gondolaRefs = useRef<Array<THREE.Group | null>>([])
  const angle = useRef(0)
  const opacity = useRef(1)
  const fadeMats = useRef<THREE.Material[]>([])

  // Swap the shared cached materials of the wheel and its supports for per-wheel transparent clones, so only they fade.
  // (an effect, so it runs after StaticBatch has merged them and swaps the merged meshes' materials too)
  useEffect(() => {
    const root = fadeRef.current
    if (!root) return
    const clones = new Map<THREE.Material, THREE.Material>()
    const swap = (m: THREE.Material): THREE.Material => {
      let c = clones.get(m)
      if (!c) {
        c = m.clone()
        // Material.copy() does not carry the shader hooks: keep the pencil surface pass.
        c.onBeforeCompile = m.onBeforeCompile
        c.customProgramCacheKey = m.customProgramCacheKey
        clones.set(m, c)
      }
      return c
    }
    const own = new Map<THREE.Mesh, THREE.Mesh['material']>()
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      own.set(mesh, mesh.material)
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material)
    })
    fadeMats.current = [...clones.values()]
    return () => {
      // back to the shared ones, or StaticBatch could not merge the wheel again (StrictMode runs every effect twice)
      for (const [mesh, material] of own) mesh.material = material
      for (const c of clones.values()) c.dispose()
      fadeMats.current = []
    }
  }, [])

  const rimGeo = useMemo(() => new THREE.TorusGeometry(RIM_R, 0.1, 8, 64), [])
  useEffect(() => () => rimGeo.dispose(), [rimGeo])
  const legLen = Math.hypot(2.2, HUB_Y)

  useFrame(({ camera, size, clock }, dt) => {
    if (useWorld.getState().photoPaused) return
    // Fade when the camera focus is behind the wheel plane and inside its projected disc.
    const p = useWorld.getState().focus
    // depth test at figure height: comparing against the raised hub would bias it by the hub's height
    _hub.set(x, FOCUS_Y, z)
    _focus.set(p.x, FOCUS_Y, p.z)
    camera.getWorldDirection(_dir)
    const behind = _dir.dot(_focus.sub(_hub)) > 0
    _hub.set(x, HUB_Y, z)
    _focus.set(p.x, FOCUS_Y, p.z).project(camera)
    _edge.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(FADE_REACH).add(_hub).project(camera)
    _hub.project(camera)
    const aspect = size.width / Math.max(1, size.height)
    const reach = Math.hypot((_edge.x - _hub.x) * aspect, _edge.y - _hub.y)
    const near = Math.hypot((_focus.x - _hub.x) * aspect, _focus.y - _hub.y) < reach
    const target = behind && near ? FADE_OPACITY : 1
    const prev = opacity.current
    const next = prev + (target - prev) * Math.min(1, dt * FADE_RATE)
    opacity.current = Math.abs(next - target) < 0.005 ? target : next
    if (opacity.current !== prev) setOpacity(fadeMats.current, opacity.current)

    angle.current += Math.min(dt, 0.05) * SPEED * (motion.reduced ? 0.35 : 1)
    rideClock.wheel = angle.current
    rideClock.elapsed = clock.elapsedTime
    if (wheelRef.current) wheelRef.current.rotation.z = angle.current
    // Counter-rotate each gondola so it always hangs upright.
    for (const g of gondolaRefs.current) {
      if (g) g.rotation.z = -angle.current
    }
  })

  return (
    <group position={[x, 0, z]} rotation={[0, ROT_Y, 0]}>
      {/* ground pads + A-frame supports (two A-frames, one each side of the axle) */}
      {FEET.map(([fx, fz], i) => (
        <Box key={`pad${i}`} size={[0.9, 0.12, 0.9]} pos={[fx, 0.06, fz]} color={P.cobble} receive />
      ))}
      {/* everything tall: fades together when the view is behind the wheel */}
      <group ref={fadeRef} userData={RIGID}>
        {[-0.9, 0.9].map((zc) => (
          <group key={zc}>
            <Box
              size={[0.18, legLen, 0.18]}
              pos={[-1.1, HUB_Y / 2, zc]}
              rot={[0, 0, Math.atan2(-2.2, HUB_Y)]}
              color={P.iron}
            />
            <Box
              size={[0.18, legLen, 0.18]}
              pos={[1.1, HUB_Y / 2, zc]}
              rot={[0, 0, Math.atan2(2.2, HUB_Y)]}
              color={P.iron}
            />
          </group>
        ))}
        <Box size={[0.1, 0.1, 1.8]} pos={[-1.27, 2.5, 0]} color={P.iron} />
        <Box size={[0.1, 0.1, 1.8]} pos={[1.27, 2.5, 0]} color={P.iron} />

        {/* hub + static axle, wheel rotates around it */}
        <group position={[0, HUB_Y, 0]}>
          <Box size={[0.3, 0.3, 2.0]} pos={[0, 0, 0]} color={P.iron} />
          <group ref={wheelRef} userData={RIGID}>
            <mesh geometry={rimGeo} material={pencil(P.cream)} castShadow />
            {Array.from({ length: SPOKES }, (_, s) => (
              <group key={s} rotation={[0, 0, (s / SPOKES) * Math.PI * 2 - Math.PI / 2]}>
                <Box size={[0.1, RIM_R, 0.1]} pos={[0, RIM_R / 2, 0]} color={P.cream} />
              </group>
            ))}
            <Cyl r={0.4} h={0.5} pos={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} color={P.clay} />
            <Dots tiered points={WHEEL_BULBS} material={glow(P.coolLight, 3)} radius={0.07} />

            {Array.from({ length: GONDOLAS }, (_, i) => {
              const a = (i / GONDOLAS) * Math.PI * 2
              return (
                <group
                  key={i}
                  position={[Math.cos(a) * RIM_R, Math.sin(a) * RIM_R, 0]}
                  ref={(el: THREE.Group | null) => {
                    gondolaRefs.current[i] = el
                  }}
                  userData={RIGID}
                >
                  <Gondola color={GONDOLA_COLORS[i % GONDOLA_COLORS.length] ?? P.tangerine} />
                </group>
              )
            })}
          </group>
        </group>
      </group>

      {/* ticket booth beside the base */}
      <group position={[-3.6, 0, 1.2]}>
        <Box size={[1.2, 1.5, 1.0]} pos={[0, 0.75, 0]} color={P.cream} receive />
        <Box size={[1.4, 0.12, 1.2]} pos={[0, 1.56, 0]} color={P.clayDeep} />
        <Box size={[0.6, 0.45, 0.02]} pos={[0, 0.95, 0.51]} color={P.warmLight} lit={1.6} />
        <Box size={[1.0, 0.08, 0.3]} pos={[0, 0.7, 0.65]} color={P.wood} />
      </group>

      {FEET.map(([fx, fz], i) => {
        const [wx, wz] = localToWorld(x, z, ROT_Y, fx, fz)
        return <Collide key={`foot${i}`} x={wx} z={wz} r={0.5} />
      })}
      {(() => {
        const [bx, bz] = localToWorld(x, z, ROT_Y, -3.6, 1.2)
        return <Collide x={bx} z={bz} r={0.8} />
      })()}
    </group>
  )
}

function setOpacity(mats: THREE.Material[], opacity: number) {
  // Fully opaque again: back to the normal opaque pass with depth writes.
  const solid = opacity >= 1
  for (const m of mats) {
    // glow bulbs (unlit, colour > 1) would still bloom at the wheel's see-through opacity and flash across the
    // zoomed-in view as the wheel turns: fade them much harder (0.2 -> 0.04) so they stay under the bloom threshold
    m.opacity = m.toneMapped === false ? opacity * opacity : opacity
    // a material compiled while opaque keeps a shader that forces alpha to 1 (three's OPAQUE define): switching
    // `transparent` must recompile it, or the faded wheel still draws its bulbs at full strength
    if (m.transparent === solid) {
      m.transparent = !solid
      m.needsUpdate = true
    }
    m.depthWrite = solid
  }
}

function Gondola({ color }: { color: string }) {
  // Origin is the hanger pivot on the rim; the parent group counter-rotates so this stays upright.
  return (
    <>
      <Box size={[0.04, 0.24, 0.04]} pos={[0, 0.12, 0]} color={P.iron} />
      <Box size={[0.64, 0.44, 0.56]} pos={[0, -0.82, 0]} color={color} />
      {[
        [-0.28, -0.24],
        [0.28, -0.24],
        [-0.28, 0.24],
        [0.28, 0.24],
      ].map(([px, pz], i) => (
        <Box key={i} size={[0.04, 0.8, 0.04]} pos={[px, -0.2, pz]} color={P.iron} />
      ))}
      <Box size={[0.72, 0.08, 0.64]} pos={[0, 0.24, 0]} color={P.clayDeep} />
      <Box size={[0.36, 0.2, 0.02]} pos={[0, -0.82, 0.29]} color={P.warmLight} lit={1.4} />
    </>
  )
}
