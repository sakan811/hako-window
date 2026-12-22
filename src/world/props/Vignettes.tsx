import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LIVE, RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { inBounds, type Bounds } from '../core/sections'
import { glow, pencil } from '../core/materials'
import { Box, Collide, Cyl, localToWorld, type V3 } from './parts'

// Hidden vignettes: tiny scenes (< 1 m) tucked where the default camera does not look (behind the shrine, in the
// bamboo, behind the igloo and the pillar box, under a bench, on bridge pier ledges, behind chalets and izakayas).
// Each is modelled round so it reads from any orbit, and carries a small glow so it still shows at night when zoomed in.

const V = LAYOUT.vignettes

// shared geometries (module level: they never change)
const SPHERE = new THREE.SphereGeometry(1, 12, 9)
const CONE = new THREE.ConeGeometry(1, 1, 10)

function Ball({ pos, s, color, lit, rot }: { pos: V3; s: number | V3; color: string; lit?: number; rot?: V3 }) {
  return (
    <mesh
      geometry={SPHERE}
      position={pos}
      rotation={rot}
      scale={typeof s === 'number' ? [s, s, s] : s}
      material={lit !== undefined ? glow(color, lit) : pencil(color, { kind: color === P.snow ? 'snow' : 'default' })}
      castShadow={lit === undefined}
    />
  )
}

function Cone({ pos, r, h, color, rot }: { pos: V3; r: number; h: number; color: string; rot?: V3 }) {
  return <mesh geometry={CONE} position={pos} rotation={rot} scale={[r, h, r]} material={pencil(color)} castShadow />
}

/** A fox half out of the bamboo, ears up, eyes catching the light. */
function Fox() {
  const { x, z, rotY } = LAYOUT.vignettes.fox
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} scale={1.35}>
      {/* crouched body (its back half stays in the bamboo) and a curled tail */}
      <Ball pos={[0, 0.15, -0.12]} s={[0.13, 0.12, 0.22]} color={P.fur} />
      <Ball pos={[0, 0.12, 0.0]} s={[0.09, 0.09, 0.08]} color={P.cream} />
      <Ball pos={[0.14, 0.07, -0.32]} s={[0.07, 0.07, 0.16]} color={P.fur} rot={[0, 0.7, 0]} />
      <Ball pos={[0.2, 0.06, -0.2]} s={0.06} color={P.cream} />
      {/* front legs */}
      <Cyl r={0.025} h={0.12} pos={[-0.05, 0.06, 0.04]} color={P.woodDark} seg={6} />
      <Cyl r={0.025} h={0.12} pos={[0.05, 0.06, 0.04]} color={P.woodDark} seg={6} />
      {/* head: round skull, pointed muzzle, tall ears */}
      <Ball pos={[0, 0.3, 0.1]} s={[0.1, 0.09, 0.09]} color={P.fur} />
      <Cone pos={[0, 0.27, 0.21]} r={0.05} h={0.12} color={P.cream} rot={[Math.PI / 2, 0, 0]} />
      <Ball pos={[0, 0.27, 0.27]} s={0.015} color={P.iron} />
      <Cone pos={[-0.055, 0.4, 0.08]} r={0.035} h={0.09} color={P.fur} rot={[0, 0, 0.2]} />
      <Cone pos={[0.055, 0.4, 0.08]} r={0.035} h={0.09} color={P.fur} rot={[0, 0, -0.2]} />
      <Ball pos={[-0.04, 0.32, 0.18]} s={0.014} color={P.goldLight} lit={1.8} />
      <Ball pos={[0.04, 0.32, 0.18]} s={0.014} color={P.goldLight} lit={1.8} />
      {/* paw prints leading out of the grove */}
      {[0.32, 0.5, 0.68].map((pz, i) => (
        <Box key={pz} size={[0.05, 0.012, 0.06]} pos={[i % 2 ? 0.05 : -0.05, 0.03, pz]} color={P.stoneShade} />
      ))}
    </group>
  )
}

