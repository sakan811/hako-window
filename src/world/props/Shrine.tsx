import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { glow, pencil } from '../core/materials'
import { registerFootprint } from '../core/interiors'
import { useRabbit } from '../core/rabbit'
import { InteriorDoor } from './InteriorDoor'
import { ShrineAnnex, ShrineRoom } from './ShrineRooms'
import { Box, Collide, Cyl, Dots, localToWorld } from './parts'
import type { V3 } from './parts'
import { Swept } from '../scenery/Swept'

// Shrine-local frame: the front (steps, offering box) faces +z. Floor at y = 0.
const PLAT_H = 0.4
/** The stone platform: the building's registered floor and (with the steps) its click box. */
const PLAT_W = 5.4
const PLAT_D = 4.4
const WALL_TOP = 2.7
const ROOF_R = 3.1 * Math.SQRT2 // 4-sided cone: half-side 3.1 once turned a quarter
const ROOF_H = 2.3
const SHIDE: V3[] = Array.from({ length: 5 }, (_, i) => [-1.2 + i * 0.6, 2.35, 1.42] as V3)

/** Small wooden shrine on a stone platform: vermilion posts, hip roof, shimenawa rope, offering box and a glowing doorway. */
export function Shrine() {
  const { x, z, rotY } = LAYOUT.shrine
  const roofGeo = useMemo(() => new THREE.ConeGeometry(ROOF_R, ROOF_H, 4), [])
  const snowGeo = useMemo(() => new THREE.ConeGeometry(ROOF_R * 0.55, ROOF_H * 0.45, 4), [])
  const colliders = [
    ...[-1.4, 0, 1.4].map((lx) => [...localToWorld(x, z, rotY, lx, -0.3), 1.35] as const),
    ...[-2.3, 2.3].map((lx) => [...localToWorld(x, z, rotY, lx, 0.9), 0.5] as const),
  ]
  // a rabbit hole: from outside the open sanctuary, inside a bigger hall and a shrine-office annex (props/ShrineRooms.tsx).
  // The registered floor is the whole stone platform, so people anywhere on it count as inside.
  const here = useRabbit((s) => s.inside === 'shrine')
  useEffect(() => registerFootprint('shrine', x, z, rotY, PLAT_W, PLAT_D), [x, z, rotY])
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]} userData={{ interiorId: 'shrine', ...RIGID }}>
      <InteriorDoor id="shrine" W={PLAT_W} D={PLAT_D + 1.2} H={5} />
      {here && (
        <Swept>
          <ShrineRoom />
          <ShrineAnnex />
        </Swept>
      )}
      <group visible={!here} userData={RIGID}>
      {/* stone platform and steps */}
      <Box size={[PLAT_W, PLAT_H, PLAT_D]} pos={[0, PLAT_H / 2, 0]} color={P.stoneShade} receive />
      <Box size={[5.5, 0.05, 4.5]} pos={[0, PLAT_H + 0.01, 0]} color={P.snow} />
      <Box size={[2.2, 0.2, 1.0]} pos={[0, 0.1, 2.6]} color={P.stone} receive />
      <Box size={[1.8, 0.2, 0.7]} pos={[0, 0.3, 2.5]} color={P.stone} receive />

      {/* floor, back wall and glowing doorway of the sanctuary */}
      <Box size={[3.6, 0.1, 3.0]} pos={[0, PLAT_H + 0.05, -0.2]} color={P.wood} receive />
      <Box size={[3.4, WALL_TOP - PLAT_H, 0.15]} pos={[0, (WALL_TOP + PLAT_H) / 2, -1.55]} color={P.wood} />
      <Box size={[0.15, WALL_TOP - PLAT_H, 2.7]} pos={[-1.7, (WALL_TOP + PLAT_H) / 2, -0.2]} color={P.wood} />
      <Box size={[0.15, WALL_TOP - PLAT_H, 2.7]} pos={[1.7, (WALL_TOP + PLAT_H) / 2, -0.2]} color={P.wood} />
      {/* the sanctuary is open: a glowing back panel, a low altar with a bronze mirror, sakaki vases, a drum and an offering tray */}
      <Box size={[2.6, 1.5, 0.05]} pos={[0, 1.5, -1.45]} color={P.warmLight} lit={1.3} />
      <Box size={[1.5, 0.5, 0.7]} pos={[0, PLAT_H + 0.35, -1.0]} color={P.woodDark} />
      <Box size={[1.6, 0.06, 0.8]} pos={[0, PLAT_H + 0.62, -1.0]} color={P.wood} />
      <Cyl r={0.26} h={0.04} pos={[0, PLAT_H + 1.2, -1.38]} rot={[Math.PI / 2, 0, 0]} color={P.goldLight} lit={1.2} seg={16} />
      <Box size={[0.08, 0.5, 0.08]} pos={[0, PLAT_H + 0.9, -1.38]} color={P.woodDark} />
      {[-0.55, 0.55].map((dx) => (
        <group key={dx}>
          <Cyl r={0.08} h={0.2} pos={[dx, PLAT_H + 0.75, -1.0]} color={P.clay} seg={8} />
          <Cyl r={0.12} h={0.4} pos={[dx, PLAT_H + 1.0, -1.0]} color={P.pineLight} seg={6} />
        </group>
      ))}
      <Cyl r={0.3} h={0.34} pos={[-1.05, PLAT_H + 0.22, 0.35]} rot={[0, 0, Math.PI / 2]} color={P.vermilion} seg={12} />
      <Box size={[0.8, 0.12, 0.5]} pos={[0.95, PLAT_H + 0.16, 0.45]} color={P.cream} kind="paper" />
      <Box size={[1.9, 0.1, 0.1]} pos={[0, 2.28, 1.38]} color={P.woodDark} />
      <Box size={[1.9, 0.08, 0.1]} pos={[0, 0.78, 1.38]} color={P.woodDark} />
      {[-0.9, 0, 0.9].map((dx) => (
        <Box key={dx} size={[0.06, 1.5, 0.08]} pos={[dx, 1.5, 1.36]} color={P.woodDark} />
      ))}

      {/* four vermilion front/back posts */}
      {[-1.7, 1.7].flatMap((px) =>
        [-1.4, 1.5].map((pz) => <Cyl key={`${px}${pz}`} r={0.13} h={WALL_TOP - PLAT_H} pos={[px, (WALL_TOP + PLAT_H) / 2, pz]} color={P.vermilion} seg={10} />),
      )}
      <Box size={[3.9, 0.2, 0.2]} pos={[0, WALL_TOP - 0.1, 1.5]} color={P.vermilion} />
      <Box size={[3.9, 0.2, 0.2]} pos={[0, WALL_TOP - 0.1, -1.4]} color={P.vermilion} />

      {/* hip roof: wide base eave, cone above, snow, gold finial */}
      <Box size={[5.2, 0.16, 4.6]} pos={[0, WALL_TOP + 0.08, 0]} color={P.vermilion} />
      <Box size={[5.0, 0.14, 4.4]} pos={[0, WALL_TOP + 0.23, 0]} color={P.roof} />
      <Box size={[4.8, 0.07, 4.2]} pos={[0, WALL_TOP + 0.34, 0]} color={P.snow} />
      {/* the turned cones are squeezed by an outer group: scaling them directly would skew the roof */}
      <group position={[0, WALL_TOP + 0.3, 0]} scale={[0.74, 1, 0.66]}>
        <mesh geometry={roofGeo} material={pencil(P.roof)} position={[0, ROOF_H / 2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
        <mesh geometry={snowGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, ROOF_H * 0.78, 0]} rotation={[0, Math.PI / 4, 0]} />
      </group>
      {/* upswept roof corners */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Box key={`${sx}${sz}`} size={[0.5, 0.12, 0.5]} pos={[sx * 2.5, WALL_TOP + 0.34, sz * 2.2]} rot={[sz * 0.35, 0, -sx * 0.35]} color={P.roof} />
        )),
      )}
      <Cyl r={0.06} h={0.5} pos={[0, WALL_TOP + 0.3 + ROOF_H + 0.2, 0]} color={P.gold} seg={6} />
      <mesh position={[0, WALL_TOP + 0.3 + ROOF_H + 0.55, 0]} material={pencil(P.gold)} castShadow>
        <sphereGeometry args={[0.14, 8, 6]} />
      </mesh>

      {/* shimenawa rope with hanging paper shide */}
      <Cyl r={0.07} h={3.2} pos={[0, 2.5, 1.45]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={8} />
      <Dots points={SHIDE} material={pencil(P.snow, { kind: 'paper' })} radius={0.1} />

      {/* offering box, and a bell frame at the front steps */}
      <Box size={[1.5, 0.5, 0.5]} pos={[0, 0.65, 2.0]} color={P.woodDark} />
      {[-0.5, 0, 0.5].map((dx) => (
        <Box key={dx} size={[0.04, 0.08, 0.52]} pos={[dx, 0.92, 2.0]} color={P.iron} />
      ))}
      <Box size={[1.6, 0.05, 0.6]} pos={[0, 0.93, 2.0]} color={P.snow} />

      </group>
      {colliders.map(([cx, cz, r], i) => (
        <Collide key={i} x={cx} z={cz} r={r} />
      ))}
    </group>
  )
}

