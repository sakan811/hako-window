import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CapsuleGeometry, ConeGeometry, SphereGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { motion } from '../core/motion'
import { inLayer } from '../core/rabbit'
import { useWorld } from '../core/store'
import { dog } from '../sim/dog'

const GEO = {
  body: new CapsuleGeometry(0.11, 0.24, 4, 8).rotateX(Math.PI / 2),
  head: new SphereGeometry(0.11, 10, 8),
  snout: new SphereGeometry(0.06, 8, 6),
  nose: new SphereGeometry(0.02, 6, 6),
  ear: new ConeGeometry(0.045, 0.11, 4),
  leg: new CapsuleGeometry(0.035, 0.14, 3, 6).translate(0, -0.1, 0),
  tail: new CapsuleGeometry(0.025, 0.14, 3, 6).translate(0, 0.07, 0),
  collar: new SphereGeometry(0.075, 8, 6),
  lead: new BoxGeometry(0.014, 0.014, 1),
}
const LEG_X = [0.07, -0.07, 0.07, -0.07] as const
const LEG_Z = [0.16, 0.16, -0.16, -0.16] as const
const HAND_Y = 0.95
const noRaycast = () => {}

/**
 * A small tan dog in a clay collar on a lead, ~0.5 m long. Hidden while no visitor has it out. Draws the sim's `dog`
 * (pose, position) and the lead to the owner's hand; calm motion slows the wag and the trot.
 */
export function Dog() {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const head = useRef<Group>(null)
  const tail = useRef<Group>(null)
  const legs = useRef<(Group | null)[]>([null, null, null, null])
  const lead = useRef<Mesh>(null)
  const phase = useRef(0)
  const clock = useRef(0)
  useFrame((_, delta) => {
    const g = root.current
    if (!g) return
    g.visible = dog.active && inLayer(dog.x, dog.z)
    if (lead.current) lead.current.visible = dog.active && !dog.waiting
    if (!g.visible) return
    g.position.set(dog.x, 0, dog.z)
    g.rotation.y = dog.yaw
    if (useWorld.getState().photoPaused) return
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    const t = clock.current
    const calm = motion.reduced ? 0.3 : 1
    const walking = dog.pose === 'walk' && dog.moving
    const sitting = dog.pose === 'sit'
    phase.current += dt * (walking ? 12 : 0) * calm
    const s = Math.sin(phase.current)
    const b = body.current
    if (b) {
      b.position.y = (sitting ? 0.2 : 0.3) + (walking ? Math.abs(Math.sin(phase.current * 2)) * 0.02 : 0)
      b.rotation.x = sitting ? -0.55 : 0
    }
    const h = head.current
    if (h) {
      h.rotation.x = dog.pose === 'sniff' ? 0.75 : sitting ? 0.45 : 0
      h.position.set(0, dog.pose === 'sniff' ? 0.04 : 0.12, 0.26)
    }
    legs.current.forEach((l, i) => {
      if (!l) return
      l.rotation.x = sitting ? (i < 2 ? 0 : -1.2) : (i === 0 || i === 3 ? s : -s) * 0.7
      l.position.set(LEG_X[i] ?? 0, sitting && i >= 2 ? 0.14 : 0.3, sitting && i >= 2 ? -0.08 : (LEG_Z[i] ?? 0))
    })
    if (tail.current) tail.current.rotation.z = Math.sin(t * (walking ? 9 : 6)) * 0.45 * calm
    const l = lead.current
    if (l) {
      // leash from the collar to the owner's hand, drawn as one stretched thin box
      const ox = dog.lead.x
      const oz = dog.lead.z
      const dx = ox - dog.x
      const dz = oz - dog.z
      const len = Math.hypot(dx, dz) || 0.01
      l.position.set((ox + dog.x) / 2, (HAND_Y + 0.3) / 2, (oz + dog.z) / 2)
      l.rotation.set(-Math.atan2(HAND_Y - 0.3, len), Math.atan2(dx, dz), 0, 'YXZ')
      l.scale.z = Math.hypot(len, HAND_Y - 0.3)
    }
  })
  const fur = pencil(P.kraft)
  const cream = pencil(P.cream)
  const dark = pencil(P.cocoa)
  return (
    <>
      <group ref={root} name="animated" visible={false}>
        <group ref={body} position={[0, 0.3, 0]}>
          <mesh geometry={GEO.body} material={fur} />
          <mesh geometry={GEO.snout} material={cream} position={[0, -0.04, 0.17]} scale={[1, 0.9, 1]} />
          <group ref={head} position={[0, 0.12, 0.26]}>
            <mesh geometry={GEO.head} material={fur} />
            <mesh geometry={GEO.snout} material={cream} position={[0, -0.03, 0.1]} scale={[0.9, 0.8, 1.1]} />
            <mesh geometry={GEO.nose} material={dark} position={[0, -0.02, 0.165]} />
            <mesh geometry={GEO.ear} material={dark} position={[0.08, 0.1, -0.01]} rotation={[0, 0, -0.5]} />
            <mesh geometry={GEO.ear} material={dark} position={[-0.08, 0.1, -0.01]} rotation={[0, 0, 0.5]} />
            <mesh geometry={GEO.collar} material={pencil(P.clay, { kind: 'paper' })} position={[0, -0.09, -0.03]} scale={[1, 0.45, 1]} />
          </group>
          <group ref={tail} position={[0, 0.06, -0.3]} rotation={[-0.5, 0, 0]}>
            <mesh geometry={GEO.tail} material={fur} />
          </group>
        </group>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} ref={(l) => { legs.current[i] = l }} position={[LEG_X[i], 0.3, LEG_Z[i]]}>
            <mesh geometry={GEO.leg} material={fur} />
          </group>
        ))}
      </group>
      <mesh ref={lead} name="animated" geometry={GEO.lead} material={pencil(P.clay)} visible={false} raycast={noRaycast} />
    </>
  )
}
