import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { pencil } from '../core/materials'
import { useWorld } from '../core/store'
import { CASE_ZOOM_FULL, CASE_ZOOM_SHOW } from './displayCaseShared'

// The whole map is a model on a wooden plinth under a glass vitrine, standing on a table in a dim gallery.
// The night sky (fx/Sky.tsx) only draws where the case's backdrop wrote stencil 1, so outside the glass is the room.

const D = LAYOUT.diorama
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
const BAR = 0.22
const TABLE_MARGIN = 7
const TABLE_TH = 0.9
const FLOOR_Y = D.tableY - 20
/** label width (4:1); it sits centred between the rim and the skirting */
const LABEL_W = 14
const LABEL_Y = (D.rimH + D.tableY + 0.7) / 2

type Face = 'px' | 'nx' | 'pz' | 'nz' | 'top'
const FACES: Array<{ face: Face; pos: [number, number, number]; rot: [number, number, number]; size: [number, number] }> = [
  { face: 'px', pos: [CX + GX, GY, CZ], rot: [0, Math.PI / 2, 0], size: [DEP + T, GH] },
  { face: 'nx', pos: [CX - GX, GY, CZ], rot: [0, -Math.PI / 2, 0], size: [DEP + T, GH] },
  { face: 'pz', pos: [CX, GY, CZ + GZ], rot: [0, 0, 0], size: [W + T, GH] },
  { face: 'nz', pos: [CX, GY, CZ - GZ], rot: [0, Math.PI, 0], size: [W + T, GH] },
  { face: 'top', pos: [CX, D.glassTop, CZ], rot: [-Math.PI / 2, 0, 0], size: [W + T, DEP + T] },
]

/** Frame bars of the vitrine: corner posts and top edges, each tagged with the two faces it joins. */
const EDGES: Array<{ faces: [Face, Face]; pos: [number, number, number]; size: [number, number, number] }> = [
  ...([
    ['px', 'pz', 1, 1],
    ['px', 'nz', 1, -1],
    ['nx', 'pz', -1, 1],
    ['nx', 'nz', -1, -1],
  ] as const).map(([a, b, sx, sz]) => ({
    faces: [a, b] as [Face, Face],
    pos: [CX + sx * GX, GY, CZ + sz * GZ] as [number, number, number],
    size: [BAR, GH, BAR] as [number, number, number],
  })),
  { faces: ['top', 'px'], pos: [CX + GX, D.glassTop, CZ], size: [BAR, BAR, DEP + T] },
  { faces: ['top', 'nx'], pos: [CX - GX, D.glassTop, CZ], size: [BAR, BAR, DEP + T] },
  { faces: ['top', 'pz'], pos: [CX, D.glassTop, CZ + GZ], size: [W + T, BAR, BAR] },
  { faces: ['top', 'nz'], pos: [CX, D.glassTop, CZ - GZ], size: [W + T, BAR, BAR] },
]

