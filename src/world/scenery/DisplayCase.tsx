import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { StaticBatch } from './StaticBatch'
import { P } from '../core/palette'
import { day } from '../core/daycycle'
import { LAYOUT } from '../core/layout'
import { ACTIVE_MAP } from '../core/mapConfig'
import { lightPoolMaterial, pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { CASE_ZOOM_FULL, CASE_ZOOM_SHOW } from './displayCaseShared'

// The whole map is a model on a wooden plinth under a glass vitrine, standing on a table in a dim gallery.
// The night sky (fx/Sky.tsx) only draws where the case's backdrop wrote stencil 1, so outside the glass is the room.

const D = ACTIVE_MAP.diorama
/** thickness of the rim boards round the base board */
const T = 0.6
const W = D.maxX - D.minX
const DEP = D.maxZ - D.minZ
const CX = (D.minX + D.maxX) / 2
const CZ = (D.minZ + D.maxZ) / 2
/** glass sits in the middle of the rim boards */
const GX = W / 2 + T / 2
const GZ = DEP / 2 + T / 2
const GH = D.glassTop - D.rimH
const GY = (D.glassTop + D.rimH) / 2
const BAR = 0.14
const TABLE_MARGIN = 7
const TABLE_TH = 0.9
const FLOOR_Y = D.tableY - 20
/** label dimensions (4:1); it sits centred between the rim and the skirting */
const LABEL_W = 14
const LABEL_H = LABEL_W / 4
const LABEL_Y = (D.rimH + D.tableY + 0.7) / 2
/** River cutaway window z-span on the east and west plinth edges (between far bank and south embankment). */
const RIV_Z0 = LAYOUT.river.z - LAYOUT.river.width / 2 + 0.1
const RIV_Z1 = LAYOUT.river.z + LAYOUT.river.width / 2 - 0.1
const RIV_LEN = RIV_Z1 - RIV_Z0
const RIV_CZ = (RIV_Z0 + RIV_Z1) / 2
const RIV_CUT_BOTTOM = -2.6
const WATER_Y = -0.45

/** Soil cross-section bands on the outer plinth face, in the strip between the label plates and the cap moulding (top to bottom). */
const STRATA: Array<{ color: string; kind?: 'snow' | 'foliage'; h: number }> = [
  { color: P.snow, kind: 'snow', h: 0.1 },
  { color: P.grassDark, kind: 'foliage', h: 0.09 },
  { color: P.pathDark, h: 0.11 },
  { color: P.clay, h: 0.1 },
  { color: P.stoneShade, h: 0.09 },
]
const STRATA_TOP = D.rimH - 0.12
/** outer rim faces: [axis, centre, length]; east/west split around the river cutaway window */
const STRATA_RUNS: Array<{ axis: 'x' | 'z'; side: 1 | -1; c: number; len: number }> = [
  { axis: 'z', side: 1, c: CX, len: W },
  { axis: 'z', side: -1, c: CX, len: W },
  ...([1, -1] as const).flatMap((side) => [
    { axis: 'x' as const, side, c: (D.minZ - T + RIV_Z0) / 2, len: RIV_Z0 - (D.minZ - T) },
    { axis: 'x' as const, side, c: (RIV_Z1 + D.maxZ + T) / 2, len: D.maxZ + T - RIV_Z1 },
  ]),
]

type Face = 'px' | 'nx' | 'pz' | 'nz' | 'top'
const FACES: Array<{ face: Face; pos: [number, number, number]; rot: [number, number, number]; size: [number, number] }> = [
  { face: 'px', pos: [CX + GX, GY, CZ], rot: [0, Math.PI / 2, 0], size: [DEP + T, GH] },
  { face: 'nx', pos: [CX - GX, GY, CZ], rot: [0, -Math.PI / 2, 0], size: [DEP + T, GH] },
  { face: 'pz', pos: [CX, GY, CZ + GZ], rot: [0, 0, 0], size: [W + T, GH] },
  { face: 'nz', pos: [CX, GY, CZ - GZ], rot: [0, Math.PI, 0], size: [W + T, GH] },
  { face: 'top', pos: [CX, D.glassTop, CZ], rot: [-Math.PI / 2, 0, 0], size: [W + T, DEP + T] },
]

const CORNERS: Array<{ faces: [Face, Face]; sx: 1 | -1; sz: 1 | -1 }> = [
  { faces: ['px', 'pz'], sx: 1, sz: 1 },
  { faces: ['px', 'nz'], sx: 1, sz: -1 },
  { faces: ['nx', 'pz'], sx: -1, sz: 1 },
  { faces: ['nx', 'nz'], sx: -1, sz: -1 },
]

/** Frame bars of the vitrine: corner posts and top edges, each tagged with the two faces it joins. */
const EDGES: Array<{ faces: [Face, Face]; pos: [number, number, number]; size: [number, number, number] }> = [
  ...CORNERS.map(({ faces, sx, sz }) => ({
    faces,
    pos: [CX + sx * GX, GY, CZ + sz * GZ] as [number, number, number],
    size: [BAR, GH, BAR] as [number, number, number],
  })),
  { faces: ['top', 'px'], pos: [CX + GX, D.glassTop, CZ], size: [BAR, BAR, DEP + T] },
  { faces: ['top', 'nx'], pos: [CX - GX, D.glassTop, CZ], size: [BAR, BAR, DEP + T] },
  { faces: ['top', 'pz'], pos: [CX, D.glassTop, CZ + GZ], size: [W + T, BAR, BAR] },
  { faces: ['top', 'nz'], pos: [CX, D.glassTop, CZ - GZ], size: [W + T, BAR, BAR] },
]

/** Embedded pebbles & bedrock accents along the river cross-section cut edges. */
const CUT_PEBBLES: Array<{ dz: number; y: number; w: number; h: number; color: string }> = [
  { dz: -3.1, y: -1.16, w: 0.42, h: 0.16, color: P.cobble },
  { dz: -1.8, y: -1.24, w: 0.54, h: 0.18, color: P.stone },
  { dz: -0.4, y: -1.14, w: 0.36, h: 0.15, color: P.cobble },
  { dz: 1.1, y: -1.22, w: 0.48, h: 0.18, color: P.stoneShade },
  { dz: 2.5, y: -1.15, w: 0.4, h: 0.16, color: P.cobble },
  { dz: -2.4, y: -2.26, w: 0.9, h: 0.22, color: P.stone },
  { dz: 0.6, y: -2.32, w: 1.1, h: 0.24, color: P.cobble },
  { dz: 2.7, y: -2.22, w: 0.78, h: 0.2, color: P.stone },
]

/** Soft glare for the panes: faint all over, two diagonal sheen bands and crisp bevelled edges. */
function glareTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.32)'
    ctx.fillRect(0, 0, 256, 256)
    const band = (x0: number, w: number, a: number) => {
      const g = ctx.createLinearGradient(x0, 0, x0 + w, w * 0.6)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, `rgba(255,255,255,${a})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 256, 256)
    }
    band(40, 70, 0.5)
    band(120, 26, 0.42)
    const vEdge = ctx.createLinearGradient(0, 0, 0, 256)
    vEdge.addColorStop(0, 'rgba(255,255,255,0.55)')
    vEdge.addColorStop(0.035, 'rgba(255,255,255,0)')
    vEdge.addColorStop(0.965, 'rgba(255,255,255,0)')
    vEdge.addColorStop(1, 'rgba(255,255,255,0.55)')
    ctx.fillStyle = vEdge
    ctx.fillRect(0, 0, 256, 256)
    const hEdge = ctx.createLinearGradient(0, 0, 256, 0)
    hEdge.addColorStop(0, 'rgba(255,255,255,0.5)')
    hEdge.addColorStop(0.03, 'rgba(255,255,255,0)')
    hEdge.addColorStop(0.97, 'rgba(255,255,255,0)')
    hEdge.addColorStop(1, 'rgba(255,255,255,0.5)')
    ctx.fillStyle = hEdge
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Engraved brushed-brass museum plaque texture on the plinth sides. */
function labelTexture(title: string, subtitle: string) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    // Warm brushed-brass plate gradient in Pastel Comfort tones
    const bg = ctx.createLinearGradient(0, 0, 1024, 256)
    bg.addColorStop(0, P.goldLight)
    bg.addColorStop(0.32, P.beige)
    bg.addColorStop(0.68, P.goldLight)
    bg.addColorStop(1, P.kraft)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 256)

    // Subtle horizontal brushed-metal grain
    ctx.fillStyle = P.woodDark
    for (let y = 2; y < 256; y += 4) {
      ctx.globalAlpha = (y % 8 === 2 ? 0.035 : 0.018)
      ctx.fillRect(0, y, 1024, 1)
    }
    ctx.globalAlpha = 1

    // Soft bevel sheen along the top and left inner edges
    ctx.strokeStyle = P.beige
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, 1004, 236)

    // Double-line engraved border with corner notches
    ctx.strokeStyle = P.woodDark
    ctx.lineWidth = 4
    ctx.strokeRect(18, 18, 988, 220)
    ctx.lineWidth = 1.5
    ctx.strokeRect(28, 28, 968, 200)

    // Tiny corner diamond flourishes inside the inner border
    ctx.fillStyle = P.woodDark
    for (const [cx, cy] of [
      [42, 42],
      [982, 42],
      [42, 214],
      [982, 214],
    ] as const) {
      ctx.beginPath()
      ctx.moveTo(cx, cy - 5)
      ctx.lineTo(cx + 5, cy)
      ctx.lineTo(cx, cy + 5)
      ctx.lineTo(cx - 5, cy)
      ctx.closePath()
      ctx.fill()
    }

    // Engraved debossed text helper (pale catch-light offset + dark engraved fill)
    const engrave = (text: string, x: number, y: number, font: string, fill: string = P.woodDark) => {
      ctx.font = font
      ctx.textAlign = 'center'
      ctx.fillStyle = P.beige
      ctx.fillText(text, x + 1.5, y + 1.5)
      ctx.fillStyle = fill
      ctx.fillText(text, x, y)
    }

    engrave(title, 512, 96, '600 62px serif', P.woodDark)

    // Engraved divider rule with central diamond
    ctx.strokeStyle = P.clayDeep
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(220, 118)
    ctx.lineTo(494, 118)
    ctx.moveTo(530, 118)
    ctx.lineTo(804, 118)
    ctx.stroke()
    ctx.fillStyle = P.clayDeep
    ctx.beginPath()
    ctx.moveTo(512, 112)
    ctx.lineTo(518, 118)
    ctx.lineTo(512, 124)
    ctx.lineTo(506, 118)
    ctx.closePath()
    ctx.fill()

    engrave(subtitle, 512, 160, 'italic 32px serif', P.woodDark)
    engrave('HAKO WINDOW COLLECTION   ·   SCALE 1 : 100   ·   COLOURED PENCIL ON CARD', 512, 206, '600 20px serif', P.clayDeep)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Soft round pool of light, for the gallery spot on the table and the floor. */
function poolTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.55, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const BACKDROP_VERT = /* glsl */ `
varying float vY;
void main() {
  vY = (modelMatrix * vec4(position, 1.0)).y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const BACKDROP_FRAG = /* glsl */ `
uniform vec3 uLow;
uniform vec3 uHigh;
uniform float uY0;
uniform float uY1;
varying float vY;
void main() {
  float t = clamp((vY - uY0) / (uY1 - uY0), 0.0, 1.0);
  gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(0.0, 0.8, t)), 1.0);
  #include <colorspace_fragment>
}`

export function DisplayCase() {
  const paneRefs = useRef<Partial<Record<Face, THREE.Mesh>>>({})
  const edgeRefs = useRef<Array<THREE.Mesh | null>>([])
  const topBracketRefs = useRef<Array<THREE.Group | null>>([])
  const bevelRefs = useRef<Partial<Record<Exclude<Face, 'top'>, THREE.Group>>>({})
  const alpha = useRef<Record<Face, number>>({ px: 1, nx: 1, pz: 1, nz: 1, top: 1 })

  const res = useMemo(() => {
    const glare = glareTexture()
    const label = labelTexture(ACTIVE_MAP.plinthTitle, ACTIVE_MAP.plinthSubtitle)
    const pool = poolTexture()
    const poolMat = (opacity: number) =>
      lightPoolMaterial(pool, P.warmLight, opacity, { fog: false })
    const paneMats = Object.fromEntries(
      FACES.map(({ face }) => [
        face,
        new THREE.MeshBasicMaterial({
          color: P.sageMist,
          map: glare,
          transparent: true,
          opacity: face === 'top' ? 0.05 : 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
          // flat panes: drawing back and front apart gains nothing
          forceSinglePass: true,
          fog: false,
        }),
      ]),
    ) as Record<Face, THREE.MeshBasicMaterial>
    const bevelMats = Object.fromEntries(
      (['px', 'nx', 'pz', 'nz'] as const).map((face) => [
        face,
        new THREE.MeshBasicMaterial({
          color: P.beige,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          // flat panes: drawing back and front apart gains nothing
          forceSinglePass: true,
          fog: false,
        }),
      ]),
    ) as Record<Exclude<Face, 'top'>, THREE.MeshBasicMaterial>
    // translucent poured-resin water cut face & flush cutaway glass for the river cross-section
    const waterCutMat = new THREE.MeshBasicMaterial({
      color: P.water,
      transparent: true,
      opacity: 0.86,
      fog: false,
    })
    const cutGlassMat = new THREE.MeshBasicMaterial({
      color: P.sageMist,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
          // flat panes: drawing back and front apart gains nothing
          forceSinglePass: true,
      fog: false,
    })
    // inside of the case: a painted night gradient that is drawn first and marks stencil 1 for the sky
    const backdropMat = new THREE.ShaderMaterial({
      uniforms: {
        uLow: { value: new THREE.Color(P.night) },
        uHigh: { value: new THREE.Color(P.nightDeep) },
        uY0: { value: 0 },
        uY1: { value: D.glassTop },
      },
      vertexShader: BACKDROP_VERT,
      fragmentShader: BACKDROP_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilZPass: THREE.ReplaceStencilOp,
    })
    const labelMat = new THREE.MeshBasicMaterial({ map: label, color: P.white })
    return {
      glare,
      label,
      pool,
      tablePoolMat: poolMat(0.16),
      floorPoolMat: poolMat(0.12),
      paneMats,
      bevelMats,
      waterCutMat,
      cutGlassMat,
      backdropMat,
      labelMat,
      backdropGeo: new THREE.BoxGeometry(W + T, D.glassTop, DEP + T),
      paneGeos: FACES.map((f) => new THREE.PlaneGeometry(f.size[0], f.size[1])),
      edgeGeos: EDGES.map((e) => new THREE.BoxGeometry(...e.size)),
      rivetGeo: new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10),
      rivetSlotGeo: new THREE.BoxGeometry(0.09, 0.02, 0.015),
    }
  }, [])

  useEffect(
    () => () => {
      res.glare.dispose()
      res.label.dispose()
      res.pool.dispose()
      res.tablePoolMat.dispose()
      res.floorPoolMat.dispose()
      for (const m of Object.values(res.paneMats)) m.dispose()
      for (const m of Object.values(res.bevelMats)) m.dispose()
      res.waterCutMat.dispose()
      res.cutGlassMat.dispose()
      res.backdropMat.dispose()
      res.labelMat.dispose()
      res.backdropGeo.dispose()
      for (const g of res.paneGeos) g.dispose()
      for (const g of res.edgeGeos) g.dispose()
      res.rivetGeo.dispose()
      res.rivetSlotGeo.dispose()
    },
    [res],
  )

  useFrame(({ camera }) => {
    res.backdropMat.uniforms.uLow!.value.copy(day.skyLow)
    res.backdropMat.uniforms.uHigh!.value.copy(day.skyHigh)
    const a = alpha.current
    // camera-side panes only appear once zoomed out far enough to see the whole case
    const out = THREE.MathUtils.smoothstep(CASE_ZOOM_SHOW - camera.zoom, 0, CASE_ZOOM_SHOW - CASE_ZOOM_FULL)
    const yaw = useWorld.getState().camYaw
    // horizontal direction from the scene to the camera (CameraRig orbits the (+1, +1) offset by yaw)
    const ox = Math.cos(yaw) + Math.sin(yaw)
    const oz = -Math.sin(yaw) + Math.cos(yaw)
    a.px = ox > 0 ? out : 1
    a.nx = ox < 0 ? out : 1
    a.pz = oz > 0 ? out : 1
    a.nz = oz < 0 ? out : 1
    a.top = out
    for (const { face } of FACES) {
      const m = paneRefs.current[face]
      if (!m) continue
      m.visible = a[face] > 0.01
      ;(m.material as THREE.MeshBasicMaterial).opacity = (face === 'top' ? 0.05 : 0.08) * a[face]
    }
    for (const face of ['px', 'nx', 'pz', 'nz'] as const) {
      const g = bevelRefs.current[face]
      if (!g) continue
      g.visible = a[face] > 0.01
      const first = g.children[0]
      if (first instanceof THREE.Mesh) {
        ;(first.material as THREE.MeshBasicMaterial).opacity = 0.13 * a[face]
      }
    }
    EDGES.forEach((e, i) => {
      const m = edgeRefs.current[i]
      if (m) m.visible = Math.max(a[e.faces[0]], a[e.faces[1]]) > 0.5
    })
    CORNERS.forEach((c, i) => {
      const g = topBracketRefs.current[i]
      if (g) g.visible = Math.max(a[c.faces[0]], a[c.faces[1]]) > 0.5
    })
  })

  const plinthH = D.rimH - D.tableY
  const outerW = W + T * 2
  const outerD = DEP + T * 2
  const tableW = outerW + TABLE_MARGIN * 2
  const tableD = outerD + TABLE_MARGIN * 2
  const legH = D.tableY - TABLE_TH - FLOOR_Y

  // East/west rim boards split cleanly around the river cross-section cutaway window
  const northRimZ0 = D.minZ - T
  const northRimLen = RIV_Z0 - northRimZ0
  const northRimCZ = (northRimZ0 + RIV_Z0) / 2
  const southRimZ1 = D.maxZ + T
  const southRimLen = southRimZ1 - RIV_Z1
  const southRimCZ = (RIV_Z1 + southRimZ1) / 2
  const belowRivH = RIV_CUT_BOTTOM - D.tableY
  const belowRivCY = D.tableY + belowRivH / 2
  const cutGlassH = D.rimH - RIV_CUT_BOTTOM - 0.06
  const cutGlassCY = (RIV_CUT_BOTTOM + 0.04 + D.rimH - 0.02) / 2

  return (
    <group>
      {/* sky-coloured inside of the case; also the stencil mask for fx/Sky, so its group sorts before Sky's (-10) */}
      <group renderOrder={-30}>
        <mesh
          geometry={res.backdropGeo}
          material={res.backdropMat}
          position={[CX, D.glassTop / 2, CZ]}
          frustumCulled={false}
          userData={{ noNormalPass: true }}
        />
      </group>

      <StaticBatch whole>
      {/* plinth: solid core under the river bed, north/south rim boards, and east/west rim boards framed around the river cutaway */}
      <mesh position={[CX, (D.tableY + -1) / 2, CZ]} material={pencil(P.woodDark)} receiveShadow>
        <boxGeometry args={[W, -1 - D.tableY, DEP]} />
      </mesh>
      {[1, -1].map((s) => (
        <group key={`x${s}`}>
          {/* north & south full-height rim sections */}
          <mesh position={[CX + s * (W / 2 + T / 2), D.tableY + plinthH / 2, northRimCZ]} material={pencil(P.wood)} castShadow receiveShadow>
            <boxGeometry args={[T, plinthH, northRimLen]} />
          </mesh>
          <mesh position={[CX + s * (W / 2 + T / 2), D.tableY + plinthH / 2, southRimCZ]} material={pencil(P.wood)} castShadow receiveShadow>
            <boxGeometry args={[T, plinthH, southRimLen]} />
          </mesh>
          {/* solid wooden plinth below the river cross-section cutaway */}
          <mesh position={[CX + s * (W / 2 + T / 2), belowRivCY, RIV_CZ]} material={pencil(P.wood)} castShadow receiveShadow>
            <boxGeometry args={[T, belowRivH, RIV_LEN]} />
          </mesh>

          {/* handmade diorama river cross-section: stratified bedrock, clay, riverbed silt, pebbles & poured-resin water */}
          <group>
            {/* bedrock stratum */}
            <mesh position={[CX + s * (W / 2 + 0.22), -2.275, RIV_CZ]} material={pencil(P.stoneShade)}>
              <boxGeometry args={[0.4, 0.63, RIV_LEN - 0.04]} />
            </mesh>
            {/* clay / subsoil stratum */}
            <mesh position={[CX + s * (W / 2 + 0.21), -1.655, RIV_CZ]} material={pencil(P.clay)}>
              <boxGeometry args={[0.38, 0.59, RIV_LEN - 0.04]} />
            </mesh>
            {/* riverbed silt stratum */}
            <mesh position={[CX + s * (W / 2 + 0.22), -1.18, RIV_CZ]} material={pencil(P.pathDark)}>
              <boxGeometry args={[0.4, 0.34, RIV_LEN - 0.04]} />
            </mesh>
            {/* embedded river pebbles & bedrock stones proud of the cut face */}
            {CUT_PEBBLES.map((p, idx) => (
              <mesh key={idx} position={[CX + s * (W / 2 + 0.45), p.y, RIV_CZ + p.dz]} material={pencil(p.color)}>
                <boxGeometry args={[0.04, p.h, p.w]} />
              </mesh>
            ))}
            {/* poured-resin river water cross-section */}
            <mesh position={[CX + s * (W / 2 + 0.22), (-1.0 + WATER_Y) / 2, RIV_CZ]} material={res.waterCutMat}>
              <boxGeometry args={[0.4, WATER_Y - -1.0 - 0.02, RIV_LEN - 0.04]} />
            </mesh>
            {/* crisp waterline meniscus highlight */}
            <mesh position={[CX + s * (W / 2 + 0.42), WATER_Y + 0.02, RIV_CZ]} material={pencil(P.waterLight)}>
              <boxGeometry args={[0.08, 0.06, RIV_LEN - 0.06]} />
            </mesh>
            {/* recessed wooden sill & vertical jambs framing the cutaway */}
            <mesh position={[CX + s * (W / 2 + 0.5), RIV_CUT_BOTTOM - 0.02, RIV_CZ]} material={pencil(P.wood)}>
              <boxGeometry args={[0.26, 0.06, RIV_LEN + 0.08]} />
            </mesh>
            {[RIV_Z0, RIV_Z1].map((jz) => (
              <mesh key={jz} position={[CX + s * (W / 2 + 0.46), (RIV_CUT_BOTTOM + D.rimH - 0.16) / 2, jz]} material={pencil(P.wood)}>
                <boxGeometry args={[0.24, D.rimH - 0.16 - RIV_CUT_BOTTOM, 0.08]} />
              </mesh>
            ))}
            {/* flush glass pane closing the river cross-section */}
            <mesh
              position={[CX + s * (W / 2 + T - 0.04), cutGlassCY, RIV_CZ]}
              rotation={[0, (s * Math.PI) / 2, 0]}
              material={res.cutGlassMat}
              renderOrder={4}
              userData={{ noNormalPass: true }}
            >
              <planeGeometry args={[RIV_LEN - 0.1, cutGlassH]} />
            </mesh>
          </group>
        </group>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`z${s}`} position={[CX, D.tableY + plinthH / 2, CZ + s * (DEP / 2 + T / 2)]} material={pencil(P.wood)} castShadow receiveShadow>
          <boxGeometry args={[W, plinthH, T]} />
        </mesh>
      ))}

      {/* stepped cap moulding the glass stands in (x and z rails butt cleanly without corner overlap), plus lower bevel lip */}
      {[1, -1].map((s) => (
        <group key={`m${s}`}>
          <mesh position={[CX + s * (W / 2 + T / 2), D.rimH + 0.06, CZ]} material={pencil(P.wood)}>
            <boxGeometry args={[T + 0.24, 0.12, outerD + 0.24]} />
          </mesh>
          <mesh position={[CX, D.rimH + 0.06, CZ + s * (DEP / 2 + T / 2)]} material={pencil(P.wood)}>
            <boxGeometry args={[W - 0.24, 0.12, T + 0.24]} />
          </mesh>
          {/* lower wooden bevel trim under the cap */}
          <mesh position={[CX + s * (W / 2 + T + 0.05), D.rimH - 0.08, CZ]} material={pencil(P.floorWood)}>
            <boxGeometry args={[0.1, 0.12, outerD + 0.2]} />
          </mesh>
          <mesh position={[CX, D.rimH - 0.08, CZ + s * (DEP / 2 + T + 0.05)]} material={pencil(P.floorWood)}>
            <boxGeometry args={[outerW, 0.12, 0.1]} />
          </mesh>
        </group>
      ))}

      {/* stepped 3-tier base skirting on the table (bottom foot, main skirting, upper bevel collar) */}
      <mesh position={[CX, D.tableY + 0.12, CZ]} material={pencil(P.woodDark)} receiveShadow>
        <boxGeometry args={[outerW + 0.56, 0.24, outerD + 0.56]} />
      </mesh>
      <mesh position={[CX, D.tableY + 0.47, CZ]} material={pencil(P.wood)} receiveShadow>
        <boxGeometry args={[outerW + 0.3, 0.46, outerD + 0.3]} />
      </mesh>
      <mesh position={[CX, D.tableY + 0.77, CZ]} material={pencil(P.floorWood)} receiveShadow>
        <boxGeometry args={[outerW + 0.16, 0.14, outerD + 0.16]} />
      </mesh>

      {/* subtle brass corner guards along the plinth corners */}
      {CORNERS.map(({ sx, sz }) => (
        <mesh
          key={`pg${sx}${sz}`}
          position={[CX + sx * (W / 2 + T + 0.01), (D.rimH - 0.16 + D.tableY + 0.86) / 2, CZ + sz * (DEP / 2 + T + 0.01)]}
          material={pencil(P.gold)}
        >
          <boxGeometry args={[0.16, D.rimH - 0.18 - (D.tableY + 0.88), 0.16]} />
        </mesh>
      ))}

      {/* soil cross-section on the plinth edge: snowy turf, loam, clay and stone bands (thin strips, 12 mm proud of the rim face) */}
      {STRATA_RUNS.map((run, ri) =>
        STRATA.map((b, bi) => {
          const y = STRATA_TOP - STRATA.slice(0, bi).reduce((a, q) => a + q.h, 0) - b.h / 2
          const out = (run.axis === 'z' ? DEP / 2 : W / 2) + T + 0.018
          const pos: [number, number, number] =
            run.axis === 'z' ? [run.c, y, CZ + run.side * out] : [CX + run.side * out, y, run.c]
          const size: [number, number, number] = run.axis === 'z' ? [run.len, b.h, 0.03] : [0.03, b.h, run.len]
          return (
            <mesh key={`st${ri}${bi}`} position={pos} material={pencil(b.color, { kind: b.kind })}>
              <boxGeometry args={size} />
            </mesh>
          )
        }),
      )}

      {/* engraved brass plaques on all four sides of the plinth, since the camera orbits freely */}
      {(
        [
          [CX, CZ + DEP / 2 + T, 0],
          [CX + W / 2 + T, CZ, Math.PI / 2],
          [CX, CZ - DEP / 2 - T, Math.PI],
          [CX - W / 2 - T, CZ, -Math.PI / 2],
        ] as const
      ).map(([lx, lz, ry]) => (
        <group key={ry} position={[lx, LABEL_Y, lz]} rotation={[0, ry, 0]}>
          {/* dark wood mounting block */}
          <mesh position={[0, 0, 0.03]} material={pencil(P.cocoa)}>
            <boxGeometry args={[LABEL_W + 0.84, LABEL_H + 0.74, 0.06]} />
          </mesh>
          {/* beveled outer brass frame */}
          <mesh position={[0, 0, 0.09]} material={pencil(P.gold)}>
            <boxGeometry args={[LABEL_W + 0.56, LABEL_H + 0.46, 0.06]} />
          </mesh>
          {/* inner stepped brass lip */}
          <mesh position={[0, 0, 0.135]} material={pencil(P.goldLight)}>
            <boxGeometry args={[LABEL_W + 0.24, LABEL_H + 0.18, 0.03]} />
          </mesh>
          {/* engraved brushed-brass plate (20 mm clear of the inner lip) */}
          <mesh position={[0, 0, 0.17]} material={res.labelMat}>
            <planeGeometry args={[LABEL_W, LABEL_H]} />
          </mesh>
          {/* four corner brass rivets with subtle screw slots */}
          {[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([rx, rySign]) => (
            <group key={`${rx}${rySign}`} position={[rx * (LABEL_W / 2 + 0.18), rySign * (LABEL_H / 2 + 0.14), 0]}>
              <mesh position={[0, 0, 0.155]} rotation={[Math.PI / 2, 0, 0]} geometry={res.rivetGeo} material={pencil(P.goldLight)} />
              <mesh position={[0, 0, 0.195]} geometry={res.rivetSlotGeo} material={pencil(P.woodDark)} />
            </group>
          ))}
        </group>
      ))}

      </StaticBatch>

      {/* glass panes, subtle edge bevel reflection strips, frame bars and brass corner brackets */}
      {FACES.map((f, i) => (
        <mesh
          key={f.face}
          ref={(m) => {
            if (m) paneRefs.current[f.face] = m
            else delete paneRefs.current[f.face]
          }}
          geometry={res.paneGeos[i]}
          material={res.paneMats[f.face]}
          position={f.pos}
          rotation={f.rot}
          renderOrder={5}
          userData={{ noNormalPass: true }}
        />
      ))}
      {FACES.filter((f): f is typeof f & { face: Exclude<Face, 'top'> } => f.face !== 'top').map((f) => {
        const inset = 0.03
        const pos: [number, number, number] = [
          f.face === 'px' ? f.pos[0] - inset : f.face === 'nx' ? f.pos[0] + inset : f.pos[0],
          f.pos[1],
          f.face === 'pz' ? f.pos[2] - inset : f.face === 'nz' ? f.pos[2] + inset : f.pos[2],
        ]
        const [fw, fh] = f.size
        return (
          <group
            key={`bevel-${f.face}`}
            ref={(g) => {
              if (g) bevelRefs.current[f.face] = g
              else delete bevelRefs.current[f.face]
            }}
            position={pos}
            rotation={f.rot}
          >
            {/* subtle vertical corner reflection bevels */}
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (fw / 2 - 0.34), 0, 0]}
                material={res.bevelMats[f.face]}
                renderOrder={6}
                userData={{ noNormalPass: true }}
              >
                <planeGeometry args={[0.16, fh - 1.0]} />
              </mesh>
            ))}
            {/* subtle top-edge reflection bevel */}
            <mesh
              position={[0, fh / 2 - 0.28, 0]}
              material={res.bevelMats[f.face]}
              renderOrder={6}
              userData={{ noNormalPass: true }}
            >
              <planeGeometry args={[fw - 1.1, 0.12]} />
            </mesh>
          </group>
        )
      })}
      {EDGES.map((e, i) => (
        <mesh
          key={i}
          ref={(m) => {
            edgeRefs.current[i] = m
          }}
          geometry={res.edgeGeos[i]}
          material={pencil(P.woodDark)}
          position={e.pos}
        />
      ))}
      {/* brass vitrine corner brackets: base shoes on the cap moulding and top joinery caps */}
      {CORNERS.map(({ sx, sz }, i) => (
        <group key={`vb${sx}${sz}`}>
          {/* base brass shoe seated on top of the cap moulding */}
          <mesh position={[CX + sx * GX, D.rimH + 0.27, CZ + sz * GZ]} material={pencil(P.gold)}>
            <boxGeometry args={[BAR + 0.1, 0.3, BAR + 0.1]} />
          </mesh>
          {/* top brass corner bracket (hides whenever its vertical corner post hides) */}
          <group
            ref={(g) => {
              topBracketRefs.current[i] = g
            }}
            position={[CX + sx * GX, D.glassTop, CZ + sz * GZ]}
          >
            <mesh material={pencil(P.gold)}>
              <boxGeometry args={[BAR + 0.1, BAR + 0.1, BAR + 0.1]} />
            </mesh>
            <mesh position={[0, -0.26, 0]} material={pencil(P.gold)}>
              <boxGeometry args={[BAR + 0.06, 0.22, BAR + 0.06]} />
            </mesh>
            <mesh position={[-sx * 0.26, 0, 0]} material={pencil(P.gold)}>
              <boxGeometry args={[0.22, BAR + 0.06, BAR + 0.06]} />
            </mesh>
            <mesh position={[0, 0, -sz * 0.26]} material={pencil(P.gold)}>
              <boxGeometry args={[BAR + 0.06, BAR + 0.06, 0.22]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* warm gallery spotlight pooling on the table and the floor (>= 10 mm above each surface) */}
      <mesh position={[CX, D.tableY + 0.02, CZ]} rotation={[-Math.PI / 2, 0, 0]} material={res.tablePoolMat} userData={{ noNormalPass: true }}>
        <planeGeometry args={[tableW * 1.1, tableD * 1.1]} />
      </mesh>
      <mesh position={[CX, FLOOR_Y + 0.02, CZ]} rotation={[-Math.PI / 2, 0, 0]} material={res.floorPoolMat} userData={{ noNormalPass: true }}>
        <planeGeometry args={[tableW * 1.9, tableD * 1.9]} />
      </mesh>

      {/* gallery table and floor */}
      <mesh position={[CX, D.tableY - TABLE_TH / 2, CZ]} material={pencil(P.floorWood)} receiveShadow>
        <boxGeometry args={[tableW, TABLE_TH, tableD]} />
      </mesh>
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx = 0, sz = 0]) => (
        <mesh
          key={`${sx}${sz}`}
          position={[CX + sx * (tableW / 2 - 2), FLOOR_Y + legH / 2, CZ + sz * (tableD / 2 - 2)]}
          material={pencil(P.wood)}
        >
          <boxGeometry args={[1.6, legH, 1.6]} />
        </mesh>
      ))}
      <mesh position={[CX, FLOOR_Y, CZ]} rotation={[-Math.PI / 2, 0, 0]} material={pencil(P.galleryFloor)} receiveShadow>
        <planeGeometry args={[1100, 1100]} />
      </mesh>
    </group>
  )
}
