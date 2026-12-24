import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { instanced, xf } from '../scenery/util'
import { InteriorDoor } from './InteriorDoor'
import { FrauenkircheAnnex, FrauenkircheRoom } from './FrauenkircheRoom'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { Swept } from '../scenery/Swept'

// The Frauenkirche on the Hauptmarkt in miniature: a pale sandstone facade with a stepped gable, two slim corner turrets, a
// clock with the Maenleinlaufen (the seven electors walking round the emperor) and a porch whose roof is the balcony where
// the Christkind stands. Local frame: centre of the footprint on the ground, front on +z.
const W = LAYOUT.nuremberg.frauenkirche.width
const D = LAYOUT.nuremberg.frauenkirche.depth
const FRONT = D / 2
const FACADE_Y = 0.4 // top of the plinth
const FACADE_H = 9.4
const SLAB_D = 1.7
const NAVE_W = 8.0
const NAVE_H = 8.4
const NAVE_ROOF = 4.2
const BALCONY_Y = 4.6

const GABLE = (() => {
  const h = W / 2
  const s = new THREE.Shape()
  s.moveTo(-h, 0)
  s.lineTo(h, 0)
  // stepped shoulders up to the peak, mirrored
  const steps: Array<[number, number]> = [[h, 0.7], [h - 1.0, 0.7], [h - 1.0, 1.7], [h - 2.0, 1.7], [h - 2.0, 2.8], [h - 3.1, 2.8], [h - 3.1, 3.9], [h - 4.1, 3.9], [h - 4.1, 4.9], [0, 5.5]]
  for (const [x, y] of steps) s.lineTo(x, y)
  for (const [x, y] of [...steps].reverse().slice(1)) s.lineTo(-x, y)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: false })
})()
const SLOPE = Math.atan2(NAVE_ROOF, NAVE_W / 2)
const SLOPE_LEN = Math.hypot(NAVE_W / 2 + 0.3, NAVE_ROOF) + 0.1
const TURRET = new THREE.CylinderGeometry(0.62, 0.7, FACADE_H + 1.8, 8)
const TURRET_ROOF = new THREE.ConeGeometry(0.85, 2.6, 8)
const DIAL = new THREE.CylinderGeometry(0.8, 0.8, 0.1, 20)
const HALO = new THREE.TorusGeometry(0.3, 0.03, 4, 14)
const HEAD = new THREE.SphereGeometry(0.17, 10, 8)

// the Maenleinlaufen electors, left to right, then the emperor in the middle one level up
const ELECTORS = [P.red, P.teal, P.coatMustard, P.plum, P.coatBlue, P.clayLight, P.coatGreen]

/** The Christkind on the balcony: a golden-haired angel in a cream gown with gold wings, one arm raised in a slow wave. */
function Christkind({ pos }: { pos: [number, number, number] }) {
  const arm = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!arm.current || motion.reduced) return
    arm.current.rotation.z = -2.3 + Math.sin(clock.elapsedTime * 1.3) * 0.25
  })
  return (
    <group position={pos}>
      <Cyl r={0.3} h={0.75} pos={[0, 0.4, 0]} color={P.cream} seg={10} />
      <Cyl r={0.31} h={0.08} pos={[0, 0.08, 0]} color={P.gold} seg={10} />
      <Cyl r={0.2} h={0.2} pos={[0, 0.86, 0]} color={P.gold} seg={10} />
      <mesh geometry={HEAD} material={pencil(P.skin)} position={[0, 1.12, 0]} castShadow />
      {/* long golden hair, a crown and a faint halo */}
      <Box size={[0.36, 0.36, 0.14]} pos={[0, 1.04, -0.1]} color={P.goldLight} />
      <Box size={[0.3, 0.07, 0.3]} pos={[0, 1.3, 0]} color={P.gold} />
      <Box size={[0.07, 0.14, 0.07]} pos={[0, 1.4, 0.09]} color={P.gold} />
      <mesh geometry={HALO} material={glow(P.goldLight, 1.8)} position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* wings */}
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.1, 0.8, 0.5]} pos={[s * 0.3, 0.9, -0.22]} rot={[0, s * 0.45, s * 0.3]} color={P.snow} kind="default" />
      ))}
      {[-1, 1].map((s) => (
        <Box key={`g${s}`} size={[0.06, 0.45, 0.4]} pos={[s * 0.4, 1.1, -0.25]} rot={[0, s * 0.45, s * 0.3]} color={P.goldLight} />
      ))}
      <Box size={[0.1, 0.4, 0.1]} pos={[-0.36, 0.7, 0.04]} rot={[0, 0, -0.35]} color={P.cream} />
      <group ref={arm} userData={RIGID} position={[0.3, 0.8, 0.02]} rotation={[0, 0, -2.3]}>
        <Box size={[0.1, 0.42, 0.1]} pos={[0, -0.2, 0]} color={P.cream} />
      </group>
    </group>
  )
}

