import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp01 } from '../core/math'
import { LIVE } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { motion } from '../core/motion'
import { faceted, instanced, rng, spiral, xf } from '../scenery/util'
import { useFlicker } from '../scenery/flicker'
import { Box, Collide, Cyl, ringPoints, starGeometry, useDisposable } from './parts'

// The great tree of the Christmas Grove, ~20 m: the one tree of the market built branch by branch. Every bough is its own drooping
// spray of needles with snow on it, hung with baubles, stars, hearts, bells, canes and bows, candles on the tips and two garlands of
// bulbs wound round it. Local frame: the foot of the tree at the origin. The toy train at its foot is props/TreeTrain.tsx.

const BASE = 2.3 // lowest boughs
const CROWN = LAYOUT.grove.tree.height - 1.6 // the leader ends here; the star stands on it
const R_BASE = 6.1
const LAYERS = 24

/** Outline of the tree: nearly straight, a little full in the lower half. */
function radiusAt(y: number): number {
  const u = clamp01((y - BASE) / (CROWN - BASE))
  return 0.25 + (R_BASE - 0.25) * Math.pow(1 - u, 0.92)
}

/** One bough of length 1 along +x: a flat, drooping spray with its tip turned up, and three side twigs a side. */
function boughGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const needle = (len: number, r: number, x: number, z: number, yaw: number, y: number) => {
    const g = new THREE.ConeGeometry(r, len, 5, 1, false).rotateZ(-Math.PI / 2).translate(len / 2, 0, 0)
    g.scale(1, 0.42, 1).rotateY(yaw).translate(x, y, z)
    parts.push(g)
  }
  needle(1, 0.17, 0, 0, 0, 0)
  for (const s of [-1, 1]) {
    needle(0.5, 0.11, 0.22, 0, s * 0.75, 0)
    needle(0.42, 0.1, 0.45, 0, s * 0.68, 0)
    needle(0.3, 0.08, 0.66, 0, s * 0.6, 0)
  }
  const g = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  // droop, then lift at the tip
  const pos = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    pos.setY(i, pos.getY(i) - 0.34 * x + 0.24 * x * x * x)
  }
  g.computeVertexNormals()
  return faceted(g, 0.03, 41)
}
/** Snow lying along the middle of a bough. */
function boughSnowGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.36, 0.08, 0.14).translate(0.5, 0.05, 0)
  const pos = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    pos.setY(i, pos.getY(i) - 0.34 * x + 0.24 * x * x * x)
  }
  g.computeVertexNormals()
  return g
}

/** A flat heart (gingerbread), hung from its notch. */
function heartGeometry(s: number, depth: number): THREE.BufferGeometry {
  const h = new THREE.Shape()
  h.moveTo(0, -s)
  h.bezierCurveTo(-s * 1.5, s * 0.1, -s * 0.8, s * 1.1, 0, s * 0.45)
  h.bezierCurveTo(s * 0.8, s * 1.1, s * 1.5, s * 0.1, 0, -s)
  return new THREE.ExtrudeGeometry(h, { depth, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -depth / 2)
}

/** Candy cane: a hooked stick, and the red band wound round it. */
function caneGeometries(): { stick: THREE.BufferGeometry; stripe: THREE.BufferGeometry } {
  const pts = [new THREE.Vector3(0, -0.34, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.16, 0)]
  for (let i = 1; i <= 5; i++) {
    const a = Math.PI - (i / 5) * Math.PI * 0.95
    pts.push(new THREE.Vector3(0.1 + Math.cos(a) * 0.1, 0.16 + Math.sin(a) * 0.1, 0))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  const stick = new THREE.TubeGeometry(curve, 14, 0.038, 5)
  const wind = Array.from({ length: 40 }, (_, i) => {
    const t = i / 39
    const c = curve.getPoint(t)
    const a = t * Math.PI * 9
    return new THREE.Vector3(c.x + Math.cos(a) * 0.032, c.y, c.z + Math.sin(a) * 0.032)
  })
  return { stick, stripe: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wind), 40, 0.016, 3) }
}

/** Two loops, two tails and a knot. */
function bowGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.1, 0.035, 4, 8).scale(1.25, 0.8, 1).rotateZ(s * 0.35).translate(s * 0.13, 0.03, 0))
    parts.push(new THREE.BoxGeometry(0.07, 0.3, 0.03).rotateZ(s * 0.35).translate(s * 0.08, -0.17, 0))
  }
  parts.push(new THREE.SphereGeometry(0.05, 6, 4))
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p))
  const g = mergeGeometries(flat)
  parts.forEach((p) => p.dispose())
  return g
}