/** Soft glare for the panes: faint all over, two diagonal sheen bands and brighter edges. */
function glareTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fillRect(0, 0, 256, 256)
    const band = (x0: number, w: number, a: number) => {
      const g = ctx.createLinearGradient(x0, 0, x0 + w, w * 0.6)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, `rgba(255,255,255,${a})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 256, 256)
    }
    band(40, 70, 0.55)
    band(120, 26, 0.45)
    const edge = ctx.createLinearGradient(0, 0, 0, 256)
    edge.addColorStop(0, 'rgba(255,255,255,0.5)')
    edge.addColorStop(0.04, 'rgba(255,255,255,0)')
    edge.addColorStop(0.96, 'rgba(255,255,255,0)')
    edge.addColorStop(1, 'rgba(255,255,255,0.5)')
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Museum label on the front of the plinth. */
function labelTexture() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 512
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.fillStyle = P.beige
    ctx.fillRect(0, 0, 2048, 512)
    ctx.strokeStyle = P.woodDark
    ctx.lineWidth = 8
    ctx.strokeRect(28, 28, 1992, 456)
    ctx.fillStyle = P.woodDark
    ctx.textAlign = 'center'
    ctx.font = '600 128px serif'
    ctx.fillText('冬の市  Fuyu no Ichi', 1024, 200)
    ctx.font = 'italic 68px serif'
    ctx.fillText('A winter market by the river: London and Tokyo', 1024, 316)
    ctx.font = '52px serif'
    ctx.fillText('Hakoniwa collection  ·  scale 1 : 100  ·  coloured pencil on card', 1024, 420)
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
  const alpha = useRef<Record<Face, number>>({ px: 1, nx: 1, pz: 1, nz: 1, top: 1 })

  const res = useMemo(() => {
    const glare = glareTexture()
    const label = labelTexture()
    const pool = poolTexture()
    const poolMat = (opacity: number) =>
      new THREE.MeshBasicMaterial({
        map: pool,
        color: P.warmLight,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    const paneMats = Object.fromEntries(
      FACES.map(({ face }) => [
        face,
        new THREE.MeshBasicMaterial({
          color: P.sageMist,
          map: glare,
          transparent: true,
          opacity: face === 'top' ? 0.1 : 0.16,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
      ]),
    ) as Record<Face, THREE.MeshBasicMaterial>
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
    const labelMat = new THREE.MeshBasicMaterial({ map: label, color: P.cream })
    return {
      glare,
      label,
      pool,
      tablePoolMat: poolMat(0.16),
      floorPoolMat: poolMat(0.12),
      paneMats,
      backdropMat,
      labelMat,
      backdropGeo: new THREE.BoxGeometry(W + T, D.glassTop, DEP + T),
      paneGeos: FACES.map((f) => new THREE.PlaneGeometry(f.size[0], f.size[1])),
      edgeGeos: EDGES.map((e) => new THREE.BoxGeometry(...e.size)),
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
      res.backdropMat.dispose()
      res.labelMat.dispose()
      res.backdropGeo.dispose()
      for (const g of res.paneGeos) g.dispose()
      for (const g of res.edgeGeos) g.dispose()
    },
    [res],
  )

  useFrame(({ camera }) => {
    const a = alpha.current
    if (camera instanceof THREE.OrthographicCamera) {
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
    } else {
      // street-level PoV is inside the case: every pane is a far pane
      a.px = a.nx = a.pz = a.nz = a.top = 1
    }
    for (const { face } of FACES) {
      const m = paneRefs.current[face]
      if (!m) continue
      m.visible = a[face] > 0.01
      ;(m.material as THREE.MeshBasicMaterial).opacity = (face === 'top' ? 0.1 : 0.16) * a[face]
    }
    EDGES.forEach((e, i) => {
      const m = edgeRefs.current[i]
      if (m) m.visible = Math.max(a[e.faces[0]], a[e.faces[1]]) > 0.5
    })
  })

  const plinthH = D.rimH - D.tableY
  const outerW = W + T * 2
  const outerD = DEP + T * 2
  const tableW = outerW + TABLE_MARGIN * 2
  const tableD = outerD + TABLE_MARGIN * 2
  const legH = D.tableY - TABLE_TH - FLOOR_Y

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

      {/* plinth: four rim boards from the table up past the base board, a solid core under the river bed */}
      <mesh position={[CX, (D.tableY + -1) / 2, CZ]} material={pencil(P.woodDark)} receiveShadow>
        <boxGeometry args={[W, -1 - D.tableY, DEP]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`x${s}`} position={[CX + s * (W / 2 + T / 2), D.tableY + plinthH / 2, CZ]} material={pencil(P.woodDark)} castShadow receiveShadow>
          <boxGeometry args={[T, plinthH, outerD]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`z${s}`} position={[CX, D.tableY + plinthH / 2, CZ + s * (DEP / 2 + T / 2)]} material={pencil(P.woodDark)} castShadow receiveShadow>
          <boxGeometry args={[W, plinthH, T]} />
        </mesh>
      ))}
      {/* cap moulding the glass stands in, and a skirting band on the table */}
      {[1, -1].map((s) => (
        <group key={`m${s}`}>
          <mesh position={[CX + s * (W / 2 + T / 2), D.rimH + 0.06, CZ]} material={pencil(P.wood)}>
            <boxGeometry args={[T + 0.2, 0.12, outerD + 0.2]} />
          </mesh>
          <mesh position={[CX, D.rimH + 0.06, CZ + s * (DEP / 2 + T / 2)]} material={pencil(P.wood)}>
            <boxGeometry args={[outerW + 0.2, 0.12, T + 0.2]} />
          </mesh>
        </group>
      ))}
      <mesh position={[CX, D.tableY + 0.35, CZ]} material={pencil(P.wood)} receiveShadow>
        <boxGeometry args={[outerW + 0.3, 0.7, outerD + 0.3]} />
      </mesh>

      {/* brass-framed museum labels on all four sides of the plinth, since the camera orbits freely */}
      {(
        [
          [CX, CZ + DEP / 2 + T, 0],
          [CX + W / 2 + T, CZ, Math.PI / 2],
          [CX, CZ - DEP / 2 - T, Math.PI],
          [CX - W / 2 - T, CZ, -Math.PI / 2],
        ] as const
      ).map(([lx, lz, ry]) => (
        <group key={ry} position={[lx, LABEL_Y, lz]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0, 0.04]} material={pencil(P.gold)}>
            <boxGeometry args={[LABEL_W + 0.5, LABEL_W / 4 + 0.4, 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.09]} material={res.labelMat}>
            <planeGeometry args={[LABEL_W, LABEL_W / 4]} />
          </mesh>
        </group>
      ))}

      {/* glass panes and frame */}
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
        <planeGeometry args={[700, 700]} />
      </mesh>
    </group>
  )
}