/** A snowman left half built: the base rolled, the middle ball still on the ground, the carrot dropped in the snow. */
function SnowmanKit() {
  const { x, z, rotY } = LAYOUT.vignettes.snowmanKit
  const [bx, bz] = localToWorld(x, z, rotY, -0.15, 0)
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Ball pos={[-0.15, 0.27, 0]} s={[0.33, 0.29, 0.33]} color={P.snow} />
      <Ball pos={[0.36, 0.17, 0.22]} s={0.19} color={P.snow} />
      {/* the track the middle ball was rolled along */}
      <Box size={[0.2, 0.03, 0.5]} pos={[0.42, 0.05, 0.6]} rot={[0, 0.3, 0]} color={P.snow} />
      {/* carrot nose and two bits of coal waiting in the snow */}
      <Cone pos={[0.12, 0.06, 0.42]} r={0.025} h={0.14} color={P.carrot} rot={[0, 0.4, Math.PI / 2]} />
      <Ball pos={[0.22, 0.05, 0.5]} s={0.025} color={P.iron} />
      <Ball pos={[0.26, 0.05, 0.43]} s={0.025} color={P.iron} />
      {/* a mitten-sized scarf over the base, and a small shovel stuck upright */}
      <Box size={[0.42, 0.04, 0.09]} pos={[-0.15, 0.5, 0.05]} rot={[0.2, 0.3, 0.1]} color={P.tangerine} kind="paper" />
      <Cyl r={0.015} h={0.5} pos={[-0.55, 0.3, 0.15]} rot={[0.1, 0, 0.15]} color={P.wood} seg={6} />
      <Box size={[0.13, 0.15, 0.025]} pos={[-0.58, 0.08, 0.15]} rot={[0.1, 0, 0.15]} color={P.clay} />
      {/* a jam-jar lantern left on the snow */}
      <Cyl r={0.04} h={0.08} pos={[0.1, 0.06, -0.38]} color={P.warmLight} lit={2.2} seg={8} />
      <Collide x={bx} z={bz} r={0.3} />
    </group>
  )
}

/** A Shigaraki-style tanuki statue with a straw hat and sake flask, on a mossy stone, beside a tiny candle. */
function Tanuki() {
  const { x, z, rotY } = LAYOUT.vignettes.tanuki
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Cyl r={0.26} h={0.12} pos={[0, 0.06, 0]} color={P.stoneShade} seg={8} />
      <Cyl r={0.27} h={0.03} pos={[0, 0.135, 0]} color={P.dustyGreen} seg={8} />
      {/* round body and belly, feet */}
      <Ball pos={[0, 0.34, 0]} s={[0.19, 0.2, 0.17]} color={P.cocoa} />
      <Ball pos={[0, 0.31, 0.08]} s={[0.15, 0.15, 0.12]} color={P.clayLight} />
      <Ball pos={[-0.08, 0.16, 0.09]} s={[0.05, 0.03, 0.07]} color={P.cocoa} />
      <Ball pos={[0.08, 0.16, 0.09]} s={[0.05, 0.03, 0.07]} color={P.cocoa} />
      {/* head with pale muzzle and dark eye patches, small round ears */}
      <Ball pos={[0, 0.6, 0.02]} s={[0.13, 0.11, 0.11]} color={P.cocoa} />
      <Ball pos={[0, 0.57, 0.11]} s={[0.06, 0.045, 0.04]} color={P.cream} />
      <Ball pos={[-0.05, 0.62, 0.1]} s={0.025} color={P.iron} />
      <Ball pos={[0.05, 0.62, 0.1]} s={0.025} color={P.iron} />
      <Ball pos={[-0.08, 0.69, 0]} s={0.03} color={P.cocoa} />
      <Ball pos={[0.08, 0.69, 0]} s={0.03} color={P.cocoa} />
      {/* straw hat with a snow cap */}
      <Cyl r={0.16} h={0.02} pos={[0, 0.71, 0]} color={P.kraft} seg={10} />
      <Cone pos={[0, 0.76, 0]} r={0.1} h={0.08} color={P.kraft} />
      <Cyl r={0.08} h={0.015} pos={[0, 0.79, 0]} color={P.snow} seg={10} />
      {/* sake flask in the left hand */}
      <Cyl r={0.045} h={0.12} pos={[0.17, 0.3, 0.07]} color={P.cream} seg={8} />
      <Cyl r={0.015} h={0.04} pos={[0.17, 0.38, 0.07]} color={P.cream} seg={6} />
      {/* candle in a dish on the stone */}
      <Cyl r={0.04} h={0.015} pos={[-0.17, 0.16, 0.12]} color={P.clay} seg={8} />
      <Cyl r={0.015} h={0.06} pos={[-0.17, 0.2, 0.12]} color={P.flame} lit={2.6} seg={6} />
      <Collide x={x} z={z} r={0.28} />
    </group>
  )
}