/** A Herrnhut star: a small core with long spikes on every side. */
function manySpikedStar(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.SphereGeometry(0.3, 8, 6).toNonIndexed()]
  const dirs: THREE.Vector3[] = []
  for (let i = 0; i < 26; i++) {
    const y = 1 - ((i + 0.5) / 26) * 2
    const a = i * Math.PI * (3 - Math.sqrt(5))
    const r = Math.sqrt(1 - y * y)
    dirs.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
  }
  const up = new THREE.Vector3(0, 1, 0)
  for (const [i, d] of dirs.entries()) {
    const len = i % 2 ? 0.75 : 1.05
    const g = new THREE.ConeGeometry(0.12, len, 4).toNonIndexed().translate(0, 0.2 + len / 2, 0)
    parts.push(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)))
  }
  const g = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return g
}

const PINES = [P.pine, P.pine, P.pineLight, P.coatGreen, P.dustyGreen]
const BAUBLES = [P.red, P.gold, P.clay, P.tangerine, P.cream, P.teal, P.goldLight, P.redDeep]
const WRAPS = [P.clay, P.teal, P.gold, P.cream, P.tangerine, P.sage, P.redDeep]
const RAIL_R = LAYOUT.grove.tree.railR
const RAIL_POSTS = 36

function buildBoughs() {
  const r = rng(2412)
  const boughs: THREE.Matrix4[] = []
  const colors: string[] = []
  const snow: THREE.Matrix4[] = []
  /** the hanging point under each bough's tip, with its bearing */
  const tips: { x: number; y: number; z: number; a: number; layer: number }[] = []
  for (let i = 0; i < LAYERS; i++) {
    const u = i / (LAYERS - 1)
    const y = BASE + (CROWN - 0.5 - BASE) * Math.pow(u, 0.94)
    const R = radiusAt(y)
    const n = Math.max(6, Math.round((Math.PI * 2 * R) / (0.72 - 0.2 * u)))
    const twist = i * 0.61
    for (let k = 0; k < n; k++) {
      const a = twist + ((k + (r() - 0.5) * 0.45) / n) * Math.PI * 2
      const tip = R * (0.93 + r() * 0.13)
      const len = Math.max(0.55, Math.min(2.7, R * 0.72))
      const inner = Math.max(0, tip - len)
      const yy = y + (r() - 0.5) * 0.22 + len * 0.1
      // boughs near the crown reach up, the low ones hang
      const rise = -0.12 + u * 0.75 + (r() - 0.5) * 0.14
      const m = new THREE.Matrix4()
        .makeRotationY(-a)
        .setPosition(Math.cos(a) * inner, yy, Math.sin(a) * inner)
        .multiply(xf(0, 0, 0, { rz: rise, sx: len, sy: 0.8 + len * 0.25, sz: Math.max(0.7, len * 0.62) }))
      boughs.push(m)
      colors.push(PINES[Math.floor(r() * PINES.length)] ?? P.pine)
      if (r() < 0.42) snow.push(m)
      const t = new THREE.Vector3(0.94, -0.12, 0).applyMatrix4(m)
      tips.push({ x: t.x, y: t.y, z: t.z, a, layer: i })
    }
  }
  return { boughs, colors, snow, tips }
}

function buildOrnaments(tips: ReturnType<typeof buildBoughs>['tips']) {
  const r = rng(2512)
  const sets = {
    big: [] as THREE.Matrix4[],
    bigC: [] as string[],
    small: [] as THREE.Matrix4[],
    smallC: [] as string[],
    caps: [] as THREE.Matrix4[],
    stars: [] as THREE.Matrix4[],
    hearts: [] as THREE.Matrix4[],
    bells: [] as THREE.Matrix4[],
    canes: [] as THREE.Matrix4[],
    bows: [] as THREE.Matrix4[],
    bowC: [] as string[],
    candles: [] as THREE.Matrix4[],
    flames: [] as THREE.Matrix4[],
  }
  tips.forEach((t, i) => {
    // flat ornaments face outwards; smaller toward the crown
    const s = 1.15 - (t.layer / LAYERS) * 0.4
    const face = Math.PI / 2 - t.a
    const hang = (drop: number, scale = s) => xf(t.x, t.y - drop * scale, t.z, { ry: face + (r() - 0.5) * 0.5, s: scale })
    const col = () => BAUBLES[Math.floor(r() * BAUBLES.length)] ?? P.gold
    const kind = i % 12
    if (kind === 0 || kind === 6) {
      sets.big.push(hang(0.2))
      sets.bigC.push(col())
      sets.caps.push(xf(t.x, t.y + 0.02 * s, t.z, { s }))
    } else if (kind === 2 || kind === 4 || kind === 9) {
      sets.small.push(hang(0.13))
      sets.smallC.push(col())
    } else if (kind === 1) sets.stars.push(hang(0.2))
    else if (kind === 3) sets.hearts.push(hang(0.22))
    else if (kind === 5) sets.bells.push(hang(0.16))
    else if (kind === 7) sets.canes.push(hang(0.14))
    else if (kind === 8) {
      sets.bows.push(hang(0.02))
      sets.bowC.push(r() < 0.6 ? P.red : P.goldLight)
    } else {
      // candles stand on the bough, just behind the tip
      const x = t.x * 0.96
      const z = t.z * 0.96
      sets.candles.push(xf(x, t.y + 0.26, z, { s }))
      sets.flames.push(xf(x, t.y + 0.26 + 0.2 * s, z, { s }))
    }
  })
  return sets
}

