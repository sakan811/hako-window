import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { CylinderGeometry, Matrix4, MeshBasicMaterial, PlaneGeometry, type InstancedMesh, type Intersection, type Mesh, type Raycaster } from 'three'
import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import { glow, lightPoolMaterial, pencil } from '../core/materials'
import { LIVE } from '../core/batches'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { enterSection, rabbit, setHoverSection, useRabbit } from '../core/rabbit'
import { SECTIONS, type SectionDef, type SectionId } from '../core/sections'
import { Box, Cyl } from '../props/parts'
import { StaticBatch } from './StaticBatch'
import { makePoolTexture } from './util'

const CLICK_PX = 6
/** Strength of the light on each district at night. */
const TILE_LIGHT = 0.4
const PICK_MAT = new MeshBasicMaterial({ visible: false })

/**
 * Pick test of a tile's one target mesh: the nearest hit on anything drawn in the tile (its siblings), reported as itself.
 * A tall box would cover the tile behind it, and handlers on the group lose the hover between its board and landmarks.
 */
function pickTile(this: Mesh, raycaster: Raycaster, hits: Intersection[]) {
  const found: Intersection[] = []
  for (const o of this.parent?.children ?? []) if (o !== this) raycaster.intersectObject(o, true, found)
  let near = found[0]
  for (const h of found) if (near && h.distance < near.distance) near = h
  if (near) hits.push({ distance: near.distance, point: near.point, object: this })
}

const TILE_COLOR: Record<SectionDef['tile']['colorKey'], string> = {
  sage: P.sage,
  tangerine: P.tangerine,
  teaGreen: P.teaGreen,
  beige: P.beige,
  clay: P.clay,
}

const PORTAL_GLOW = glow(P.tangerine, 1.3, { always: true })
const PORTAL_HOVER_GLOW = glow(P.warmLight, 2.0, { always: true })

const coneCache = new Map<string, CylinderGeometry>()
function coneGeo(rBot: number, rTop: number, h: number, seg: number): CylinderGeometry {
  const key = `${rBot}:${rTop}:${h}:${seg}`
  let g = coneCache.get(key)
  if (!g) {
    g = new CylinderGeometry(rTop, rBot, h, seg)
    coneCache.set(key, g)
  }
  return g
}

function Spire({
  rBot,
  rTop = 0.14,
  h,
  pos,
  color,
  seg = 8,
}: {
  rBot: number
  rTop?: number
  h: number
  pos: [number, number, number]
  color: string
  seg?: number
}) {
  const geo = useMemo(() => coneGeo(rBot, rTop, h, seg), [rBot, rTop, h, seg])
  return <mesh position={pos} geometry={geo} material={pencil(color)} castShadow />
}

