import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'
import { P } from '../core/palette'
import { gust } from '../core/wind'
import { Box, Collide, Cyl, localToWorld } from './parts'

// Local frame: trough 2.4 m x 0.9 m, front (bench edge) faces +z.
const STEAM_PUFFS = [
  { x: -0.82, z: -0.05, phase: 0.0, speed: 0.22 },
  { x: -0.58, z: 0.08, phase: 0.37, speed: 0.25 },
  { x: -0.25, z: -0.08, phase: 0.68, speed: 0.21 },
  { x: 0.05, z: 0.06, phase: 0.15, speed: 0.24 },
  { x: 0.32, z: -0.04, phase: 0.52, speed: 0.23 },
  { x: 0.62, z: 0.07, phase: 0.84, speed: 0.22 },
  { x: 0.84, z: -0.06, phase: 0.28, speed: 0.26 },
  { x: -0.1, z: 0.0, phase: 0.93, speed: 0.2 },
] as const

/** Soft pulsing steam wisps rising from the hot foot-bath water. */
function AshiyuSteam() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const { geo, mat } = useMemo(
    () => ({
      geo: new THREE.IcosahedronGeometry(1, 0),
      mat: new THREE.MeshBasicMaterial({
        color: P.cream,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    }),
    [],
  )
  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )

  const matRef = useRef(mat)

  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }) => {
    const inst = meshRef.current
    if (!inst) return
    const t = clock.elapsedTime
    const calm = motion.reduced ? 0.35 : 1
    const g = gust(t)
    const pulse = 0.78 + 0.28 * Math.sin(t * 0.9)
    matRef.current.opacity = 0.26 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.9))
    for (let i = 0; i < STEAM_PUFFS.length; i++) {
      const puff = STEAM_PUFFS[i]
      if (!puff) continue
      const u = (t * puff.speed * calm + puff.phase) % 1
      const driftX = Math.sin(t * 1.1 + i * 1.7) * 0.06 * u + g * 0.28 * u
      const driftZ = Math.cos(t * 0.9 + i * 2.1) * 0.04 * u
      p.set(puff.x + driftX, 0.44 + u * 0.65, puff.z + driftZ)
      const k = Math.sin(Math.PI * u) * (0.045 + u * 0.055) * pulse
      s.setScalar(Math.max(0.001, k))
      inst.setMatrixAt(i, m.compose(p, q, s))
    }
    inst.instanceMatrix.needsUpdate = true
  })

  // the puffs pulse across the outline pass's size limit, so their outline would blink: keep them out of it
  return <instancedMesh ref={meshRef} args={[geo, mat, STEAM_PUFFS.length]} frustumCulled={false} userData={{ noNormalPass: true }} />
}

/** Ashiyu foot-bath: a wooden trough of steaming water with a bench edge, towels and a tangerine lantern post. */
export function Ashiyu() {
  const { x, z, rotY } = LAYOUT.ashiyu
  const cols = [-0.8, 0, 0.8].map((lx) => localToWorld(x, z, rotY, lx, 0.05))
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Box size={[3.0, 0.06, 1.9]} pos={[0, 0.03, 0.2]} color={P.stone} receive />
      {/* trough walls */}
      <Box size={[2.4, 0.4, 0.1]} pos={[0, 0.26, -0.4]} color={P.wood} />
      <Box size={[0.1, 0.4, 0.9]} pos={[-1.15, 0.26, 0]} color={P.wood} />
      <Box size={[0.1, 0.4, 0.9]} pos={[1.15, 0.26, 0]} color={P.wood} />
      <Box size={[2.4, 0.28, 0.1]} pos={[0, 0.2, 0.4]} color={P.wood} />
      <Box size={[2.3, 0.025, 0.7]} pos={[0, 0.36, 0]} color={P.sageMist} />
      {/* bench edge along the front */}
      <Box size={[2.5, 0.07, 0.38]} pos={[0, 0.46, 0.66]} color={P.woodDark} receive />
      <Box size={[0.08, 0.42, 0.34]} pos={[-1.0, 0.24, 0.66]} color={P.woodDark} />
      <Box size={[0.08, 0.42, 0.34]} pos={[1.0, 0.24, 0.66]} color={P.woodDark} />
      <Box size={[0.5, 0.1, 0.3]} pos={[0.85, 0.54, 0.66]} color={P.tangerine} />
      <Box size={[0.5, 0.06, 0.3]} pos={[0.85, 0.62, 0.66]} color={P.beige} />
      <AshiyuSteam />
      {/* lantern post */}
      <Cyl r={0.05} h={1.5} pos={[-1.35, 0.75, -0.45]} color={P.clay} seg={8} />
      <Cyl r={0.13} h={0.26} pos={[-1.35, 1.38, -0.45]} color={P.tangerine} seg={10} lit={2.2} />
      <Cyl r={0.15} h={0.04} pos={[-1.35, 1.54, -0.45]} color={P.beige} seg={10} />
      {cols.map(([cx, cz], i) => (
        <Collide key={i} x={cx} z={cz} r={0.6} />
      ))}
    </group>
  )
}