/** A letter that missed the slot and a lost tangerine mitten, half in the snow behind the pillar box. */
function LostLetter() {
  const { x, z, rotY } = LAYOUT.vignettes.lostLetter
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} scale={1.8}>
      {/* envelope, tilted against a little drift so it never lies flat on the ground */}
      <Ball pos={[0, 0.02, -0.1]} s={[0.2, 0.06, 0.12]} color={P.snow} />
      <group position={[0, 0.07, 0]} rotation={[-0.32, 0.25, 0.04]}>
        <Box size={[0.24, 0.008, 0.16]} pos={[0, 0, 0]} color={P.kraft} kind="paper" />
        <Box size={[0.24, 0.006, 0.05]} pos={[0, 0.006, -0.055]} rot={[0.02, 0, 0]} color={P.beige} kind="paper" />
        <Cyl r={0.018} h={0.012} pos={[0, 0.01, -0.03]} color={P.clay} seg={8} />
        <Box size={[0.04, 0.006, 0.03]} pos={[0.085, 0.008, 0.045]} color={P.tangerine} kind="paper" />
      </group>
      {/* mitten: palm, thumb and a cream cuff */}
      <group position={[0.24, 0.03, 0.14]} rotation={[0.15, 0.9, 0.12]}>
        <Box size={[0.11, 0.04, 0.14]} pos={[0, 0, 0]} color={P.tangerine} />
        <Box size={[0.04, 0.035, 0.06]} pos={[0.07, 0, 0.0]} rot={[0, 0.5, 0]} color={P.tangerine} />
        <Box size={[0.12, 0.05, 0.04]} pos={[0, 0.003, -0.08]} color={P.cream} />
      </group>
    </group>
  )
}

/** Three mice round a cotton-reel table under the bench, with a teapot, thimble cups and a tiny candle. */
function TeaParty() {
  const b = LAYOUT.hallwayBenches[LAYOUT.vignettes.teaParty.bench]
  if (!b) return null
  const mice: Array<{ a: number; c: string }> = [
    { a: 0.6, c: P.stoneShade },
    { a: 2.7, c: P.cocoa },
    { a: 4.6, c: P.stone },
  ]
  return (
    <group position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]} scale={1.6}>
      {/* cotton-reel table with a cloth */}
      <Cyl r={0.05} h={0.09} pos={[0, 0.045, 0]} color={P.wood} seg={10} />
      <Cyl r={0.075} h={0.012} pos={[0, 0.096, 0]} color={P.cream} seg={12} kind="paper" />
      <Ball pos={[0.02, 0.125, -0.01]} s={[0.025, 0.02, 0.025]} color={P.clayLight} />
      <Cyl r={0.005} h={0.03} pos={[0.045, 0.125, -0.01]} rot={[0, 0, -0.9]} color={P.clayLight} seg={4} />
      <Cyl r={0.008} h={0.025} pos={[-0.035, 0.115, 0.02]} color={P.warmLight} lit={2.6} seg={5} />
      {mice.map(({ a, c }, i) => {
        const mx = Math.cos(a) * 0.13
        const mz = Math.sin(a) * 0.13
        const face = Math.atan2(-mx, -mz)
        return (
          <group key={i} position={[mx, 0, mz]} rotation={[0, face, 0]}>
            <Ball pos={[0, 0.04, -0.01]} s={[0.032, 0.035, 0.045]} color={c} />
            <Ball pos={[0, 0.075, 0.025]} s={0.022} color={c} />
            <Ball pos={[-0.016, 0.095, 0.02]} s={0.011} color={P.pink} />
            <Ball pos={[0.016, 0.095, 0.02]} s={0.011} color={P.pink} />
            <Cyl r={0.004} h={0.08} pos={[0, 0.02, -0.07]} rot={[1.2, 0, 0]} color={P.pink} seg={4} />
            {/* a thimble cup held up */}
            <Cyl r={0.009} h={0.012} pos={[0.02, 0.07, 0.045]} color={P.beige} seg={6} />
          </group>
        )
      })}
    </group>
  )
}