/** The clock and the electors' parade: the little figures take turns to bob while the emperor stays put. */
function Maenleinlaufen({ y }: { y: number }) {
  const figs = useRef<Array<THREE.Group | null>>([])
  useFrame(({ clock }) => {
    if (motion.reduced) return
    const t = clock.elapsedTime
    // a parade for ~9 s out of every 40 s, each elector a beat behind the last
    const on = t % 40 < 9
    figs.current.forEach((g, i) => {
      if (!g) return
      const k = on ? Math.max(0, Math.sin((t % 40) * 4 - i * 0.7)) : 0
      g.position.y = k * 0.06
    })
  })
  return (
    <group position={[0, y, FRONT + 0.06]}>
      {/* ledge, the parade, and the emperor on his own step */}
      <Box size={[3.9, 0.14, 0.5]} pos={[0, 0, 0.1]} color={P.stoneShade} />
      <Box size={[3.9, 0.55, 0.06]} pos={[0, 0.34, -0.1]} color={P.woodDark} />
      {ELECTORS.map((c, i) => (
        <group key={i} ref={(g) => { figs.current[i] = g }} userData={RIGID} position={[-1.65 + i * 0.55, 0.07, 0.15]}>
          <Box size={[0.2, 0.34, 0.14]} pos={[0, 0.17, 0]} color={c} />
          <Box size={[0.13, 0.13, 0.13]} pos={[0, 0.42, 0]} color={P.skin} />
        </group>
      ))}
      <Box size={[0.3, 0.46, 0.2]} pos={[0, 0.33, 0.35]} color={P.gold} />
      <Box size={[0.17, 0.17, 0.17]} pos={[0, 0.66, 0.35]} color={P.skin} />
      <Box size={[0.22, 0.07, 0.22]} pos={[0, 0.78, 0.35]} color={P.gold} />
    </group>
  )
}