/** Miniature landmark silhouette for each district on the Layer 0 overview plinth. */
function DistrictSilhouette({ id }: { id: SectionId }) {
  switch (id) {
    case 'strasbourg':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Cathedral nave + single spire */}
          <Box size={[6, 4, 8]} pos={[-4, 2, -4]} color={P.clay} />
          <Box size={[2.2, 10, 2.2]} pos={[-4, 5, -6]} color={P.clayDeep} />
          <Spire rBot={1.2} rTop={0.12} h={6.5} pos={[-4, 13.2, -6]} color={P.clayDeep} seg={6} />
          {/* Giant tree + chalet ring */}
          <Spire rBot={2.2} rTop={0.2} h={6.5} pos={[4, 3.25, 3]} color={P.pine} seg={8} />
          <Cyl r={0.5} h={0.6} pos={[4, 6.6, 3]} color={P.goldLight} lit={1.6} seg={6} />
          <Box size={[2.4, 1.8, 2.0]} pos={[0, 0.9, 8]} color={P.cream} />
          <Box size={[2.6, 1.0, 2.2]} pos={[0, 2.2, 8]} color={P.snow} kind="snow" />
        </group>
      )
    case 'nuremberg':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Kaiserburg castle backdrop */}
          <Box size={[10, 4.5, 4]} pos={[4, 2.25, -8]} color={P.stone} />
          <Cyl r={1.6} h={7.5} pos={[8, 3.75, -8]} color={P.stoneShade} seg={8} />
          <Spire rBot={1.9} rTop={0.2} h={3.2} pos={[8, 9.1, -8]} color={P.clay} seg={8} />
          {/* Frauenkirche stepped gable */}
          <Box size={[6.5, 5, 4]} pos={[-4, 2.5, -5]} color={P.cream} />
          <Box size={[3.6, 2.5, 3.5]} pos={[-4, 6.2, -5]} color={P.clay} />
          {/* Schoener Brunnen gilded spire */}
          <Spire rBot={1.5} rTop={0.2} h={6.5} pos={[0, 3.25, 4]} color={P.gold} seg={8} />
          {/* Striped stall rows */}
          <Box size={[7, 1.6, 2.2]} pos={[-2, 0.8, 10]} color={P.red} />
          <Box size={[7, 1.6, 2.2]} pos={[5, 0.8, 10]} color={P.cream} />
        </group>
      )
    case 'river':
      return (
        <group position={[0, 0.4, 0]}>
          {/* The river (its top 20 mm above the snow slab) */}
          <Box size={[77, 0.04, 6.4]} pos={[0, 0, 9.4]} color={P.water} />
          {/* Tower Bridge */}
          <Box size={[17, 0.4, 1.8]} pos={[-20, 1.4, 9.4]} color={P.wood} />
          <Box size={[8, 0.5, 1.2]} pos={[-20, 5.6, 9.4]} color={P.stoneShade} />
          {[-24, -16].map((x) => (
            <group key={x} position={[x, 0, 9.4]}>
              <Box size={[2.4, 7.2, 2.4]} pos={[0, 3.6, 0]} color={P.stone} />
              <Spire rBot={1.7} rTop={0.12} h={2.8} pos={[0, 8.6, 0]} color={P.roofBlue} seg={4} />
            </group>
          ))}
          {/* Far bank: terrace, Shard, pagoda, Tokyo Tower and Mount Fuji */}
          <Box size={[11, 2.6, 3]} pos={[-31, 1.3, -4]} color={P.clay} />
          <Spire rBot={1.7} rTop={0.12} h={11} pos={[-7, 5.5, -7]} color={P.coolLight} seg={4} />
          {[0, 1, 2].map((i) => (
            <group key={i} position={[8, i * 2.2, -4]}>
              <Box size={[2.8 - i * 0.5, 1.7, 2.8 - i * 0.5]} pos={[0, 0.85, 0]} color={P.cream} />
              <Box size={[4.4 - i * 0.7, 0.5, 4.4 - i * 0.7]} pos={[0, 1.95, 0]} color={P.red} />
            </group>
          ))}
          <Spire rBot={2.4} rTop={0.25} h={12} pos={[20, 6, -6]} color={P.tangerine} seg={4} />
          <Spire rBot={5.5} rTop={1.4} h={6} pos={[32, 3, -5]} color={P.dusk} seg={10} />
          <Spire rBot={2.5} rTop={1.3} h={1.8} pos={[32, 5.2, -5]} color={P.snow} seg={10} />
        </group>
      )
    case 'london':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Elizabeth Tower */}
          <Box size={[2.6, 11.5, 2.6]} pos={[-8, 5.75, -10]} color={P.beige} />
          <Spire rBot={1.8} rTop={0.15} h={4} pos={[-8, 13.5, -10]} color={P.sage} seg={4} />
          {/* London Eye wheel */}
          <Cyl r={6.0} h={1.2} pos={[5, 8.0, -2]} rot={[Math.PI / 2, 0, 0]} color={P.snow} seg={16} />
          {/* Double-decker & pub + chalets */}
          <Box size={[4.5, 2.8, 2.2]} pos={[-2, 1.4, -10]} color={P.red} />
          <Box size={[6.5, 3.0, 4.5]} pos={[-5, 1.5, 9]} color={P.clay} />
          <Box size={[5.5, 1.8, 3.0]} pos={[6, 0.9, 10]} color={P.cream} />
        </group>
      )
    case 'hall':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Central promenade big tree */}
          <Spire rBot={3.0} rTop={0.25} h={9.5} pos={[0, 4.75, -10]} color={P.pine} seg={10} />
          <Cyl r={0.6} h={0.8} pos={[0, 9.8, -10]} color={P.goldLight} lit={1.8} seg={6} />
          {/* Light tree */}
          <Spire rBot={1.6} rTop={0.15} h={6.0} pos={[0, 3.0, 1]} color={P.goldLight} seg={8} />
          {/* Glass Market Hall */}
          <Box size={[9.5, 3.6, 6.0]} pos={[0, 1.8, 11]} color={P.cream} />
          <Cyl r={3.2} h={9.2} pos={[0, 5.0, 11]} rot={[Math.PI / 2, 0, 0]} color={P.coolLight} seg={12} />
        </group>
      )
    case 'tokyo':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Kaminarimon gate */}
          <Box size={[7, 4.0, 1.8]} pos={[-5, 2.0, -9]} color={P.red} />
          <Box size={[8.6, 0.8, 2.4]} pos={[-5, 4.3, -9]} color={P.woodDark} />
          {/* Star flyer */}
          <Cyl r={0.7} h={9.5} pos={[7, 4.75, 1]} color={P.tangerine} seg={8} />
          <Cyl r={3.0} h={0.8} pos={[7, 9.6, 1]} color={P.goldLight} seg={12} />
          {/* Izakaya alley & shrine */}
          <Box size={[6.5, 2.8, 4.2]} pos={[-4, 1.4, 8]} color={P.cream} />
          <Box size={[5.0, 2.2, 3.2]} pos={[5, 1.1, 11]} color={P.clayDeep} />
        </group>
      )
    case 'prague':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Tyn Church twin spires */}
          <Box size={[8, 4.5, 5]} pos={[-5, 2.25, -7]} color={P.cream} />
          <Spire rBot={1.1} rTop={0.12} h={7.5} pos={[-7.5, 8.2, -7]} color={P.stoneShade} seg={6} />
          <Spire rBot={1.1} rTop={0.12} h={7.5} pos={[-2.5, 8.2, -7]} color={P.stoneShade} seg={6} />
          {/* Old Town Hall clock tower */}
          <Box size={[3.2, 10, 3.2]} pos={[6, 5, -6]} color={P.beige} />
          <Spire rBot={2.0} rTop={0.2} h={3.6} pos={[6, 11.8, -6]} color={P.woodDark} seg={4} />
          {/* Spruce tree + monument */}
          <Spire rBot={2.2} rTop={0.2} h={6.8} pos={[5, 3.4, 7]} color={P.pine} seg={8} />
          <Box size={[3.4, 2.6, 3.4]} pos={[-4, 1.3, 6]} color={P.stone} />
        </group>
      )
    case 'vienna':
      return (
        <group position={[0, 0.4, 0]}>
          {/* Neo-Gothic Rathaus */}
          <Box size={[13, 4.5, 5]} pos={[0, 2.25, -8]} color={P.beige} />
          <Box size={[3, 10.5, 3]} pos={[0, 5.25, -8]} color={P.stone} />
          <Spire rBot={1.4} rTop={0.12} h={5} pos={[0, 13, -8]} color={P.sage} seg={6} />
          {/* Riesenrad wheel */}
          <Cyl r={4.8} h={1.0} pos={[8, 6.2, 8]} rot={[Math.PI / 2, 0, 0]} color={P.clayDeep} seg={14} />
          {/* Park tree + huts */}
          <Spire rBot={2.0} rTop={0.2} h={6.2} pos={[-4, 3.1, 6]} color={P.pine} seg={8} />
          <Box size={[2.8, 1.8, 2.2]} pos={[-7, 0.9, -1]} color={P.red} />
          <Box size={[2.8, 1.8, 2.2]} pos={[6, 0.9, -1]} color={P.cream} />
        </group>
      )
    case 'grove':
      return (
        <group position={[0, 0.4, 0]}>
          {/* The great tree on its round plaza, with a star and a ring of presents */}
          <Cyl r={8.4} h={0.3} pos={[0, 0.15, 0]} color={P.stone} seg={24} />
          <Cyl r={1.0} h={2.4} pos={[0, 1.2, 0]} color={P.woodDark} seg={8} />
          <Spire rBot={6.2} rTop={2.4} h={6} pos={[0, 5.2, 0]} color={P.pine} seg={12} />
          <Spire rBot={4.8} rTop={1.4} h={5.5} pos={[0, 9.4, 0]} color={P.pineLight} seg={12} />
          <Spire rBot={3.2} rTop={0.2} h={6.4} pos={[0, 13.8, 0]} color={P.pine} seg={12} />
          <Cyl r={0.9} h={1.2} pos={[0, 17.4, 0]} color={P.goldLight} lit={2} seg={6} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Box key={i} size={[1.3, 1.2, 1.3]} pos={[Math.cos(i * 1.05 + 0.4) * 6.8, 0.9, Math.sin(i * 1.05 + 0.4) * 6.8]} color={i % 2 ? P.clay : P.gold} />
          ))}
          {/* Pine wood on both sides */}
          {[-26, -22, -17.5, 17.5, 22, 26].map((x, i) => (
            <Spire key={x} rBot={1.9} rTop={0.15} h={4.6 + (i % 3) * 1.1} pos={[x, 2.3 + (i % 3) * 0.55, i % 2 ? 6 : -6]} color={i % 2 ? P.pineLight : P.pine} seg={7} />
          ))}
        </group>
      )
  }
}

