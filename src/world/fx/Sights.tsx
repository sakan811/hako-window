import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { chime, softTone } from '../../audio/ambience'
import { debug } from '../core/debug'
import { LAYOUT } from '../core/layout'
import { glow, pencil } from '../core/materials'
import { smoothstep } from '../core/math'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { tierShare } from '../core/quality'
import { rabbit } from '../core/rabbit'
import { sectionDef, type Bounds } from '../core/sections'
import { SIGHTS, skyNow, skySignals, type SkyId } from '../core/sights'
import { useWorld } from '../core/store'
import { overhead } from '../sim/cues'
import { Box, Cyl } from '../props/parts'
import { rng } from '../scenery/util'
import { HUB_SCALE, skyPath } from './skyPath'

/**
 * Draws the sights with a `sky` part (core/sights.ts), each for as long as it lasts and hidden the rest of the time. They
 * go along to whatever layer is on screen, like the sleigh, except the river's lanterns, which belong to the river.
 */
export function Sights() {
  return (
    // the group is the one a visit indoors hides (core/rabbit.ts); the parts only switch the inner ones
    <group>
      <Balloons />
      <Airship />
      <Rainbow />
      <Cranes />
      <Starlings />
      <ShootingStars />
      <RiverLights />
    </group>
  )
}

/**
 * Runs one sight: calls `draw` every frame it is on, with its age and 0..1 progress, and hides `root` otherwise. It waits
 * behind a loading card, in a paused photo and during a visit indoors.
 */
function useShowing(id: SkyId, root: RefObject<THREE.Object3D | null>, draw: (age: number, u: number) => void, sound?: () => void) {
  const secs = useMemo(() => SIGHTS.find((s) => s.sky === id)?.secs ?? 30, [id])
  const run = useRef({ seen: skySignals[id], age: -1 })
  useFrame((_, delta) => {
    const g = root.current
    const r = run.current
    if (!g) return
    if (r.seen !== skySignals[id]) {
      r.seen = skySignals[id]
      r.age = 0
      sound?.()
    }
    if (skyNow.id !== id) r.age = -1
    if (r.age < 0 || rabbit.id !== '' || rabbit.phase === 'closing' || rabbit.phase === 'loading') {
      show(g, false)
      return
    }
    if (!useWorld.getState().photoPaused) r.age += Math.min(delta, 0.05) * (motion.reduced ? 0.6 : 1)
    if (debug.hold?.sight !== undefined) r.age = debug.hold.sight * secs
    if (r.age >= secs) r.age = -1
    show(g, r.age >= 0)
    if (r.age >= 0) draw(r.age, r.age / secs)
  })
}

const show = (o: THREE.Object3D, on: boolean) => {
  o.visible = on
}

/** The people below look here (sim/cues.ts). */
const seenAt = (x: number, z: number) => {
  overhead.x = x
  overhead.z = z
}

/** 0..1: grows in at the start of a sight and shrinks away at its end. */
const inOut = (u: number, edge = 0.1) => Math.max(0.0001, smoothstep(0, edge, u) * (1 - smoothstep(1 - edge, 1, u)))
const layerScale = () => (rabbit.section === '' ? HUB_SCALE : 1)
const layerBounds = (): Bounds => sectionDef(rabbit.section) ?? LAYOUT.diorama

const at = new THREE.Vector3()
const ahead = new THREE.Vector3()
const dummy = new THREE.Object3D()

/** Flat paper triangles seen from both sides: `tris` lists corners, three per triangle. */
function paper(tris: readonly (readonly [number, number, number])[]): THREE.BufferGeometry {
  const pos: number[] = []
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [tris[i]!, tris[i + 1]!, tris[i + 2]!]
    pos.push(...a, ...b, ...c, ...a, ...c, ...b)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

/** A geometry made once and freed with the component. */
function useGeometry(make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => make(), [])
  useEffect(() => () => g.dispose(), [g])
  return g
}