/** The church front with its porch, balcony, clock and turrets. One row of colliders covers the whole footprint. */
export function Frauenkirche() {
  const { x, z, rotY } = LAYOUT.nuremberg.frauenkirche
  const parts = useMemo(() => {
    // balustrade posts along the balcony, lancet windows down the nave sides, and glow panes
    const balMs: THREE.Matrix4[] = []
    for (let i = 0; i <= 10; i++) balMs.push(xf(-1.6 + i * 0.32, BALCONY_Y + 0.55, FRONT + 1.5))
    for (const sx of [-1.6, 1.6]) for (let i = 1; i <= 3; i++) balMs.push(xf(sx, BALCONY_Y + 0.55, FRONT + 0.5 + i * 0.25))
    const paneMs: THREE.Matrix4[] = []
    for (const s of [-1, 1]) for (const lz of [-2.6, -0.6, 1.4]) paneMs.push(xf(s * (NAVE_W / 2 + 0.03), 4.9, lz, { sx: 0.1, sy: 3.0, sz: 0.55 }))
    return {
      balusters: instanced(new THREE.BoxGeometry(0.08, 0.9, 0.08), pencil(P.stone), balMs, undefined, true),
      panes: instanced(new THREE.BoxGeometry(1, 1, 1), glow(P.warmLight, 1.5), paneMs),
    }
  }, [])
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    // the whole footprint in overlapping rows (the sides and back are the fence), the porch in front
    for (const lz of [FRONT - 0.9, 1.2, -1.0, -2.8]) for (let i = 0; i < 5; i++) pts.push([-W / 2 + 0.7 + (i * (W - 1.4)) / 4, lz])
    return pts.map(([lx, lz]) => localToWorld(x, z, rotY, lx, lz))
  }, [x, z, rotY])
  const porch = useMemo(() => [-0.9, 0.9].map((lx) => localToWorld(x, z, rotY, lx, FRONT + 0.75)), [x, z, rotY])

  const gableBase = FACADE_Y + FACADE_H
  const here = useRabbit((s) => s.inside === 'nurembergFrauenkirche')
  useEffect(() => registerFootprint('nurembergFrauenkirche', x, z, rotY, W, D), [x, z, rotY])
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'nurembergFrauenkirche', ...RIGID }}>
      <InteriorDoor id="nurembergFrauenkirche" W={W + 0.6} D={D + 2.2} H={16} />
      {here && (
        <Swept>
          <FrauenkircheRoom />
          <FrauenkircheAnnex />
        </Swept>
      )}
      <group visible={!here} userData={RIGID}>
      {/* plinth and steps */}
      <Box size={[W + 0.6, FACADE_Y, D + 0.4]} pos={[0, FACADE_Y / 2, 0]} color={P.stoneShade} receive />
      <Box size={[3.8, 0.2, 0.5]} pos={[0, 0.1, FRONT + 1.65]} color={P.stoneShade} receive />

      {/* nave behind the facade: stone body, brick-red steep roof with a snow cap */}
      <Box size={[NAVE_W, NAVE_H, D - SLAB_D]} pos={[0, FACADE_Y + NAVE_H / 2, -SLAB_D / 2]} color={P.stone} receive />
      {[1, -1].map((s) => (
        <group key={s}>
          <Box size={[SLOPE_LEN, 0.2, D - SLAB_D + 0.4]} pos={[s * (NAVE_W / 4 + 0.05), FACADE_Y + NAVE_H + NAVE_ROOF / 2 + 0.1, -SLAB_D / 2]} rot={[0, 0, -s * SLOPE]} color={P.brick} />
          <Box size={[1.8, 0.08, D - SLAB_D + 0.2]} pos={[s * (NAVE_W / 4 + 0.15), FACADE_Y + NAVE_H + NAVE_ROOF * 0.72, -SLAB_D / 2]} rot={[0, 0, -s * SLOPE]} color={P.snow} />
        </group>
      ))}
      <Box size={[0.3, 0.22, D - SLAB_D + 0.5]} pos={[0, FACADE_Y + NAVE_H + NAVE_ROOF + 0.12, -SLAB_D / 2]} color={P.stoneShade} />
      <primitive object={parts.panes} />

      {/* the facade slab, a brick band under the cornice, and the stepped gable on top */}
      <Box size={[W, FACADE_H, SLAB_D]} pos={[0, FACADE_Y + FACADE_H / 2, FRONT - SLAB_D / 2]} color={P.stone} receive />
      <Box size={[W + 0.2, 0.3, SLAB_D + 0.2]} pos={[0, FACADE_Y + 5.0, FRONT - SLAB_D / 2]} color={P.stoneShade} />
      <Box size={[W + 0.2, 0.34, SLAB_D + 0.2]} pos={[0, gableBase - 0.17, FRONT - SLAB_D / 2]} color={P.stoneShade} />
      <mesh geometry={GABLE} material={pencil(P.stone)} position={[0, gableBase, FRONT - 1.0]} castShadow receiveShadow />
      {/* gable steps get a snow cap and a small stone pinnacle */}
      {[-1, 1].flatMap((s) =>
        [[W / 2 - 0.5, 0.7], [W / 2 - 1.5, 1.7], [W / 2 - 2.55, 2.8], [W / 2 - 3.6, 3.9]].map(([px, py], i) => (
          <Box key={`${s}${i}`} size={[0.34, 0.5, 0.34]} pos={[s * (px ?? 0), gableBase + (py ?? 0) + 0.25, FRONT - SLAB_D / 2 + 0.2]} color={P.stoneShade} />
        )),
      )}
      <Box size={[0.2, 0.9, 0.2]} pos={[0, gableBase + 5.5 + 0.35, FRONT - SLAB_D / 2]} color={P.gold} />
      <Box size={[0.55, 0.14, 0.14]} pos={[0, gableBase + 5.5 + 0.55, FRONT - SLAB_D / 2]} color={P.gold} />

      {/* clock dial high in the gable, with two hands */}
      <group position={[0, gableBase + 2.15, FRONT + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={DIAL} material={pencil(P.cream)} castShadow />
        <mesh geometry={HALO} material={pencil(P.gold)} scale={[2.7, 2.7, 2.7]} position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} />
      </group>
      <Box size={[0.07, 0.5, 0.05]} pos={[0, gableBase + 2.3, FRONT + 0.1]} color={P.iron} />
      <Box size={[0.4, 0.07, 0.05]} pos={[0.16, gableBase + 2.15, FRONT + 0.1]} color={P.iron} />
      <Maenleinlaufen y={gableBase + 0.55} />

      {/* the rose window: a stone ring round a glowing pane, with four spokes, above the balcony */}
      <Cyl r={1.15} h={0.12} pos={[0, 7.0, FRONT + 0.03]} rot={[Math.PI / 2, 0, 0]} color={P.stoneShade} seg={16} />
      <Cyl r={0.95} h={0.14} pos={[0, 7.0, FRONT + 0.04]} rot={[Math.PI / 2, 0, 0]} color={P.warmLight} lit={1.6} seg={16} />
      {[0, Math.PI / 4].map((a) => (
        <Box key={a} size={[1.95, 0.08, 0.06]} pos={[0, 7.0, FRONT + 0.12]} rot={[0, 0, a]} color={P.stoneShade} />
      ))}
      <Box size={[0.08, 1.95, 0.06]} pos={[0, 7.0, FRONT + 0.12]} color={P.stoneShade} />
      {/* tall lancet windows flanking the porch */}
      {[-3.4, 3.4].map((px) => (
        <group key={px}>
          <Box size={[0.9, 3.8, 0.1]} pos={[px, 3.6, FRONT + 0.03]} color={P.stoneShade} />
          <Box size={[0.62, 3.5, 0.12]} pos={[px, 3.6, FRONT + 0.05]} color={P.warmLight} lit={1.5} />
        </group>
      ))}

      {/* corner turrets with brick roofs and gold tips */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 - 0.15), 0, FRONT - 0.3]}>
          <mesh geometry={TURRET} material={pencil(P.stone)} position={[0, FACADE_Y + (FACADE_H + 1.8) / 2, 0]} castShadow />
          <mesh geometry={TURRET_ROOF} material={pencil(P.brick)} position={[0, FACADE_Y + FACADE_H + 1.8 + 1.3, 0]} castShadow />
          <Cyl r={0.08} h={0.5} pos={[0, FACADE_Y + FACADE_H + 1.8 + 2.8, 0]} color={P.gold} seg={6} />
          <Box size={[0.12, 0.8, 0.04]} pos={[0, 5.6, 0.6]} color={P.warmLight} lit={1.4} />
        </group>
      ))}

      {/* the porch: an arched doorway under a flat roof that is the Christkind's balcony */}
      <Box size={[3.6, BALCONY_Y - FACADE_Y, 1.5]} pos={[0, FACADE_Y + (BALCONY_Y - FACADE_Y) / 2, FRONT + 0.75]} color={P.stone} receive />
      <Box size={[3.9, 0.22, 1.8]} pos={[0, BALCONY_Y + 0.1, FRONT + 0.8]} color={P.stoneShade} receive />
      <Box size={[1.5, 2.8, 0.1]} pos={[0, FACADE_Y + 1.4, FRONT + 1.52]} color={P.woodDark} />
      <Box size={[1.1, 2.4, 0.12]} pos={[0, FACADE_Y + 1.25, FRONT + 1.55]} color={P.warmLight} lit={1.3} />
      <Box size={[0.07, 2.4, 0.14]} pos={[0, FACADE_Y + 1.25, FRONT + 1.56]} color={P.woodDark} />
      <primitive object={parts.balusters} />
      <Box size={[3.5, 0.1, 0.12]} pos={[0, BALCONY_Y + 1.03, FRONT + 1.5]} color={P.stoneShade} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.12, 0.1, 1.0]} pos={[s * 1.6, BALCONY_Y + 1.03, FRONT + 1.0]} color={P.stoneShade} />
      ))}
      <Box size={[3.5, 0.1, 0.12]} pos={[0, BALCONY_Y + 0.2, FRONT + 1.5]} color={P.stoneShade} />
      <Christkind pos={[0, BALCONY_Y + 0.21, FRONT + 1.15]} />
      </group>

      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.45} />
      ))}
      {porch.map(([cx, cz], i) => (
        <Collide key={`p${i}`} x={cx} z={cz} r={0.9} />
      ))}
    </group>
  )
}