/** Stone lantern (tōrō): square base, post, glowing fire box, hipped cap. */
function StoneLantern({ x, z }: { x: number; z: number }) {
  const capGeo = useMemo(() => new THREE.ConeGeometry(0.46, 0.3, 4), [])
  const snowGeo = useMemo(() => new THREE.ConeGeometry(0.3, 0.1, 4), [])
  return (
    <group position={[x, 0, z]}>
      <Box size={[0.6, 0.15, 0.6]} pos={[0, 0.075, 0]} color={P.stoneShade} />
      <Cyl r={0.12} h={0.75} pos={[0, 0.52, 0]} color={P.stone} seg={8} />
      <Box size={[0.52, 0.1, 0.52]} pos={[0, 0.94, 0]} color={P.stone} />
      <Box size={[0.34, 0.36, 0.34]} pos={[0, 1.17, 0]} color={P.warmLight} lit={2.2} />
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => <Box key={`${sx}${sz}`} size={[0.05, 0.38, 0.05]} pos={[sx * 0.16, 1.17, sz * 0.16]} color={P.stone} />),
      )}
      <mesh geometry={capGeo} material={pencil(P.stone)} position={[0, 1.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
      <mesh geometry={snowGeo} material={pencil(P.snow, { kind: 'snow' })} position={[0, 1.66, 0]} rotation={[0, Math.PI / 4, 0]} />
      <mesh position={[0, 1.74, 0]} material={glow(P.goldLight, 1)}>
        <sphereGeometry args={[0.05, 6, 4]} />
      </mesh>
      <Collide x={x} z={z} r={0.35} />
    </group>
  )
}

/** The shrine and the stone lanterns lining its approach. */
export function ShrineQuarter() {
  return (
    <>
      <Shrine />
      {LAYOUT.stoneLanterns.map((l, i) => (
        <StoneLantern key={i} x={l.x} z={l.z} />
      ))}
      {LAYOUT.gardenLanterns.map((l, i) => (
        <StoneLantern key={`g${i}`} x={l.x} z={l.z} />
      ))}
    </>
  )
}