function DistrictTile({ def }: { def: SectionDef }) {
  const hovered = useRabbit((s) => s.hoverKind === 'section' && s.hover === def.id)
  const ringRef = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const m = ringRef.current
    if (!m) return
    const pulse = motion.reduced ? 1 : 1 + Math.sin(clock.elapsedTime * 2.2 + def.tile.x * 0.1) * 0.03
    const k = hovered ? 1.05 : pulse
    // the ring lies in its own xy plane (the mesh is turned flat)
    m.scale.set(k, k, 1)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (rabbit.phase !== 'steady' || rabbit.section || e.delta > CLICK_PX) return
    e.stopPropagation()
    setHoverSection('')
    document.body.style.cursor = ''
    enterSection(def.id)
  }
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (rabbit.section || e.nativeEvent.pointerType === 'touch') return
    e.stopPropagation()
    setHoverSection(def.id)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    setHoverSection('')
    document.body.style.cursor = ''
  }

  return (
    <group position={[def.tile.x, 0, def.tile.z]}>
      <group userData={LIVE}>
      {/* Raised wooden rim + pastel district board (top at 0.34) */}
      <Box size={[def.tile.w + 0.8, 0.24, def.tile.d + 0.8]} pos={[0, 0.12, 0]} color={hovered ? P.goldLight : P.woodDark} />
      <Box size={[def.tile.w, 0.34, def.tile.d]} pos={[0, 0.17, 0]} color={hovered ? P.goldLight : TILE_COLOR[def.tile.colorKey]} lit={hovered ? 1.3 : undefined} receive />
      {/* Subtle snow dusting slab sitting cleanly above the board (0.36..0.40, no z-fight) */}
      <Box size={[def.tile.w * 0.92, 0.04, def.tile.d * 0.92]} pos={[0, 0.38, 0]} color={P.snow} kind="snow" receive />
      {/* Glowing portal disc */}
      <mesh ref={ringRef} position={[0, 0.43, def.tile.d / 2 - 4]} rotation={[-Math.PI / 2, 0, 0]} material={hovered ? PORTAL_HOVER_GLOW : PORTAL_GLOW}>
        <ringGeometry args={[1.6, 2.15, 32]} />
      </mesh>
      </group>
      {/* District miniature silhouette */}
      <DistrictSilhouette id={def.id} />
      {/* Invisible target for the whole tile */}
      <mesh material={PICK_MAT} raycast={pickTile} onClick={onClick} onPointerOver={onOver} onPointerOut={onOut} />
    </group>
  )
}

