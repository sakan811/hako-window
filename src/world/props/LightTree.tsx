import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { faceted, instanced, spiral } from '../scenery/util'
import { spreadOrder } from '../core/quality'
import { useTierCount } from '../core/useTierCount'
import { Box, Collide, Cyl, starGeometry } from './parts'

const BASE_H = 0.8
const BASE_R = 1.2
const CONE_R = 2.1
const BULBS = 240
const TURNS = 7

const PRESENTS = [
  { ang: 0.3, w: 0.5, h: 0.4, color: P.clay },
  { ang: 2.4, w: 0.42, h: 0.5, color: P.teal },
  { ang: 4.3, w: 0.46, h: 0.34, color: P.coatMustard },
]

/** Tall dark-green cone tree wound with a spiral of warm fairy lights, on a wooden base with presents. */
export function LightTree() {
  const { x, z, height } = LAYOUT.lightTree
  const coneH = height - BASE_H - 0.7

  const coneGeo = useMemo(
    () => faceted(new THREE.ConeGeometry(CONE_R, coneH, 10, 1, false), 0.12, 901),
    [coneH],
  )
  const starGeo = useMemo(() => starGeometry(0.6, 0.26, 0.14), [])

  // Bulbs sit just outside the cone surface on a helix from the base to near the tip.
  const bulbs = useMemo(() => {
    const radiusAt = (y: number) => CONE_R * (1 - (y - BASE_H) / coneH) * 0.93
    const mats = spiral(BULBS, BASE_H + 0.5, BASE_H + coneH - 0.4, TURNS, radiusAt, 0.1, 902)
    return instanced(new THREE.SphereGeometry(0.075, 6, 4), glow(P.warmLight, 3), spreadOrder(mats))
  }, [coneH])
  useTierCount([bulbs], [BULBS])

  return (
    <group position={[x, 0, z]}>
      {/* wooden base with a top plate */}
      <Cyl r={BASE_R} h={BASE_H} pos={[0, BASE_H / 2, 0]} color={P.woodDark} seg={14} receive />
      <Cyl r={BASE_R + 0.06} h={0.1} pos={[0, BASE_H + 0.02, 0]} color={P.wood} seg={14} receive />

      {/* cone tree and its helix of lights */}
      <mesh geometry={coneGeo} material={pencil(P.pine, { kind: 'foliage' })} position={[0, BASE_H + coneH / 2, 0]} castShadow receiveShadow />
      <primitive object={bulbs} />

      {/* glowing star topper */}
      <mesh
        geometry={starGeo}
        material={glow(P.goldLight, 3)}
        position={[0, BASE_H + coneH + 0.35, 0]}
        rotation={[0, Math.PI / 4, 0]}
      />

      {/* wrapped presents around the base */}
      {PRESENTS.map(({ ang, w, h, color }) => (
        <group key={ang} position={[Math.cos(ang) * 1.45, 0, Math.sin(ang) * 1.45]} rotation={[0, ang, 0]}>
          <Box size={[w, h, w]} pos={[0, h / 2, 0]} color={color} />
          <Box size={[w + 0.02, h + 0.02, 0.07]} pos={[0, h / 2, 0]} color={P.gold} />
          <Box size={[0.07, h + 0.02, w + 0.02]} pos={[0, h / 2, 0]} color={P.gold} />
        </group>
      ))}

      <Collide x={x} z={z} r={BASE_R - 0.05} />
    </group>
  )
}
