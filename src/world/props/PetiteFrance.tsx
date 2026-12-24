import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT, type HouseDef } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { rng, instanced, xf, type XfOpts } from '../scenery/util'
import { Box, Collide, Cyl, localToWorld } from './parts'

// Petite France: tall half-timbered houses (cream / pastel plaster, dark timber frame, steep tiled roofs, lit windows, shutters,
// flower boxes, a dormer, a chimney). All the repeated bits are instancedMeshes built once for the whole row.
// House-local frame: centre of the footprint on the ground, front on +z, ridge along x.
type House = HouseDef

const FH = 2.3 // storey height
const PLASTER: Record<House['plaster'], string> = {
  cream: P.cream,
  pink: P.pink,
  sage: P.sageMist,
  beige: P.beige,
  tangerine: P.tangerine,
}
const SHUTTERS = [P.sage, P.teal, P.clay, P.dustyGreen]
const BLOOMS = [P.pink, P.red, P.cream, P.gold]

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1)
/** triangle in XY (base along x, height 1), thickness 1 along z */
const UNIT_GABLE = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0.5, 0)
  s.lineTo(0, 1)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
})()
const BLOOM = new THREE.SphereGeometry(0.07, 6, 4)

type Bucket = { ms: THREE.Matrix4[]; cs: string[] }
const bucket = (): Bucket => ({ ms: [], cs: [] })

const _m = new THREE.Matrix4()

