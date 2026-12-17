import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { rng, instanced, xf } from '../scenery/util'
import { spreadOrder } from '../core/quality'
import { useTierCount } from '../core/useTierCount'
import { Box, Collide, Cyl, archCurve, starGeometry, useDisposable } from './parts'

// Arch rises this far above the post tops at its peak.
const RISE = 0.9
const CLUMPS = 80
const ORNAMENTS = 14
const BULBS = 48
const BAUBLE_COLORS = [P.tangerine, P.gold, P.sageMist, P.clay]

/** Festive garland arch spanning along z between two posts, with glowing fairy lights and a warm star. */
export function FestiveArch() {
  const { x, z, span, height } = LAYOUT.festiveArch
  const curve = useMemo(() => archCurve(span, RISE, height), [span, height])

  const garlandGeo = useDisposable(() => new THREE.TubeGeometry(curve, 64, 0.16, 8, false), [curve])
  const postGeo = useDisposable(() => new THREE.CylinderGeometry(0.12, 0.14, height, 8), [height])
  const baubleGeo = useDisposable(() => new THREE.SphereGeometry(0.13, 10, 8), [])
  const clumpGeo = useDisposable(() => new THREE.IcosahedronGeometry(0.2, 0), [])
  const bulbGeo = useDisposable(() => new THREE.SphereGeometry(0.06, 6, 4), [])
  const smallStarGeo = useDisposable(() => starGeometry(0.2, 0.085, 0.05), [])
  const bigStarGeo = useDisposable(() => starGeometry(0.4, 0.17, 0.08), [])

  // Instanced fir clumps scattered around the garland band, in two greens.
  const clumps = useMemo(() => {
    const r = rng(41)
    const ms: THREE.Matrix4[] = []
    const cols: string[] = []
    for (let i = 0; i < CLUMPS; i++) {
      const p = curve.getPointAt(r())
      const s = 0.8 + r() * 0.5
      ms.push(xf(p.x + (r() - 0.5) * 0.32, p.y + (r() - 0.5) * 0.14, p.z + (r() - 0.5) * 0.2, { s, sy: s * 0.7 }))
      cols.push(r() < 0.5 ? P.pine : P.pineLight)
    }
    return instanced(clumpGeo, pencil(P.white), ms, cols)
  }, [curve, clumpGeo])

  // Big hanging baubles under the garland.
  const baubles = useMemo(() => {
    const ms: THREE.Matrix4[] = []
    const cols: string[] = []
    for (let k = 0; k < ORNAMENTS; k++) {
      const p = curve.getPointAt((k + 0.5) / ORNAMENTS)
      ms.push(xf(p.x + 0.12, p.y - 0.34, p.z))
      cols.push(BAUBLE_COLORS[k % BAUBLE_COLORS.length] ?? P.tangerine)
    }
    return instanced(baubleGeo, pencil(P.white), ms, cols)
  }, [curve, baubleGeo])

  // Fairy-light bulbs on a sagging string along the front of the garland.
  const bulbs = useMemo(() => {
    const ms = Array.from({ length: BULBS }, (_, i) => {
      const p = curve.getPointAt(0.02 + (0.96 * i) / (BULBS - 1))
      return xf(p.x + 0.2, p.y - 0.12 - (i % 2) * 0.06, p.z)
    })
    return instanced(bulbGeo, glow(P.warmLight, 2.6), spreadOrder(ms))
  }, [curve, bulbGeo])
  useTierCount([bulbs], [BULBS])

  // Flat cut-outs hang from the garland, facing the camera (+X).
  const cutouts: Array<{ u: number; kind: 'star' | 'flake' }> = [
    { u: 0.125, kind: 'star' },
    { u: 0.3, kind: 'flake' },
    { u: 0.7, kind: 'flake' },
    { u: 0.875, kind: 'star' },
  ]

  const top = curve.getPointAt(0.5)

  return (
    <group position={[x, 0, z]}>
      {/* two posts, the gap between them stays walkable */}
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, side * (span / 2)]}>
          <Box size={[0.5, 0.2, 0.5]} pos={[0, 0.1, 0]} color={P.stoneShade} receive />
          <mesh geometry={postGeo} material={pencil(P.woodDark)} position={[0, height / 2, 0]} castShadow />
          <Cyl r={0.2} h={0.12} pos={[0, height, 0]} color={P.gold} seg={10} />
        </group>
      ))}

      {/* garland band and its fir clumps */}
      <mesh geometry={garlandGeo} material={pencil(P.pine, { kind: 'foliage' })} castShadow />
      <primitive object={clumps} />

      {/* hanging ornaments and cut-out stars and snowflakes */}
      <primitive object={baubles} />
      {cutouts.map(({ u, kind }) => {
        const p = curve.getPointAt(u)
        return (
          <group key={u} position={[p.x, p.y - 0.5, p.z]} rotation={[0, Math.PI / 2, 0]}>
            {kind === 'star' ? (
              <mesh geometry={smallStarGeo} material={pencil(P.gold)} castShadow />
            ) : (
              [0, Math.PI / 3, (2 * Math.PI) / 3].map((rz) => (
                <Box key={rz} size={[0.46, 0.05, 0.04]} pos={[0, 0, 0]} rot={[0, 0, rz]} color={P.snow} />
              ))
            )}
          </group>
        )
      })}

      {/* fairy lights and the warm glowing star at the peak */}
      <primitive object={bulbs} />
      <group position={[top.x, top.y + 0.42, top.z]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={bigStarGeo} material={glow(P.goldLight, 3)} />
      </group>

      <Collide x={x} z={z - span / 2} r={0.2} />
      <Collide x={x} z={z + span / 2} r={0.2} />
    </group>
  )
}
