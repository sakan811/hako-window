import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RIGID } from '../core/batches'
import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { Box, Collide, Cyl, localToWorld } from './parts'
import { bonsho } from './bonshoState'
import { Shimenawa } from './Shimenawa'

// Local frame: a small timber belfry (shoro) 1.7 m wide (x) and 1.0 m deep (z); the bonsho hangs from the cross beam and the
// shumoku striking log swings along z on two ropes, so the front (+z) shows its side. Floor at y = 0.
const BELL_Y = 1.35 // centre of the bell body
const FRAME_H = 2.5

/** Bell profile (a bonsho is a flared, slightly waisted bronze drum) as a lathe. */
function useBellGeometry(): THREE.LatheGeometry {
  return useMemo(() => {
    const pts = [
      [0.02, 0.52],
      [0.16, 0.5],
      [0.26, 0.4],
      [0.3, 0.1],
      [0.33, -0.25],
      [0.36, -0.5],
      [0.31, -0.52],
    ].map(([r, y]) => new THREE.Vector2(r, y))
    return new THREE.LatheGeometry(pts, 14)
  }, [])
}

/** Joya-no-kane (the New Year's Eve temple bell, struck 108 times): a bronze bonsho in a small timber frame with a swinging log. */
export function JoyaBell() {
  const { x, z, rotY } = LAYOUT.joyaBell
  const colliders = [-0.75, 0, 0.75].map((px) => localToWorld(x, z, rotY, px, 0))
  const geo = useBellGeometry()
  const log = useRef<THREE.Group>(null)
  const bell = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = performance.now() / 1000
    const since = t - bonsho.lastStrike
    // gentle idle sway; after a strike the log swings back and the bell shivers, both decaying over ~4 s
    const decay = since < 6 ? Math.exp(-since * 0.9) : 0
    const swing = decay * Math.sin(since * 5) * 0.5
    if (log.current) log.current.rotation.x = Math.sin(clock.elapsedTime * 0.5) * 0.03 + swing
    if (bell.current) bell.current.rotation.z = decay * Math.sin(since * 22) * 0.025
  })
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* stone footing, posts, cross beam and a small snowy hip roof */}
      <Box size={[1.9, 0.15, 1.2]} pos={[0, 0.075, 0]} color={P.stoneShade} receive />
      {[-0.75, 0.75].flatMap((px) =>
        [-0.4, 0.4].map((pz) => <Box key={`${px}${pz}`} size={[0.12, FRAME_H, 0.12]} pos={[px, 0.15 + FRAME_H / 2, pz]} color={P.vermilion} />),
      )}
      {[-0.4, 0.4].map((pz) => (
        <Box key={pz} size={[1.7, 0.12, 0.14]} pos={[0, FRAME_H, pz]} color={P.woodDark} />
      ))}
      <Box size={[0.14, 0.14, 0.9]} pos={[0, FRAME_H - 0.05, 0]} color={P.woodDark} />
      <Box size={[2.2, 0.14, 1.5]} pos={[0, FRAME_H + 0.16, 0]} color={P.roof} />
      <Box size={[1.4, 0.14, 0.9]} pos={[0, FRAME_H + 0.3, 0]} color={P.roof} />
      <Box size={[2.1, 0.07, 1.4]} pos={[0, FRAME_H + 0.26, 0]} color={P.snow} />
      <Box size={[1.3, 0.06, 0.8]} pos={[0, FRAME_H + 0.4, 0]} color={P.snow} />
      {/* rail across the front */}
      <Box size={[1.5, 0.06, 0.06]} pos={[0, 0.85, 0.42]} color={P.woodDark} />

      {/* the bell: hung by a hook from the beam; a gold band near the lip */}
      <group ref={bell} userData={RIGID} position={[0, FRAME_H - 0.12, 0]}>
        <Cyl r={0.02} h={0.3} pos={[0, -0.15, 0]} color={P.iron} seg={5} />
        <group position={[0, BELL_Y - (FRAME_H - 0.12), 0]}>
          <mesh geometry={geo} material={pencil(P.dustyGreen)} castShadow />
          <Cyl r={0.325} h={0.05} pos={[0, 0.3, 0]} color={P.gold} seg={14} />
          <Cyl r={0.35} h={0.04} pos={[0, -0.3, 0]} color={P.gold} seg={14} />
        </group>
      </group>

      {/* shumoku: a log on two ropes that swings along z against the bell's waist */}
      <group ref={log} userData={RIGID} position={[0, 2.0, 0]}>
        {[-0.12, 0.12].map((lx) => (
          <Cyl key={lx} r={0.01} h={0.8} pos={[lx, -0.4, 0]} color={P.kraft} seg={4} />
        ))}
        <Cyl r={0.08} h={1.0} pos={[0, -0.82, 0]} rot={[Math.PI / 2, 0, 0]} color={P.wood} seg={8} />
        <Cyl r={0.085} h={0.04} pos={[0, -0.82, 0.5]} rot={[Math.PI / 2, 0, 0]} color={P.woodDark} seg={8} />
      </group>
      <Shimenawa x0={-0.55} x1={0.55} y={FRAME_H - 0.38} z={0.4} sag={0.1} />
      {/* the front of the frame reaches the walkable edge of the riverside strip */}
      {colliders.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.5} />
      ))}
    </group>
  )
}