/** After dark every district lies in its own soft pool of lamplight, so that the nine can be told apart at a glance. */
function TileLights() {
  const mesh = useRef<InstancedMesh<PlaneGeometry, MeshBasicMaterial>>(null)
  const { geometry, material } = useMemo(() => {
    const geometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    return { geometry, material: lightPoolMaterial(makePoolTexture(), P.warmLight, TILE_LIGHT) }
  }, [])
  useLayoutEffect(() => {
    // 10 cm over the snow of the tiles
    const m = new Matrix4()
    SECTIONS.forEach(({ tile }, i) => mesh.current?.setMatrixAt(i, m.makeScale(tile.w * 1.15, 1, tile.d * 1.15).setPosition(tile.x, 0.5, tile.z)))
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true
    return () => {
      material.map?.dispose()
      material.dispose()
      geometry.dispose()
    }
  }, [geometry, material])
  useFrame(() => {
    const m = mesh.current
    if (!m) return
    m.material.opacity = TILE_LIGHT * day.lamp
    m.visible = day.lamp > 0.01
  })
  // clicks go to the tiles below
  return <instancedMesh ref={mesh} args={[geometry, material, SECTIONS.length]} frustumCulled={false} raycast={() => null} renderOrder={1} userData={{ noNormalPass: true }} />
}

/**
 * Lightweight Layer 0 overview hub displayed inside the glass DisplayCase before entering any district.
 * None of the heavy district chunks or NPC meshes are mounted while viewing this hub.
 */
export function OverviewHub() {
  const D = LAYOUT.diorama
  const w = D.maxX - D.minX
  const d = D.maxZ - D.minZ
  const cx = (D.minX + D.maxX) / 2
  const cz = (D.minZ + D.maxZ) / 2

  return (
    <group name="overview-hub">
      {/* Base snowy ground sheet inside the case */}
      <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} material={pencil(P.snow, { kind: 'snow' })} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* Painted river ribbon aligned to DisplayCase cutaway */}
      <Box size={[w - 2, 0.06, LAYOUT.river.width]} pos={[cx, 0.03, LAYOUT.river.z]} color={P.water} />
      <Box size={[6, 0.08, 180]} pos={[0, 0.04, 8]} color={P.path} receive />
      {/* Clickable district tiles */}
      <StaticBatch whole>
        {SECTIONS.map((def) => (
          <DistrictTile key={def.id} def={def} />
        ))}
      </StaticBatch>
      <TileLights />
    </group>
  )
}
