import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { Group } from 'three'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'

const GEO = {
  bed: new BoxGeometry(0.62, 0.06, 0.92),
  rail: new BoxGeometry(0.04, 0.12, 0.92),
  railEnd: new BoxGeometry(0.62, 0.12, 0.04),
  handle: new BoxGeometry(0.05, 0.05, 0.66),
  grip: new CylinderGeometry(0.035, 0.035, 0.16, 8).rotateX(Math.PI / 2),
  stand: new BoxGeometry(0.04, 0.4, 0.04),
  axle: new CylinderGeometry(0.025, 0.025, 0.86, 8).rotateZ(Math.PI / 2),
  hub: new CylinderGeometry(0.06, 0.06, 0.08, 10).rotateZ(Math.PI / 2),
  rim: new TorusGeometry(0.3, 0.035, 6, 20).rotateY(Math.PI / 2),
  spoke: new BoxGeometry(0.035, 0.56, 0.035),
  crate: new BoxGeometry(0.27, 0.2, 0.4),
  slat: new BoxGeometry(0.285, 0.035, 0.415),
  lid: new BoxGeometry(0.29, 0.05, 0.42),
  strap: new BoxGeometry(0.3, 0.06, 0.05),
  fruit: new SphereGeometry(0.06, 8, 6),
  leaf: new SphereGeometry(0.08, 8, 6),
  bottle: new CylinderGeometry(0.035, 0.04, 0.17, 8),
  neck: new CylinderGeometry(0.014, 0.02, 0.06, 6),
  pole: new BoxGeometry(0.03, 0.62, 0.03),
  arm: new BoxGeometry(0.03, 0.03, 0.2),
  lantern: new BoxGeometry(0.1, 0.13, 0.1),
  cap: new BoxGeometry(0.13, 0.025, 0.13),
}

// crate slots in the bed: [x, z]
const SLOTS: [number, number][] = [
  [-0.15, -0.15],
  [0.15, 0.25],
  [0.15, -0.15],
  [-0.15, 0.25],
]
const BED_Y = 0.42
const FRUIT: [number, number, number][] = [
  [-0.07, 0.1, -0.12],
  [0.07, 0.1, -0.12],
  [0, 0.11, 0],
  [-0.07, 0.1, 0.12],
  [0.07, 0.1, 0.12],
  [0, 0.15, 0.06],
]
const GREENS: [number, number, number][] = [
  [-0.06, 0.12, -0.1],
  [0.06, 0.13, 0.0],
  [-0.05, 0.12, 0.1],
  [0.0, 0.18, -0.02],
]
const BOTTLES: [number, number][] = [
  [-0.07, -0.12],
  [0.07, -0.12],
  [-0.07, 0],
  [0.07, 0],
  [-0.07, 0.12],
  [0.07, 0.12],
]

/**
 * Two-wheeled wooden market handcart, ~1.2 m long. Origin on the ground between the wheels, handles at -Z (push toward +Z).
 * `load` (0..4) crates are shown, `speed` spins the wheels and jiggles the load. Purely visual: no collider.
 */