/** Builds every house's repeated parts into instance buckets, in world space. */
function buildHouses(houses: readonly House[]) {
  const plaster = bucket()
  const timber = bucket()
  const roof = bucket()
  const roofSnow = bucket()
  const gable = bucket()
  const paneLit = bucket()
  const paneDark = bucket()
  const shutter = bucket()
  const bloom = bucket()
  const stone = bucket()
  const r = rng(77)

  houses.forEach((h) => {
    const base = xf(h.x, 0, h.z, { ry: h.rotY })
    const floors = h.floors
    const wallH = floors * FH
    const rise = floors === 3 ? 3.0 : 2.5
    const plasterCol = PLASTER[h.plaster]
    const roofCol = h.roof === 'clay' ? P.clay : P.clayDeep

    /** push a unit box (sx, sy, sz in metres) into a bucket at a house-local position */
    const put = (b: Bucket, lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, o: XfOpts = {}, col?: string, parent?: THREE.Matrix4) => {
      _m.copy(parent ?? base).multiply(xf(lx, ly, lz, { ...o, sx, sy, sz }))
      b.ms.push(_m.clone())
      if (col) b.cs.push(col)
    }

    // body: plaster block on a stone skirt
    put(plaster, 0, wallH / 2, 0, h.w, wallH, h.d, {}, plasterCol)
    put(stone, 0, 0.18, 0, h.w + 0.08, 0.36, h.d + 0.08)

    // the four faces, each in its own frame (normal +z)
    const faces = [
      { w: h.w, f: xf(0, 0, h.d / 2, {}), front: true },
      { w: h.w, f: xf(0, 0, -h.d / 2, { ry: Math.PI }), front: false },
      { w: h.d, f: xf(h.w / 2, 0, 0, { ry: Math.PI / 2 }), front: false },
      { w: h.d, f: xf(-h.w / 2, 0, 0, { ry: -Math.PI / 2 }), front: false },
    ]
    faces.forEach((face, fi) => {
      const F = base.clone().multiply(face.f)
      const nb = Math.max(2, Math.round(face.w / 1.5))
      const bw = face.w / nb
      const doorBay = face.front ? Math.floor(nb / 2) : -1
      // frame: base rail, a rail at each floor, top plate, posts at the bay edges
      const tp = (u: number, y: number, sx: number, sy: number, o: XfOpts = {}) => put(timber, u, y, 0.02, sx, sy, 0.08, o, undefined, F)
      // (plain plaster houses, like Prague's, keep a cornice and floor bands but no posts or braces)
      for (let f = 0; f <= floors; f++) tp(0, f === floors ? wallH - 0.07 : 0.38 + f * FH, face.w, h.plain && f > 0 && f < floors ? 0.07 : 0.14)
      for (let i = 0; i <= nb; i++) if (!h.plain) tp(-face.w / 2 + i * bw, wallH / 2, 0.14, wallH)
      // diagonal braces in some upper bays
      for (let f = 1; f < floors; f++) {
        if (h.plain) break
        for (let b = 0; b < nb; b++) {
          if ((b + f + fi) % 3 !== 0) continue
          const len = Math.hypot(bw, FH - 0.14)
          const ang = Math.atan2(FH - 0.14, bw) * ((b + f) % 2 === 0 ? 1 : -1)
          tp(-face.w / 2 + (b + 0.5) * bw, 0.38 + f * FH + FH / 2, len, 0.1, { rz: ang })
        }
      }
      // windows (and the door on the front)
      for (let f = 0; f < floors; f++) {
        for (let b = 0; b < nb; b++) {
          const u = -face.w / 2 + (b + 0.5) * bw
          if (face.front && f === 0 && b === doorBay) {
            put(shutter, u, 0.93, 0.05, 0.95, 1.7, 0.08, {}, P.clayDeep, F)
            put(stone, u, 0.08, 0.28, 1.25, 0.16, 0.5, {}, undefined, F)
            continue
          }
          const wy = 0.38 + f * FH + 1.0
          const lit = r() < (face.front ? 0.55 : 0.3)
          put(timber, u, wy, 0.04, 0.82, 1.06, 0.07, {}, undefined, F)
          put(lit ? paneLit : paneDark, u, wy, 0.085, 0.64, 0.86, 0.05, {}, undefined, F)
          put(timber, u, wy, 0.11, 0.05, 0.86, 0.04, {}, undefined, F)
          put(timber, u, wy, 0.11, 0.64, 0.05, 0.04, {}, undefined, F)
          if (face.front) {
            const sc = SHUTTERS[Math.floor(r() * SHUTTERS.length)] ?? P.sage
            put(shutter, u - 0.55, wy, 0.07, 0.26, 1.0, 0.05, {}, sc, F)
            put(shutter, u + 0.55, wy, 0.07, 0.26, 1.0, 0.05, {}, sc, F)
            if (r() < 0.75) {
              put(timber, u, wy - 0.62, 0.17, 0.9, 0.16, 0.26, {}, undefined, F)
              for (let k = 0; k < 5; k++) put(bloom, u - 0.34 + k * 0.17, wy - 0.5, 0.17 + (k % 2) * 0.04, 1, 1, 1, {}, BLOOMS[Math.floor(r() * BLOOMS.length)] ?? P.pink, F)
            }
          }
        }
      }
    })

    // steep roof: two slopes along x, snow near the ridge, gables on the ends, ridge cap
    const hd = h.d / 2
    const a = Math.atan2(rise, hd)
    const slopeFull = (hd + 0.3) / Math.cos(a)
    const L = slopeFull + 0.05
    for (const s of [1, -1]) {
      // direction down the slope (z, y) and its upward normal
      const dz = s * Math.cos(a)
      const dy = -Math.sin(a)
      const nz = s * Math.sin(a)
      const ny = Math.cos(a)
      const cz = dz * (L / 2)
      const cy = wallH + rise + dy * (L / 2)
      put(roof, 0, cy, cz, h.w + 0.5, 0.16, L, { rx: s * a }, roofCol)
      put(roofSnow, 0, wallH + rise + dy * (L * 0.27) + ny * 0.11, dz * (L * 0.27) + nz * 0.11, h.w + 0.4, 0.07, L * 0.5, { rx: s * a })
    }
    put(timber, 0, wallH + rise + 0.05, 0, h.w + 0.56, 0.16, 0.24)
    for (const s of [1, -1]) {
      _m.copy(base).multiply(xf(s * (h.w / 2 - 0.05), wallH, 0, { ry: Math.PI / 2, sx: h.d, sy: rise, sz: 0.1 }))
      gable.ms.push(_m.clone())
      gable.cs.push(plasterCol)
    }
    // dormer on the front slope
    if (floors === 3 || h.w > 4.5) {
      const zd = hd * 0.5
      const yd = wallH + rise * 0.5
      put(plaster, 0, yd + 0.3, zd, 1.1, 1.0, 0.8, {}, plasterCol)
      put(timber, 0, yd + 0.33, zd + 0.42, 0.72, 0.74, 0.06)
      put(paneLit, 0, yd + 0.33, zd + 0.455, 0.54, 0.58, 0.05)
      put(roof, 0, yd + 0.92, zd + 0.1, 1.4, 0.1, 1.1, { rx: 0.4 }, roofCol)
    }
    // chimney (the stork's, on one house, is carried on its roof ridge)
    put(stone, h.w / 2 - 1.0, wallH + rise + 0.45, -0.2, 0.5, 1.5, 0.5)
    put(roofSnow, h.w / 2 - 1.0, wallH + rise + 1.22, -0.2, 0.6, 0.08, 0.6)
  })

  const mk = (b: Bucket, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => instanced(geo, mat, b.ms, b.cs.length ? b.cs : undefined, shadow)
  return {
    plaster: mk(plaster, UNIT_BOX, pencil(P.white)),
    timber: mk(timber, UNIT_BOX, pencil(P.woodDark)),
    roof: mk(roof, UNIT_BOX, pencil(P.white)),
    roofSnow: mk(roofSnow, UNIT_BOX, pencil(P.snow, { kind: 'snow' }), false),
    gable: mk(gable, UNIT_GABLE, pencil(P.white)),
    paneLit: mk(paneLit, UNIT_BOX, glow(P.warmLight, 1.7), false),
    paneDark: mk(paneDark, UNIT_BOX, pencil(P.nightDeep), false),
    shutter: mk(shutter, UNIT_BOX, pencil(P.white), false),
    bloom: mk(bloom, BLOOM, pencil(P.white), false),
    stone: mk(stone, UNIT_BOX, pencil(P.stone)),
  }
}

/** The stork on its nest, on the chimney of the house that has `stork`. House-local coordinates. */
function StorkNest({ h }: { h: House }) {
  const rise = h.floors === 3 ? 3.0 : 2.5
  const top = h.floors * FH + rise + 1.3
  return (
    <group position={[h.x, 0, h.z]} rotation={[0, h.rotY, 0]}>
      <group position={[h.w / 2 - 1.0, top, -0.2]}>
        <Cyl r={0.55} h={0.22} pos={[0, 0.11, 0]} color={P.kraft} seg={10} />
        <Cyl r={0.42} h={0.1} pos={[0, 0.25, 0]} color={P.woodDark} seg={10} />
        {/* stork: white body, black wing, long red beak, one red leg */}
        <Box size={[0.3, 0.3, 0.55]} pos={[0, 0.55, 0]} color={P.snow} kind="default" />
        <Box size={[0.32, 0.12, 0.38]} pos={[0, 0.66, -0.05]} color={P.iron} />
        <Box size={[0.1, 0.5, 0.1]} pos={[0, 0.9, 0.25]} color={P.snow} kind="default" />
        <Box size={[0.14, 0.12, 0.2]} pos={[0, 1.18, 0.3]} color={P.snow} kind="default" />
        <Box size={[0.05, 0.05, 0.42]} pos={[0, 1.18, 0.6]} color={P.clay} />
        <Box size={[0.04, 0.4, 0.04]} pos={[0.07, 0.3, 0.1]} color={P.clay} />
      </group>
    </group>
  )
}

/** A set of half-timbered houses: instanced facades, roofs and windows, plus a collider ring per house. */
function HouseRow({ houses }: { houses: readonly House[] }) {
  const built = useMemo(() => buildHouses(houses), [houses])
  const colliders = useMemo(() => {
    const pts: Array<[number, number]> = []
    for (const h of houses) {
      const n = Math.ceil(h.w / 1.55)
      for (let i = 0; i < n; i++) {
        const lx = -h.w / 2 + ((i + 0.5) * h.w) / n
        // a front column and a back column of circles; r 1.1 reaches the facade and the back fence
        for (const lz of [h.d / 2 - 1.1, -h.d / 2 + 1.1]) pts.push(localToWorld(h.x, h.z, h.rotY, lx, lz))
      }
    }
    return pts
  }, [houses])
  return (
    <group>
      {Object.entries(built).map(([k, o]) => (
        <primitive key={k} object={o} />
      ))}
      {houses.filter((h) => h.stork).map((h, i) => (
        <StorkNest key={i} h={h} />
      ))}
      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={1.1} />
      ))}
    </group>
  )
}

/** The two rows of half-timbered houses: Petite France along the canal (west) and on the cathedral forecourt (north). */
export function PetiteFrance() {
  return <HouseRow houses={LAYOUT.strasbourg.houses} />
}

/** Prague's burgher houses: painted plaster in the Pastel Comfort tones, no timber frame (same builder and instance buckets per row). */
export function PragueHouses() {
  return <HouseRow houses={LAYOUT.prague.houses} />
}

/** Nuremberg's old houses: two on the north edge and a row along the east edge, same builder as Petite France (own instance buckets). */
export function NurembergHouses() {
  return <HouseRow houses={LAYOUT.nuremberg.houses} />
}

/** Vienna's Ringstrasse townhouses: painted plaster, no timber frame, on the north-west, east and south edges of the Rathausplatz. */
export function ViennaHouses() {
  return <HouseRow houses={LAYOUT.vienna.houses} />
}