/** A snowy winter owl perched on the north ledge of the west bridge pier, quietly turning its head. */
function WinterOwl() {
  const { x, y, z, rotY } = LAYOUT.vignettes.winterOwl
  const headRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const h = headRef.current
    if (!h) return
    const calm = motion.reduced ? 0.2 : 1
    // Slow, attentive head scan
    const t = clock.elapsedTime * 0.45
    h.rotation.y = Math.sin(t) * Math.sin(t * 0.37) * 0.55 * calm
  })

  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]} scale={1.15}>
      {/* talons gripping the stone ledge */}
      <Box size={[0.04, 0.02, 0.07]} pos={[-0.045, 0.01, 0.02]} color={P.woodDark} />
      <Box size={[0.04, 0.02, 0.07]} pos={[0.045, 0.01, 0.02]} color={P.woodDark} />
      {/* plump snowy body, pale belly, speckled wings and short tail */}
      <Ball pos={[0, 0.14, 0]} s={[0.11, 0.14, 0.1]} color={P.snow} />
      <Ball pos={[0, 0.13, 0.045]} s={[0.075, 0.105, 0.065]} color={P.beige} />
      <Ball pos={[-0.095, 0.14, -0.01]} s={[0.04, 0.11, 0.08]} color={P.stoneShade} rot={[0.1, 0, 0.15]} />
      <Ball pos={[0.095, 0.14, -0.01]} s={[0.04, 0.11, 0.08]} color={P.stoneShade} rot={[0.1, 0, -0.15]} />
      <Cone pos={[0, 0.06, -0.09]} r={0.045} h={0.12} color={P.stoneShade} rot={[-2.2, 0, 0]} />
      {/* head with ear tufts, beak and glowing amber eyes */}
      <group ref={headRef} userData={RIGID} position={[0, 0.28, 0.01]}>
        <Ball pos={[0, 0, 0]} s={[0.09, 0.08, 0.085]} color={P.snow} />
        <Cone pos={[-0.055, 0.075, -0.01]} r={0.024} h={0.06} color={P.stoneShade} rot={[0, 0, 0.25]} />
        <Cone pos={[0.055, 0.075, -0.01]} r={0.024} h={0.06} color={P.stoneShade} rot={[0, 0, -0.25]} />
        <Cone pos={[0, -0.01, 0.09]} r={0.022} h={0.045} color={P.clayDeep} rot={[Math.PI / 2 + 0.2, 0, 0]} />
        <Ball pos={[-0.036, 0.015, 0.072]} s={0.022} color={P.stoneShade} />
        <Ball pos={[0.036, 0.015, 0.072]} s={0.022} color={P.stoneShade} />
        <Ball pos={[-0.036, 0.015, 0.086]} s={0.013} color={P.goldLight} lit={1.9} />
        <Ball pos={[0.036, 0.015, 0.086]} s={0.013} color={P.goldLight} lit={1.9} />
      </group>
    </group>
  )
}

