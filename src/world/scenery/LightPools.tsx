import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { quality } from '../core/quality'
import { P } from '../core/palette'
import { bermY } from './util'

interface PoolDef {
  x: number
  z: number
  r: number
  color: string
  strength: number
  phase: number
}

function makePoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.45)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(canvas)
}

/**
 * Soft additive ground light pools under lamps, lanterns, stalls and festive trees.
 * Gives the night market warm-vs-cool contrast without extra real pointLights.
 */
export function LightPools() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const lastLamp = useRef(-1)

  const { pools, baseColors, geometry, texture } = useMemo(() => {
    const list: PoolDef[] = []
    const add = (x: number, z: number, r: number, color: string, strength: number) => {
      list.push({ x, z, r, color, strength, phase: (x * 0.73 + z * 1.19) % 6.283 })
    }

    for (const l of LAYOUT.riversideLamps) add(l.x, l.z, 3.0, P.warmLight, 0.22)
    for (const l of LAYOUT.hallwayLamps) add(l.x, l.z, 3.2, P.warmLight, 0.24)
    for (const l of LAYOUT.streetLamps) add(l.x, l.z, 3.0, P.warmLight, 0.22)
    for (const l of LAYOUT.pathLanterns) add(l.x, l.z, 2.1, P.warmLight, 0.22)
    for (const l of LAYOUT.stoneLanterns) add(l.x, l.z, 2.3, P.warmLight, 0.2)

    for (const s of LAYOUT.marketStalls) {
      add(s.x + Math.sin(s.rotY) * 1.5, s.z + Math.cos(s.rotY) * 1.5, 2.4, P.warmLight, 0.18)
    }
    for (const y of LAYOUT.yatai) {
      add(y.x + Math.sin(y.rotY) * 1.4, y.z + Math.cos(y.rotY) * 1.4, 2.3, P.ember, 0.19)
    }
    for (const iz of LAYOUT.izakayas) {
      add(iz.x + Math.sin(iz.rotY) * 1.6, iz.z + Math.cos(iz.rotY) * 1.6, 2.6, P.ember, 0.2)
    }

    // Strasbourg: lamps, the stalls round the giant tree, the tree itself, the oven cart and the cathedral forecourt
    for (const l of LAYOUT.strasbourg.lamps) add(l.x, l.z, 3.0, P.warmLight, 0.22)
    for (const s of LAYOUT.strasbourg.stalls) add(s.x + Math.sin(s.rotY) * 1.5, s.z + Math.cos(s.rotY) * 1.5, 2.4, P.warmLight, 0.18)
    add(LAYOUT.strasbourg.tree.x, LAYOUT.strasbourg.tree.z, 7.5, P.goldLight, 0.24)
    add(LAYOUT.strasbourg.ovenCart.x, LAYOUT.strasbourg.ovenCart.z + 1.8, 2.6, P.ember, 0.2)
    add(LAYOUT.strasbourg.cathedral.x, LAYOUT.strasbourg.cathedral.z + 6.2, 4.2, P.warmLight, 0.2)
    add(LAYOUT.strasbourg.crib.x, LAYOUT.strasbourg.crib.z + 1.6, 2.4, P.goldLight, 0.22)

    // Nuremberg: lamps, the striped stalls, the fountain, the church front, the castle foot and the grill
    for (const l of LAYOUT.nuremberg.lamps) add(l.x, l.z, 3.0, P.warmLight, 0.22)
    for (const s of LAYOUT.nuremberg.stalls) add(s.x + Math.sin(s.rotY) * 1.5, s.z + Math.cos(s.rotY) * 1.5, 2.4, P.warmLight, 0.18)
    add(LAYOUT.nuremberg.fountain.x, LAYOUT.nuremberg.fountain.z, 5.0, P.goldLight, 0.24)
    add(LAYOUT.nuremberg.frauenkirche.x, LAYOUT.nuremberg.frauenkirche.z + 8.2, 4.4, P.warmLight, 0.2)
    add(LAYOUT.nuremberg.kaiserburg.x, LAYOUT.nuremberg.kaiserburg.z + 5.2, 4.2, P.warmLight, 0.18)
    add(LAYOUT.nuremberg.grill.x, LAYOUT.nuremberg.grill.z + 1.8, 2.6, P.ember, 0.2)

    // South: the boulevard and street lamps, Prague's lamps, stalls, tree, monument, church and the Old Town Hall front
    for (const l of LAYOUT.south.lamps) add(l.x, l.z, 3.0, P.warmLight, 0.2)
    for (const l of LAYOUT.prague.lamps) add(l.x, l.z, 3.0, P.warmLight, 0.22)
    for (const s of LAYOUT.prague.stalls) add(s.x + Math.sin(s.rotY) * 1.5, s.z + Math.cos(s.rotY) * 1.5, 2.4, P.warmLight, 0.18)
    add(LAYOUT.prague.tree.x, LAYOUT.prague.tree.z, 5.0, P.goldLight, 0.24)
    add(LAYOUT.prague.hus.x, LAYOUT.prague.hus.z, 4.4, P.warmLight, 0.2)
    add(LAYOUT.prague.tynChurch.x, LAYOUT.prague.tynChurch.z + 5.6, 4.2, P.warmLight, 0.2)
    add(LAYOUT.prague.townHall.x - 2.5, LAYOUT.prague.townHall.z + 6.4, 4.2, P.warmLight, 0.2)
    add(LAYOUT.prague.crib.x + 1.6, LAYOUT.prague.crib.z, 2.4, P.goldLight, 0.22)

    // Vienna: lamps, the huts, the park tree, the Rathaus front, the skating trail, the choir stage, the carousel, the crib and the wheel
    for (const l of LAYOUT.vienna.lamps) add(l.x, l.z, 3.0, P.warmLight, 0.22)
    for (const s of LAYOUT.vienna.stalls) add(s.x + Math.sin(s.rotY) * 1.5, s.z + Math.cos(s.rotY) * 1.5, 2.4, P.warmLight, 0.18)
    add(LAYOUT.vienna.tree.x, LAYOUT.vienna.tree.z, 4.6, P.goldLight, 0.24)
    add(LAYOUT.vienna.rathaus.x, LAYOUT.vienna.rathaus.z + 6.0, 5.2, P.warmLight, 0.2)
    add(LAYOUT.vienna.rathaus.x - 4.5, LAYOUT.vienna.rathaus.z + 5.6, 3.6, P.warmLight, 0.18)
    add(LAYOUT.vienna.choir.x + 2.6, LAYOUT.vienna.choir.z, 3.0, P.goldLight, 0.22)
    add(LAYOUT.vienna.crib.x + 1.6, LAYOUT.vienna.crib.z, 2.4, P.goldLight, 0.22)
    add(LAYOUT.vienna.carousel.x, LAYOUT.vienna.carousel.z, 3.6, P.warmLight, 0.2)
    add(LAYOUT.vienna.riesenrad.x + 1.4, LAYOUT.vienna.riesenrad.z, 4.2, P.coolLight, 0.16)

    add(LAYOUT.bigTree.x, LAYOUT.bigTree.z, 5.4, P.goldLight, 0.22)
    add(LAYOUT.lightTree.x, LAYOUT.lightTree.z, 4.0, P.goldLight, 0.2)
    add(LAYOUT.cocoaHut.x, LAYOUT.cocoaHut.z + 2.8, 3.0, P.warmLight, 0.24)
    add(LAYOUT.pub.x + 3.2, LAYOUT.pub.z, 3.6, P.warmLight, 0.24)
    add(LAYOUT.shrine.x, LAYOUT.shrine.z + 2.8, 3.8, P.warmLight, 0.22)
    add(LAYOUT.konbini.x, LAYOUT.konbini.z + 2.8, 3.6, P.coolLight, 0.2)
    add(LAYOUT.warmingHut.x, LAYOUT.warmingHut.z + 2.0, 2.8, P.ember, 0.22)

    // corner lawn scenes (props/LawnScenes.tsx, scaled 1.4 about their anchor): a pool under each lantern
    const K = LAYOUT.lawnScenes
    const lawn = (dx: number, dz: number, k: { x: number; z: number }, color: string) =>
      add(k.x + 1.4 * dx, k.z + 1.4 * dz, 3.0, color, 0.3)
    lawn(-1.3, 1.2, K.picnic, P.warmLight)
    lawn(1.6, -0.9, K.picnic, P.warmLight)
    lawn(2.6, 0.8, K.sledges, P.warmLight)
    lawn(-2.0, 0.5, K.jizo, P.warmLight)
    lawn(2.0, 0.5, K.jizo, P.warmLight)
    lawn(-1.9, 1.7, K.jizo, P.ember)
    lawn(-2.6, 0.6, K.teaCorner, P.warmLight)

    const baseColors = list.map((p) => new THREE.Color(p.color).multiplyScalar(p.strength))
    const geometry = new THREE.PlaneGeometry(1, 1)
    geometry.rotateX(-Math.PI / 2)
    const texture = makePoolTexture()

    return { pools: list, baseColors, geometry, texture }
  }, [])

  const col = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const quat = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    pools.forEach((p, i) => {
      // above every ground decal it can overlap (path strips 0.018, snow 0.032, cobbles 0.05, plaza stones 0.08) by >= 10 mm
      pos.set(p.x, 0.09 + bermY(p.x, p.z) + (bermY(p.x, p.z) > 0 ? 0.12 : 0), p.z)
      scale.set(p.r * 2, 1, p.r * 2)
      m.compose(pos, quat, scale)
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, baseColors[i] ?? col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [pools, baseColors, col])

  useEffect(
    () => () => {
      geometry.dispose()
      texture.dispose()
    },
    [geometry, texture],
  )

  const lastUpdate = useRef(0)

  useFrame(({ clock }) => {
    const mesh = meshRef.current
    if (!mesh) return
    const t = clock.elapsedTime
    const lamp = day.lamp
    const lampChanged = Math.abs(lamp - lastLamp.current) >= 0.005
    const calm = motion.reduced || quality.level === 0
    if (calm && !lampChanged) return
    if (!lampChanged && t - lastUpdate.current < 1 / 15) return
    lastUpdate.current = t
    lastLamp.current = lamp
    for (let i = 0; i < pools.length; i++) {
      const p = pools[i]
      const b = baseColors[i]
      if (!p || !b) continue
      const flicker = calm ? 1 : 0.97 + 0.03 * Math.sin(t * 0.8 + p.phase)
      col.copy(b).multiplyScalar(flicker * lamp)
      mesh.setColorAt(i, col)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[geometry, undefined, pools.length]} frustumCulled={false} renderOrder={1}>
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