/** Give each instance a colour from `colors`, in turn. */
function useInstanceColors(ref: RefObject<THREE.InstancedMesh | null>, colors: readonly string[]) {
  useEffect(() => {
    const m = ref.current
    if (!m) return
    const c = new THREE.Color()
    for (let i = 0; i < m.count; i++) m.setColorAt(i, c.set(colors[i % colors.length] ?? P.beige))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [ref, colors])
}

// ---------------- morning: balloons ----------------

const BALLOONS = [
  { body: P.tangerine, trim: P.beige, lag: 0, y: 0.4, size: 1.1 },
  { body: P.teaGreen, trim: P.clay, lag: 0.1, y: -0.9, size: 0.9 },
  { body: P.red, trim: P.goldLight, lag: 0.19, y: 1.1, size: 1 },
  { body: P.beige, trim: P.tangerine, lag: 0.3, y: 0, size: 0.85 },
  { body: P.teal, trim: P.cream, lag: 0.4, y: 1.4, size: 1.05 },
] as const

function Balloons() {
  const root = useRef<THREE.Group>(null)
  useShowing('balloons', root, (age, u) => {
    const size = layerScale()
    root.current!.children.forEach((b, i) => {
      const def = BALLOONS[i]!
      skyPath(0.1 + u * 0.5 + def.lag, 1, rabbit.section, at)
      // they climb to their height on the way in
      const k = inOut(u, 0.12)
      b.position.set(at.x, at.y + def.y - (1 - smoothstep(0, 0.2, u)) * 5 + Math.sin(age * 0.6 + i * 2) * 0.3, at.z)
      b.rotation.set(Math.sin(age * 0.5 + i) * 0.03, age * 0.06 + i, Math.cos(age * 0.45 + i) * 0.03)
      b.scale.setScalar(def.size * size * k)
      if (i === 0) seenAt(at.x, at.z)
    })
  }, () => softTone(523, 1.2))
  return (
    <group ref={root} visible={false}>
      {BALLOONS.map((b) => (
        <group key={b.body}>
          <mesh position={[0, 1.5, 0]} scale={[1, 1.08, 1]} material={pencil(b.body)}>
            <sphereGeometry args={[1.35, 18, 14]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[Math.PI, 0, 0]} material={pencil(b.body)}>
            <coneGeometry args={[0.98, 1.1, 18]} />
          </mesh>
          <Cyl r={1.375} h={0.34} pos={[0, 1.5, 0]} color={b.trim} seg={18} />
          <mesh position={[0, 2.86, 0]} material={pencil(b.trim)}>
            <sphereGeometry args={[0.32, 12, 8]} />
          </mesh>
          {[-0.2, 0.2].flatMap((x) => [-0.2, 0.2].map((z) => <Box key={`${x}${z}`} size={[0.03, 0.8, 0.03]} pos={[x, -0.62, z]} color={P.woodDark} />))}
          <mesh position={[0, -0.42, 0]} material={glow(P.flame, 2)}>
            <coneGeometry args={[0.1, 0.32, 8]} />
          </mesh>
          <Box size={[0.52, 0.42, 0.52]} pos={[0, -1.16, 0]} color={P.wood} />
          <Box size={[0.58, 0.08, 0.58]} pos={[0, -0.95, 0]} color={P.woodDark} />
        </group>
      ))}
    </group>
  )
}

// ---------------- afternoon: a paper airship towing pennants ----------------

const FLAGS = 14
const FLAG_COLORS = [P.tangerine, P.beige, P.teaGreen, P.clay] as const
/** How far along the loop one pennant hangs behind the other. */
const FLAG_LAG = 0.0085
const SHIP_TURNS = 0.85
const SHIP_SCALE = 1.5

function Airship() {
  const root = useRef<THREE.Group>(null)
  const ship = useRef<THREE.Group>(null)
  const prop = useRef<THREE.Mesh>(null)
  const flags = useRef<THREE.InstancedMesh>(null)
  // a pennant hanging from its line, seen from both sides
  const flag = useGeometry(() => paper([[0, 0, 0.42], [0, 0, -0.42], [0, -0.85, 0]]))
  useInstanceColors(flags, FLAG_COLORS)
  useShowing('airship', root, (age, u) => {
    const s = ship.current!
    const fm = flags.current!
    const size = layerScale() * SHIP_SCALE
    const k = inOut(u, 0.1)
    const from = 0.12 + u * 0.88
    skyPath(from, SHIP_TURNS, rabbit.section, at)
    skyPath(from + 0.004, SHIP_TURNS, rabbit.section, ahead)
    seenAt(at.x, at.z)
    s.position.set(at.x, at.y + Math.sin(age * 0.7) * 0.25, at.z)
    s.rotation.set(Math.sin(age * 0.5) * 0.04, Math.atan2(ahead.x - at.x, ahead.z - at.z), Math.sin(age * 0.8) * 0.03)
    s.scale.setScalar(size * k)
    if (prop.current) prop.current.rotation.z = age * 9
    for (let i = 0; i < FLAGS; i++) {
      // the first hangs clear of the tail fins
      const p = from - (0.03 + i * FLAG_LAG) * size
      skyPath(p, SHIP_TURNS, rabbit.section, at)
      skyPath(p + 0.004, SHIP_TURNS, rabbit.section, ahead)
      dummy.position.set(at.x, at.y + 0.1 + Math.sin(age * 1.6 - i * 0.6) * 0.18 * size, at.z)
      dummy.rotation.set(0, Math.atan2(ahead.x - at.x, ahead.z - at.z), Math.sin(age * 2.2 - i * 0.7) * 0.3)
      dummy.scale.setScalar(size * (p > 0 ? k : 0.0001))
      dummy.updateMatrix()
      fm.setMatrixAt(i, dummy.matrix)
    }
    fm.instanceMatrix.needsUpdate = true
  }, () => softTone(392, 1.6))
  return (
    <group ref={root} visible={false}>
      <group ref={ship}>
        {/* the envelope, with two bands and a nose cap */}
        <mesh scale={[1, 1, 2.5]} material={pencil(P.beige, { kind: 'paper' })}>
          <sphereGeometry args={[1.05, 18, 14]} />
        </mesh>
        {[-0.95, 0.95].map((z) => (
          <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} material={pencil(P.tangerine)}>
            <cylinderGeometry args={[1.0, 1.0, 0.3, 18]} />
          </mesh>
        ))}
        <mesh position={[0, 0, 2.5]} material={pencil(P.clay)}>
          <sphereGeometry args={[0.28, 10, 8]} />
        </mesh>
        {/* tail fins */}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            <Box size={[0.07, 0.8, 0.8]} pos={[0, 0.85, -2.1]} color={P.clay} />
          </group>
        ))}
        {/* the gondola with its lit windows, and the propeller behind it */}
        <Box size={[0.5, 0.42, 1.5]} pos={[0, -1.25, 0.1]} color={P.wood} />
        <Box size={[0.58, 0.08, 1.6]} pos={[0, -1.02, 0.1]} color={P.woodDark} />
        {[-0.35, 0.1, 0.55].map((z) => (
          <mesh key={z} position={[0, -1.22, z]} material={glow(P.warmLight, 1.6)}>
            <boxGeometry args={[0.54, 0.18, 0.22]} />
          </mesh>
        ))}
        <mesh ref={prop} position={[0, -1.25, -0.72]} material={pencil(P.woodDark)}>
          <boxGeometry args={[0.9, 0.09, 0.05]} />
        </mesh>
      </group>
      <instancedMesh ref={flags} args={[flag, pencil(P.white, { kind: 'paper' }), FLAGS]} frustumCulled={false} />
    </group>
  )
}