/** Two steaming ceramic teacups and a clay teapot set on a warm back windowsill of a chalet. */
function WindowTeacups() {
  const { x, y, z, rotY } = LAYOUT.vignettes.windowTeacups
  const steamRefs = useRef<(THREE.Mesh | null)[]>([])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const calm = motion.reduced ? 0.25 : 1
    for (let i = 0; i < 4; i++) {
      const m = steamRefs.current[i]
      if (!m) continue
      const cupX = i < 2 ? -0.18 : 0.02
      const ph = (t * 0.45 * calm + (i % 2) * 0.5 + (i >= 2 ? 0.25 : 0)) % 1
      m.position.set(cupX + Math.sin(t * 1.6 + i * 2.1) * 0.02, 0.14 + ph * 0.22, 0.11)
      const s = 0.018 + Math.sin(ph * Math.PI) * 0.022
      m.scale.set(s, s * 1.15, s)
    }
  })

  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]}>
      {/* small warm-lit back window flush with the chalet wall */}
      <Box size={[0.76, 0.62, 0.06]} pos={[0, 0.34, -0.02]} color={P.woodDark} />
      <Box size={[0.62, 0.48, 0.07]} pos={[0, 0.34, -0.01]} color={P.warmLight} lit={1.45} />
      <Box size={[0.04, 0.48, 0.08]} pos={[0, 0.34, 0.0]} color={P.woodDark} />
      <Box size={[0.62, 0.04, 0.08]} pos={[0, 0.34, 0.0]} color={P.woodDark} />
      {/* wooden sill ledge + support brackets */}
      <Box size={[0.84, 0.055, 0.26]} pos={[0, 0, 0.09]} color={P.wood} receive />
      <Box size={[0.06, 0.1, 0.16]} pos={[-0.32, -0.075, 0.05]} color={P.woodDark} />
      <Box size={[0.06, 0.1, 0.16]} pos={[0.32, -0.075, 0.05]} color={P.woodDark} />
      {/* two ceramic teacups with warm tea */}
      <Cyl r={0.048} h={0.075} pos={[-0.18, 0.065, 0.11]} color={P.beige} seg={10} />
      <Cyl r={0.04} h={0.01} pos={[-0.18, 0.1, 0.11]} color={P.teaGreen} seg={8} />
      <Cyl r={0.045} h={0.07} pos={[0.02, 0.063, 0.11]} color={P.sageMist} seg={10} />
      <Cyl r={0.037} h={0.01} pos={[0.02, 0.096, 0.11]} color={P.tangerine} seg={8} />
      {/* tiny clay teapot */}
      <Ball pos={[0.24, 0.09, 0.11]} s={[0.075, 0.065, 0.075]} color={P.clay} />
      <Cyl r={0.032} h={0.02} pos={[0.24, 0.155, 0.11]} color={P.clayDeep} seg={8} />
      <Cyl r={0.012} h={0.07} pos={[0.16, 0.1, 0.11]} rot={[0, 0, 1.0]} color={P.clay} seg={6} />
      {/* rising steam puffs */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            steamRefs.current[i] = el
          }}
          userData={LIVE}
          geometry={SPHERE}
          material={pencil(P.beige)}
          position={[i < 2 ? -0.18 : 0.02, 0.18, 0.11]}
          scale={0.02}
        />
      ))}
    </group>
  )
}

/** A tiny secret snowman tucked behind a chalet, with a tangerine scarf, mini hat and a snow-ball lantern. */
function SecretSnowman() {
  const { x, z, rotY } = LAYOUT.vignettes.secretSnowman
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Ball pos={[0, 0.16, 0]} s={[0.2, 0.18, 0.2]} color={P.snow} />
      <Ball pos={[0, 0.38, 0]} s={[0.145, 0.135, 0.145]} color={P.snow} />
      <Ball pos={[0, 0.56, 0]} s={[0.1, 0.095, 0.1]} color={P.snow} />
      {/* tangerine scarf + dangling end */}
      <Cyl r={0.11} h={0.04} pos={[0, 0.47, 0]} color={P.tangerine} seg={10} kind="paper" />
      <Box size={[0.055, 0.16, 0.025]} pos={[0.07, 0.39, 0.085]} rot={[0.2, 0.1, -0.25]} color={P.tangerine} kind="paper" />
      {/* mini clay hat with a snow cap */}
      <Cyl r={0.125} h={0.02} pos={[0, 0.65, 0]} color={P.clayDeep} seg={10} />
      <Cyl r={0.075} h={0.11} pos={[0, 0.71, 0]} color={P.clayDeep} seg={10} />
      <Cyl r={0.07} h={0.02} pos={[0, 0.77, 0]} color={P.snow} seg={10} />
      {/* face, coal buttons and twig arms */}
      <Cone pos={[0, 0.56, 0.12]} r={0.018} h={0.09} color={P.carrot} rot={[Math.PI / 2, 0, 0]} />
      <Ball pos={[-0.036, 0.59, 0.088]} s={0.014} color={P.iron} />
      <Ball pos={[0.036, 0.59, 0.088]} s={0.014} color={P.iron} />
      <Ball pos={[0, 0.4, 0.135]} s={0.014} color={P.iron} />
      <Ball pos={[0, 0.33, 0.14]} s={0.014} color={P.iron} />
      <Cyl r={0.01} h={0.22} pos={[-0.18, 0.42, 0.02]} rot={[0, 0, 1.05]} color={P.woodDark} seg={5} />
      <Cyl r={0.01} h={0.22} pos={[0.18, 0.42, 0.02]} rot={[0, 0, -1.05]} color={P.woodDark} seg={5} />
      {/* tiny glowing snow-ball lantern beside it */}
      <Ball pos={[0.3, 0.07, 0.12]} s={0.085} color={P.snow} />
      <Ball pos={[0.3, 0.075, 0.185]} s={0.035} color={P.warmLight} lit={2.1} />
      <Collide x={x} z={z} r={0.28} />
    </group>
  )
}