function buildPresents() {
  const r = rng(2612)
  const boxes: THREE.Matrix4[] = []
  const colors: string[] = []
  const ribbons: THREE.Matrix4[] = []
  const bows: THREE.Matrix4[] = []
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + (r() - 0.5) * 0.1
    const d = i % 2 ? 4.9 + r() * 0.5 : 3.5 + r() * 0.6
    const w = 0.5 + r() * 0.5
    const h = 0.35 + r() * 0.55
    const dep = 0.45 + r() * 0.45
    const at = new THREE.Matrix4().copy(xf(Math.cos(a) * d, DECK_Y, Math.sin(a) * d, { ry: r() * Math.PI }))
    boxes.push(at.clone().multiply(xf(0, h / 2, 0, { sx: w, sy: h, sz: dep })))
    colors.push(WRAPS[i % WRAPS.length] ?? P.clay)
    ribbons.push(at.clone().multiply(xf(0, h / 2, 0, { sx: w + 0.03, sy: h + 0.03, sz: 0.1 })))
    ribbons.push(at.clone().multiply(xf(0, h / 2, 0, { sx: 0.1, sy: h + 0.04, sz: dep + 0.03 })))
    bows.push(at.clone().multiply(xf(0, h + 0.12, 0, { s: 0.95 })))
  }
  return { boxes, colors, ribbons, bows }
}

/** Top of the round wooden deck the presents and the railway stand on. */
export const DECK_Y = 0.3