export function CrateCart({ anim }: { anim: { current: { load: number; speed: number } } }) {
  const frame = useRef<Group>(null)
  const wheelL = useRef<Group>(null)
  const wheelR = useRef<Group>(null)
  const lantern = useRef<Group>(null)
  const crates = useRef<(Group | null)[]>([null, null, null, null])
  const roll = useRef(0)
  const clock = useRef(0)
  const shown = useRef([0, 0, 0, 0])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const { load, speed } = anim.current
    clock.current += dt
    const t = clock.current
    const calm = motion.reduced ? 0.3 : 1
    roll.current += (speed / 0.3) * dt
    if (wheelL.current) wheelL.current.rotation.x = roll.current
    if (wheelR.current) wheelR.current.rotation.x = roll.current
    const m = Math.min(1, speed / 0.8) * calm
    if (frame.current) {
      frame.current.position.y = Math.abs(Math.sin(t * 17)) * 0.012 * m
      frame.current.rotation.z = Math.sin(t * 11) * 0.012 * m
      frame.current.rotation.x = Math.sin(t * 13) * 0.01 * m
    }
    if (lantern.current) lantern.current.rotation.x = Math.sin(t * 2.2) * 0.06 * calm + Math.sin(t * 9) * 0.1 * m
    const n = Math.max(0, Math.min(4, Math.round(load)))
    for (let i = 0; i < 4; i++) {
      const c = crates.current[i]
      if (!c) continue
      const s = shown.current
      s[i] += ((i < n ? 1 : 0) - s[i]) * (1 - Math.exp(-12 * dt))
      c.visible = s[i] > 0.04
      c.scale.setScalar(Math.max(0.01, s[i]))
    }
  })

  const wood = pencil(P.wood)
  const dark = pencil(P.woodDark)
  const kraft = pencil(P.kraft)
  const spokes = [0, 1, 2]
  const wheel = (side: 1 | -1, r: { current: Group | null }) => (
    <group ref={(g) => { r.current = g }} position={[side * 0.43, 0.3, 0.05]}>
      <mesh geometry={GEO.rim} material={dark} />
      <mesh geometry={GEO.hub} material={wood} />
      {spokes.map((i) => (
        <mesh key={i} geometry={GEO.spoke} material={wood} rotation={[(i * Math.PI) / 3, 0, 0]} />
      ))}
    </group>
  )

  return (
    <group>
      {wheel(-1, wheelL)}
      {wheel(1, wheelR)}
      <mesh geometry={GEO.axle} material={dark} position={[0, 0.3, 0.05]} />
      <group ref={frame}>
        <mesh geometry={GEO.bed} material={wood} position={[0, BED_Y, 0.1]} />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={GEO.rail} material={dark} position={[s * 0.29, BED_Y + 0.08, 0.1]} />
        ))}
        <mesh geometry={GEO.railEnd} material={dark} position={[0, BED_Y + 0.08, 0.54]} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh geometry={GEO.handle} material={wood} position={[s * 0.27, 0.6, -0.55]} rotation={[0.42, 0, 0]} />
            <mesh geometry={GEO.grip} material={dark} position={[s * 0.27, 0.745, -0.86]} />
          </group>
        ))}
        <mesh geometry={GEO.stand} material={dark} position={[0, 0.22, 0.5]} />
        {SLOTS.map(([x, z], i) => (
          <group key={i} ref={(g) => { crates.current[i] = g }} position={[x, BED_Y + 0.13, z]} visible={false}>
            <mesh geometry={GEO.crate} material={kraft} />
            <mesh geometry={GEO.slat} material={wood} position={[0, 0.045, 0]} />
            <mesh geometry={GEO.slat} material={wood} position={[0, -0.045, 0]} />
            {i === 0 && FRUIT.map((p, j) => <mesh key={j} geometry={GEO.fruit} material={pencil(P.carrot)} position={p} />)}
            {i === 1 && GREENS.map((p, j) => <mesh key={j} geometry={GEO.leaf} material={pencil(j % 2 ? P.pineLight : P.pine, { kind: 'foliage' })} position={p} scale={[1, 0.8, 1.2]} />)}
            {i === 2 &&
              BOTTLES.map(([bx, bz], j) => (
                <group key={j} position={[bx, 0.2, bz]}>
                  <mesh geometry={GEO.bottle} material={pencil(j % 2 ? P.teal : P.clay)} />
                  <mesh geometry={GEO.neck} material={pencil(P.goldLight)} position={[0, 0.115, 0]} />
                </group>
              ))}
            {i === 3 && (
              <>
                <mesh geometry={GEO.lid} material={dark} position={[0, 0.125, 0]} />
                <mesh geometry={GEO.strap} material={pencil(P.clay)} position={[0, 0.16, 0.1]} />
                <mesh geometry={GEO.strap} material={pencil(P.clay)} position={[0, 0.16, -0.1]} />
              </>
            )}
          </group>
        ))}
        {/* lantern on a short pole at the front-left corner */}
        <mesh geometry={GEO.pole} material={dark} position={[-0.27, BED_Y + 0.31, 0.52]} />
        <mesh geometry={GEO.arm} material={dark} position={[-0.27, BED_Y + 0.62, 0.62]} />
        <group ref={lantern} position={[-0.27, BED_Y + 0.62, 0.72]}>
          <mesh geometry={GEO.cap} material={dark} position={[0, 0.0, 0]} />
          <mesh geometry={GEO.lantern} material={glow(P.warmLight, 2.2)} position={[0, -0.08, 0]} />
          <mesh geometry={GEO.cap} material={dark} position={[0, -0.16, 0]} />
        </group>
      </group>
    </group>
  )
}