/** A neat pair of wooden geta sandals and a glowing paper andon floor lantern tucked behind the shrine. */
function ShrineGeta() {
  const { x, z, rotY } = LAYOUT.vignettes.shrineGeta
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} scale={1.25}>
      {/* flat stepping stone */}
      <Box size={[0.52, 0.05, 0.42]} pos={[0, 0.025, 0]} color={P.stone} receive />
      {/* pair of wooden geta sandals */}
      {[-0.085, 0.085].map((gx, idx) => (
        <group key={gx} position={[gx, 0.05, idx === 0 ? 0.02 : -0.02]} rotation={[0, idx === 0 ? 0.06 : -0.08, 0]}>
          {/* two wooden stilts (ha) */}
          <Box size={[0.095, 0.045, 0.022]} pos={[0, 0.0225, -0.065]} color={P.woodDark} />
          <Box size={[0.095, 0.045, 0.022]} pos={[0, 0.0225, 0.065]} color={P.woodDark} />
          {/* wooden footbed (dai) */}
          <Box size={[0.105, 0.024, 0.24]} pos={[0, 0.057, 0]} color={P.wood} />
          {/* tangerine V-strap (hanao) */}
          <Box size={[0.018, 0.026, 0.11]} pos={[-0.022, 0.078, 0.02]} rot={[0.1, -0.35, 0]} color={P.tangerine} kind="paper" />
          <Box size={[0.018, 0.026, 0.11]} pos={[0.022, 0.078, 0.02]} rot={[0.1, 0.35, 0]} color={P.tangerine} kind="paper" />
        </group>
      ))}
      {/* small wooden andon floor lantern beside the stone */}
      <group position={[0.34, 0, -0.04]}>
        <Box size={[0.18, 0.03, 0.18]} pos={[0, 0.015, 0]} color={P.woodDark} />
        <Box size={[0.13, 0.24, 0.13]} pos={[0, 0.15, 0]} color={P.tangerine} lit={2.0} />
        {[-0.075, 0.075].flatMap((px) =>
          [-0.075, 0.075].map((pz) => (
            <Box key={`${px}_${pz}`} size={[0.02, 0.28, 0.02]} pos={[px, 0.16, pz]} color={P.woodDark} />
          )),
        )}
        <Box size={[0.2, 0.03, 0.2]} pos={[0, 0.3, 0]} color={P.woodDark} />
        <Box size={[0.17, 0.02, 0.17]} pos={[0, 0.325, 0]} color={P.snow} />
      </group>
    </group>
  )
}