/** The great tree with its deck, planter, presents and railing. */
export function GreatTree() {
  const { x, z } = LAYOUT.grove
  const star = useRef<THREE.Group>(null)

  const built = useMemo(() => {
    const { boughs, colors, snow, tips } = buildBoughs()
    const o = buildOrnaments(tips)
    const gifts = buildPresents()
    const cane = caneGeometries()
    const bow = bowGeometry()
    const pt = (list: THREE.Matrix4[], lift: number) => list.map((m) => new THREE.Vector3().setFromMatrixPosition(m).add(new THREE.Vector3(0, lift, 0)))
    // two garlands wound round the tree in opposite directions
    const warm = spiral(620, BASE + 0.2, CROWN - 0.4, 11, radiusAt, 0.1, 7)
    const tang = spiral(300, BASE + 0.9, CROWN - 1.2, 8, radiusAt, 0.12, 9).map((m) => {
      const p = new THREE.Vector3().setFromMatrixPosition(m)
      return xf(p.x, p.y, -p.z)
    })
    const beads = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt(spiral(170, BASE + 0.7, CROWN - 0.6, 8, radiusAt, 0.04, 3), 0)), 680, 0.05, 4, false)
    const w = P.white
    const lit = {
      warm: instanced(new THREE.SphereGeometry(0.085, 6, 4), glow(P.warmLight, 2.8), warm),
      tang: instanced(new THREE.SphereGeometry(0.1, 6, 4), glow(P.tangerine, 2.3), tang),
      flames: instanced(new THREE.ConeGeometry(0.05, 0.17, 5), glow(P.flame, 2.6), o.flames),
    }
    return {
      lit,
      beads,
      still: [
        instanced(boughGeometry(), pencil(w, { kind: 'foliage' }), boughs, colors, true),
        instanced(boughSnowGeometry(), pencil(P.snow, { kind: 'snow' }), snow),
        instanced(new THREE.SphereGeometry(0.2, 10, 8), pencil(w), o.big, o.bigC),
        instanced(new THREE.CylinderGeometry(0.05, 0.06, 0.07, 6), pencil(P.gold), o.caps),
        instanced(new THREE.SphereGeometry(0.13, 8, 6), pencil(w), o.small, o.smallC),
        instanced(starGeometry(0.24, 0.11, 0.05), glow(P.goldLight, 1.25), o.stars),
        instanced(heartGeometry(0.2, 0.06), pencil(P.kraft), o.hearts),
        instanced(heartGeometry(0.12, 0.075), pencil(P.cream), o.hearts),
        instanced(new THREE.CylinderGeometry(0.05, 0.17, 0.26, 8), pencil(P.gold), o.bells),
        instanced(cane.stick, pencil(P.cream), o.canes),
        instanced(cane.stripe, pencil(P.red), o.canes),
        instanced(bow, pencil(w), o.bows, o.bowC),
        instanced(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 6), pencil(P.cream), o.candles),
        instanced(new THREE.BoxGeometry(1, 1, 1), pencil(w), gifts.boxes, gifts.colors, true),
        instanced(new THREE.BoxGeometry(1, 1, 1), pencil(P.goldLight), gifts.ribbons),
        instanced(bow, pencil(P.goldLight), gifts.bows),
        // the railing: posts with snow caps
        instanced(new THREE.BoxGeometry(0.12, 0.72, 0.12), pencil(P.woodDark), ringPoints(RAIL_POSTS, RAIL_R, 0.36).map((p) => xf(p[0], p[1], p[2]))),
        instanced(new THREE.SphereGeometry(0.12, 6, 4), pencil(P.snow, { kind: 'snow' }), ringPoints(RAIL_POSTS, RAIL_R, 0.74).map((p) => xf(p[0], p[1], p[2]))),
      ],
      // dark needles inside, so nothing shows through between the boughs
      core: Array.from({ length: 7 }, (_, i) => {
        const y = BASE - 0.1 + i * 2.25
        const h = Math.min(4.2, CROWN - y)
        return { y: y + h / 2, geo: faceted(new THREE.ConeGeometry(radiusAt(y) * 0.72, h, 12), 0.16, 60 + i) }
      }),
    }
  }, [])
  const starGeo = useDisposable(manySpikedStar, [])
  const railGeo = useDisposable(() => new THREE.TorusGeometry(RAIL_R, 0.045, 5, 72).rotateX(Math.PI / 2), [])

  useFlicker(useMemo(() => [built.lit.warm, built.lit.tang, built.lit.flames], [built]), 0.2, 2.6, WAVE)
  useFrame((_, dt) => {
    if (star.current && !motion.reduced) star.current.rotation.y += Math.min(dt, 0.05) * 0.25
  })

  return (
    <group position={[x, 0, z]}>
      {/* round deck for the presents and the railway, with a snowy rim */}
      <Cyl r={7.2} h={DECK_Y} pos={[0, DECK_Y / 2, 0]} color={P.wood} seg={48} receive />
      <Cyl r={5.75} h={0.03} pos={[0, DECK_Y + 0.015, 0]} color={P.snow} seg={40} receive />
      {/* carved stone planter and the trunk */}
      <Cyl r={2.1} h={0.95} pos={[0, DECK_Y + 0.475, 0]} color={P.stone} seg={12} receive />
      <Cyl r={2.25} h={0.14} pos={[0, DECK_Y + 1.0, 0]} color={P.stoneShade} seg={12} />
      <Cyl r={1.95} h={0.05} pos={[0, DECK_Y + 1.09, 0]} color={P.snow} seg={12} />
      {ringPoints(12, 2.08, DECK_Y + 0.48).map((p, i) => (
        <Box key={i} size={[0.5, 0.42, 0.06]} pos={p} rot={[0, Math.PI / 2 - (i / 12) * Math.PI * 2, 0]} color={i % 2 ? P.sage : P.clayLight} />
      ))}
      <Cyl r={0.55} h={2.6} pos={[0, DECK_Y + 2.1, 0]} color={P.woodDark} seg={10} />
      {built.core.map((c, i) => (
        <mesh key={i} geometry={c.geo} material={pencil(P.coatGreen, { kind: 'foliage' })} position={[0, c.y, 0]} castShadow />
      ))}
      {built.still.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <mesh geometry={built.beads} material={pencil(P.gold)} />
      <primitive object={built.lit.warm} />
      <primitive object={built.lit.tang} />
      <primitive object={built.lit.flames} />
      {/* leader and the many-pointed star */}
      <Cyl r={0.07} h={1.2} pos={[0, CROWN + 0.1, 0]} color={P.gold} seg={6} />
      <group ref={star} position={[0, CROWN + 1.35, 0]}>
        <mesh geometry={starGeo} material={glow(P.goldLight, 2.2)} userData={LIVE} />
      </group>
      {[0.32, 0.6].map((y) => (
        <mesh key={y} geometry={railGeo} material={pencil(P.wood)} position={[0, y, 0]} castShadow />
      ))}
      <Collide x={x} z={z} r={RAIL_R + 0.15} />
    </group>
  )
}

const WAVE = { maxAmp: 0.14, wave: { amp: 0.24, speed: 0.8, k: 0.5 } }