// ---------------- midday: a rainbow in the ice crystals ----------------

const BANDS = [P.clayLight, P.tangerine, P.goldLight, P.teaGreen, P.teal] as const
const BAND_W = 0.032
const RAINBOW_TOP = 21
const CRYSTALS = 110

function Rainbow() {
  const root = useRef<THREE.Group>(null)
  const arc = useRef<THREE.Group>(null)
  const ice = useRef<THREE.InstancedMesh>(null)
  const mats = useMemo(() => BANDS.map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })), [])
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats])
  const iceGeo = useGeometry(() => new THREE.OctahedronGeometry(0.11))
  const seeds = useMemo(() => {
    const r = rng(1212)
    return Array.from({ length: CRYSTALS }, () => ({ x: r(), y: r(), z: r(), ph: r() * 6.28, sp: 0.6 + r() * 0.8 }))
  }, [])
  useShowing('rainbow', root, (age, u) => {
    const b = layerBounds()
    const cx = (b.minX + b.maxX) / 2
    const cz = (b.minZ + b.maxZ) / 2
    // it stands across the view wherever the camera goes, as rainbows do, and never reaches past the edge of the layer
    const r = Math.min(b.maxX - b.minX, b.maxZ - b.minZ) * 0.46
    const a = arc.current!
    a.position.set(cx, 0, cz)
    a.rotation.y = useWorld.getState().camYaw + Math.PI / 4
    a.scale.set(r, Math.min(r, RAINBOW_TOP), 1)
    const opacity = inOut(u, 0.2) * 0.5
    for (const band of a.children) ((band as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = opacity
    const im = ice.current!
    const size = layerScale() * inOut(u, 0.12)
    const n = Math.ceil(CRYSTALS * tierShare())
    im.count = n
    for (let i = 0; i < n; i++) {
      const s = seeds[i]!
      const y = 1.5 + ((((s.y * 14 - age * 0.35 * s.sp) % 14) + 14) % 14)
      dummy.position.set(b.minX + 2 + s.x * (b.maxX - b.minX - 4), y, b.minZ + 2 + s.z * (b.maxZ - b.minZ - 4))
      dummy.rotation.set(age * s.sp, s.ph, age * 0.7)
      // each catches the sun for a moment, then turns away
      dummy.scale.setScalar(Math.max(0.0001, Math.sin(age * 2.2 * s.sp + s.ph) ** 6 * size * 1.5))
      dummy.updateMatrix()
      im.setMatrixAt(i, dummy.matrix)
    }
    im.instanceMatrix.needsUpdate = true
  }, () => chime([1046.5, 1318.5, 1568]))
  return (
    <group ref={root} visible={false}>
      <group ref={arc}>
        {mats.map((m, i) => (
          <mesh key={BANDS[i]} material={m}>
            <ringGeometry args={[1 - (i + 1) * BAND_W, 1 - i * BAND_W, 64, 1, 0, Math.PI]} />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={ice} args={[iceGeo, glow(P.white, 2.2, { always: true }), CRYSTALS]} frustumCulled={false} />
    </group>
  )
}

// ---------------- afternoon: paper cranes ----------------

const CRANES = 15
const CRANE_COLORS = [P.tangerine, P.red, P.goldLight, P.teal, P.clayLight, P.beige, P.tangerine] as const

function Cranes() {
  const root = useRef<THREE.Group>(null)
  const bodies = useRef<THREE.InstancedMesh>(null)
  const wings = useRef<THREE.InstancedMesh>(null)
  const body = useGeometry(() =>
    paper([
      // a folded keel, the neck with its bent beak, and the pointed tail (it flies towards +z)
      [0, 0.12, 0.4], [0, -0.22, 0], [0.16, 0.06, 0], [0, 0.12, 0.4], [0, -0.22, 0], [-0.16, 0.06, 0],
      [0, 0.12, -0.4], [0, -0.22, 0], [0.16, 0.06, 0], [0, 0.12, -0.4], [0, -0.22, 0], [-0.16, 0.06, 0],
      [0.05, 0, 0.22], [-0.05, 0, 0.22], [0, 0.62, 0.8], [0, 0.62, 0.8], [0, 0.5, 0.72], [0, 0.46, 1.02],
      [0.05, 0, -0.22], [-0.05, 0, -0.22], [0, 0.5, -0.95],
    ]),
  )
  const wing = useGeometry(() => paper([[0, 0, 0.32], [0, 0, -0.32], [1.05, 0.06, -0.12]]))
  useInstanceColors(bodies, CRANE_COLORS)
  const wingColors = useMemo(() => CRANE_COLORS.flatMap((c) => [c, c]), [])
  useInstanceColors(wings, wingColors)
  useShowing('cranes', root, (age, u) => {
    const bm = bodies.current!
    const wm = wings.current!
    const size = layerScale() * 1.5 * inOut(u, 0.1)
    const spread = layerScale()
    for (let i = 0; i < CRANES; i++) {
      // a loose arrow behind the first one
      const row = Math.ceil(i / 2)
      const side = i === 0 ? 0 : i % 2 ? 1 : -1
      const p = 0.12 + u * 0.88 - row * 0.012
      skyPath(p, 0.9, rabbit.section, at)
      skyPath(p + 0.004, 0.9, rabbit.section, ahead)
      const yaw = Math.atan2(ahead.x - at.x, ahead.z - at.z)
      const off = side * row * 0.62 * spread
      if (i === 0) seenAt(at.x, at.z)
      dummy.position.set(at.x + Math.cos(yaw) * off, at.y + Math.sin(age * 0.9 + i * 1.3) * 0.35, at.z - Math.sin(yaw) * off)
      const beat = Math.sin(age * 4.2 + i * 0.8)
      dummy.rotation.set(0, yaw, 0)
      dummy.position.y -= beat * 0.08 * size
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      bm.setMatrixAt(i, dummy.matrix)
      dummy.rotation.set(0, yaw, 0.25 + beat * 0.55, 'YXZ')
      dummy.updateMatrix()
      wm.setMatrixAt(i * 2, dummy.matrix)
      // the other wing is the same one turned round
      dummy.rotation.set(0, yaw + Math.PI, 0.25 + beat * 0.55, 'YXZ')
      dummy.updateMatrix()
      wm.setMatrixAt(i * 2 + 1, dummy.matrix)
    }
    dummy.rotation.order = 'XYZ'
    bm.instanceMatrix.needsUpdate = true
    wm.instanceMatrix.needsUpdate = true
  }, () => chime([880, 1174.7]))
  return (
    <group ref={root} visible={false}>
      <instancedMesh ref={bodies} args={[body, pencil(P.white, { kind: 'paper' }), CRANES]} frustumCulled={false} />
      <instancedMesh ref={wings} args={[wing, pencil(P.white, { kind: 'paper' }), CRANES * 2]} frustumCulled={false} />
    </group>
  )
}

// ---------------- golden hour: starlings ----------------

const STARLINGS = 150

function Starlings() {
  const birds = useRef<THREE.InstancedMesh>(null)
  const geo = useGeometry(() => paper([[0, 0, 0.26], [0, 0, -0.16], [0.36, 0.12, -0.08], [0, 0, 0.26], [0, 0, -0.16], [-0.36, 0.12, -0.08]]))
  const seeds = useMemo(() => {
    const r = rng(515)
    return Array.from({ length: STARLINGS }, () => {
      const a = r() * Math.PI * 2
      const c = 2 * r() - 1
      const d = Math.cbrt(r())
      const s = Math.sqrt(1 - c * c)
      return { x: Math.cos(a) * s * d, y: c * d, z: Math.sin(a) * s * d, ph: r() * 6.28 }
    })
  }, [])
  useShowing('starlings', birds, (age, u) => {
    const m = birds.current!
    const size = layerScale()
    const n = Math.ceil(STARLINGS * tierShare())
    m.count = n
    // the cloud stretches, folds and bunches up again as it goes round
    const long = 3.4 + Math.sin(age * 0.55) * 1.7
    const wide = 2.3 + Math.sin(age * 0.8 + 2) * 1.1
    const tall = 1.5 + Math.sin(age * 0.65 + 4) * 0.7
    const p0 = 0.05 + u * 0.95
    skyPath(p0, 1.1, rabbit.section, at)
    skyPath(p0 + 0.004, 1.1, rabbit.section, ahead)
    const yaw = Math.atan2(ahead.x - at.x, ahead.z - at.z)
    const grow = inOut(u, 0.12)
    for (let i = 0; i < n; i++) {
      const s = seeds[i]!
      const twist = age * 0.7 + s.z * 1.6
      const lx = (s.x * Math.cos(twist) - s.y * Math.sin(twist)) * wide * size
      const ly = (s.x * Math.sin(twist) + s.y * Math.cos(twist)) * tall * size + Math.sin(age * 1.1 + s.z * 3) * 0.6
      const lz = s.z * long * size
      dummy.position.set(at.x + Math.sin(yaw) * lz + Math.cos(yaw) * lx, at.y + ly, at.z + Math.cos(yaw) * lz - Math.sin(yaw) * lx)
      dummy.rotation.set(0, yaw + Math.sin(twist) * 0.5, Math.sin(twist) * 0.5)
      dummy.scale.set(size * grow, size * grow * (0.2 + 1.8 * Math.sin(age * 13 + s.ph)), size * grow)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, () => chime([1396.9, 1760, 1568]))
  return <instancedMesh ref={birds} args={[geo, pencil(P.cocoa), STARLINGS]} frustumCulled={false} visible={false} />
}

// ---------------- night: shooting stars ----------------

const STREAKS = 11
const STREAK_S = 1.5
/** Beads a streak is made of: a bright head and a thinning tail. */
const BEADS = 18

function ShootingStars() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geo = useGeometry(() => new THREE.SphereGeometry(0.2, 6, 5))
  const streaks = useMemo(() => {
    const r = rng(77)
    // two early ones, then one every couple of seconds
    return Array.from({ length: STREAKS }, (_, i) => ({ t: i * 2.2 + r() * 0.8, x: r(), z: r(), y: 23 + r() * 3.5, dir: -0.5 + r() * 0.7 }))
  }, [])
  useShowing('stars', mesh, (age) => {
    const m = mesh.current!
    const b = layerBounds()
    const size = layerScale()
    // from the camera's left to its right, whichever way it looks
    const across = useWorld.getState().camYaw - Math.PI / 4
    for (let i = 0; i < STREAKS; i++) {
      const s = streaks[i]!
      const k = (age - s.t) / STREAK_S
      const reach = Math.min(16 * size, (b.maxX - b.minX) * 0.4, (b.maxZ - b.minZ) * 0.4)
      const dx = Math.cos(across + s.dir) * reach
      const dz = -Math.sin(across + s.dir) * reach
      const cx = (b.minX + b.maxX) / 2 + (s.x - 0.5) * (b.maxX - b.minX) * 0.45
      const cz = (b.minZ + b.maxZ) / 2 + (s.z - 0.5) * (b.maxZ - b.minZ) * 0.45
      for (let j = 0; j < BEADS; j++) {
        const back = k - j * 0.022
        const on = k > 0 && back > 0 && k < 1
        if (on) {
          dummy.position.set(
            THREE.MathUtils.clamp(cx + dx * (back - 0.5), b.minX + 1, b.maxX - 1),
            s.y - back * 7,
            THREE.MathUtils.clamp(cz + dz * (back - 0.5), b.minZ + 1, b.maxZ - 1),
          )
          dummy.scale.setScalar(Math.max(0.0001, size * (1 - j / BEADS) * inOut(k, 0.2)))
        } else dummy.scale.setScalar(0.0001)
        dummy.rotation.set(0, 0, 0)
        dummy.updateMatrix()
        m.setMatrixAt(i * BEADS + j, dummy.matrix)
      }
    }
    m.instanceMatrix.needsUpdate = true
  }, () => chime([2093, 2637, 3136]))
  return <instancedMesh ref={mesh} args={[geo, glow(P.beige, 3), STREAKS * BEADS]} frustumCulled={false} visible={false} />
}

// ---------------- evening: lanterns on the river ----------------

const LIGHTS = 30
/** The river's surface (scenery/River.tsx WATER_Y). */
const WATER_Y = -0.45
/** They keep to the middle of the river, between the barge's two channels. */
const LANE = 1.15

function RiverLights() {
  const root = useRef<THREE.Group>(null)
  const boxes = useRef<THREE.InstancedMesh>(null)
  const rafts = useRef<THREE.InstancedMesh>(null)
  const boxGeo = useGeometry(() => new THREE.BoxGeometry(0.4, 0.46, 0.4))
  const raftGeo = useGeometry(() => new THREE.BoxGeometry(0.62, 0.08, 0.62))
  const seeds = useMemo(() => {
    const r = rng(808)
    return Array.from({ length: LIGHTS }, (_, i) => ({ x: -22 + (i / LIGHTS) * 38 + r() * 0.8, z: (r() * 2 - 1) * LANE, ph: r() * 6.28, sp: 0.36 + r() * 0.05, late: (i % 5) * 0.012 }))
  }, [])
  useShowing('riverLights', root, (age, u) => {
    const bm = boxes.current!
    const rm = rafts.current!
    root.current!.visible = rabbit.section === 'river'
    for (let i = 0; i < LIGHTS; i++) {
      const s = seeds[i]!
      const k = inOut(THREE.MathUtils.clamp(u - s.late, 0, 1), 0.06)
      const bob = Math.sin(age * 1.3 + s.ph) * 0.025
      dummy.position.set(s.x + age * s.sp, WATER_Y + 0.16 + bob, LAYOUT.river.z + s.z + Math.sin(age * 0.3 + s.ph) * 0.15)
      dummy.rotation.set(Math.sin(age * 1.1 + s.ph) * 0.05, s.ph + age * 0.08, Math.cos(age * 0.9 + s.ph) * 0.05)
      dummy.scale.setScalar(k)
      dummy.updateMatrix()
      rm.setMatrixAt(i, dummy.matrix)
      dummy.position.y += 0.27 * k
      dummy.updateMatrix()
      bm.setMatrixAt(i, dummy.matrix)
    }
    bm.instanceMatrix.needsUpdate = true
    rm.instanceMatrix.needsUpdate = true
  }, () => softTone(330, 1.6))
  return (
    <group ref={root} visible={false}>
      <instancedMesh ref={boxes} args={[boxGeo, glow(P.warmLight, 1.7), LIGHTS]} frustumCulled={false} />
      <instancedMesh ref={rafts} args={[raftGeo, pencil(P.wood), LIGHTS]} frustumCulled={false} />
    </group>
  )
}