/** Cosy cat bowls and a folded wagasa paper umbrella tucked into an izakaya alley back corner. */
function AlleyCatCorner() {
  const { x, z, rotY } = LAYOUT.vignettes.alleyCatCorner
  return (
    <group position={[x, 0.032, z]} rotation={[0, rotY, 0]} scale={1.2}>
      {/* low wooden slat mat */}
      <Box size={[0.56, 0.03, 0.36]} pos={[0, 0.015, 0]} color={P.woodDark} receive />
      {/* ceramic food bowl and milk bowl */}
      <Cyl r={0.075} h={0.055} pos={[-0.12, 0.058, 0.04]} color={P.clay} seg={10} />
      <Ball pos={[-0.12, 0.082, 0.04]} s={[0.052, 0.025, 0.052]} color={P.fur} />
      <Cyl r={0.07} h={0.05} pos={[0.06, 0.055, 0.06]} color={P.sageMist} seg={10} />
      <Cyl r={0.058} h={0.01} pos={[0.06, 0.078, 0.06]} color={P.beige} seg={10} />
      {/* folded tangerine paper umbrella leaning back against the izakaya wall */}
      <group position={[0.26, 0.36, -0.06]} rotation={[-0.28, 0, 0.14]}>
        <Cyl r={0.012} h={0.76} pos={[0, 0, 0]} color={P.wood} seg={6} />
        <Cone pos={[0, 0.08, 0]} r={0.062} h={0.46} color={P.tangerine} rot={[Math.PI, 0, 0]} />
        <Cyl r={0.016} h={0.06} pos={[0, 0.36, 0]} color={P.iron} seg={6} />
        <Cyl r={0.018} h={0.05} pos={[0, -0.36, 0]} color={P.woodDark} seg={6} />
      </group>
      {/* tiny warm lantern jar */}
      <Cyl r={0.042} h={0.09} pos={[-0.24, 0.075, -0.08]} color={P.warmLight} lit={1.9} seg={8} />
      <Cyl r={0.046} h={0.016} pos={[-0.24, 0.125, -0.08]} color={P.iron} seg={8} />
    </group>
  )
}

/** A balanced cairn of stacked river pebbles and a glowing message-in-a-bottle on the east bridge pier ledge. */
function RiverBottle() {
  const { x, y, z, rotY } = LAYOUT.vignettes.riverBottle
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]} scale={1.2}>
      {/* stacked river-pebble cairn */}
      <Ball pos={[-0.14, 0.032, 0]} s={[0.1, 0.034, 0.085]} color={P.stoneShade} />
      <Ball pos={[-0.14, 0.08, 0.005]} s={[0.078, 0.028, 0.07]} color={P.stone} />
      <Ball pos={[-0.135, 0.12, -0.004]} s={[0.056, 0.022, 0.052]} color={P.cobble} />
      <Ball pos={[-0.138, 0.15, 0]} s={[0.036, 0.016, 0.034]} color={P.dustyGreen} />
      {/* message-in-a-bottle resting slightly tilted on a small stone */}
      <Ball pos={[0.08, 0.022, 0.02]} s={[0.055, 0.024, 0.045]} color={P.stoneShade} />
      <group position={[0.14, 0.055, 0.02]} rotation={[0.15, 0.35, 1.32]}>
        <Cyl r={0.042} h={0.16} pos={[0, 0, 0]} color={P.sageMist} seg={10} />
        <Cyl r={0.02} h={0.07} pos={[0, 0.11, 0]} color={P.sageMist} seg={8} />
        <Cyl r={0.017} h={0.032} pos={[0, 0.155, 0]} color={P.wood} seg={8} />
        {/* rolled parchment scroll glowing softly inside */}
        <Cyl r={0.026} h={0.11} pos={[0, 0.005, 0.02]} color={P.beige} lit={1.55} seg={8} />
      </group>
    </group>
  )
}

/** The hidden scenes of one section. The owl and the bottle sit on the river bridge, which no section draws yet. */
export function Vignettes({ bounds }: { bounds?: Bounds }) {
  const has = (p: { x: number; z: number }) => inBounds(bounds, p.x, p.z)
  const tea = LAYOUT.hallwayBenches[V.teaParty.bench]
  return (
    <>
      {has(V.fox) && <Fox />}
      {has(V.snowmanKit) && <SnowmanKit />}
      {has(V.tanuki) && <Tanuki />}
      {has(V.lostLetter) && <LostLetter />}
      {tea && has(tea) && <TeaParty />}
      {has(V.winterOwl) && <WinterOwl />}
      {has(V.windowTeacups) && <WindowTeacups />}
      {has(V.secretSnowman) && <SecretSnowman />}
      {has(V.shrineGeta) && <ShrineGeta />}
      {has(V.alleyCatCorner) && <AlleyCatCorner />}
      {has(V.riverBottle) && <RiverBottle />}
    </>
  )
}
