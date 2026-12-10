import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, CapsuleGeometry, CircleGeometry, ConeGeometry, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { motion } from '../core/motion'

export type CatPose = 'walk' | 'run' | 'sit' | 'curl' | 'groom' | 'beg' | 'stretch' | 'watch' | 'petted'

const GEO = {
  body: new CapsuleGeometry(0.14, 0.26, 6, 12).rotateX(Math.PI / 2),
  chest: new SphereGeometry(0.1, 10, 8),
  leg: new CapsuleGeometry(0.055, 0.17, 4, 8).translate(0, -0.145, 0),
  paw: new SphereGeometry(0.068, 10, 8),
  head: new SphereGeometry(0.13, 16, 12),
  muzzle: new SphereGeometry(0.06, 10, 8),
  nose: new SphereGeometry(0.02, 6, 6),
  ear: new ConeGeometry(0.052, 0.1, 4),
  eye: new SphereGeometry(0.02, 8, 6),
  scarf: new TorusGeometry(0.11, 0.035, 8, 16),
  bell: new SphereGeometry(0.028, 8, 6),
  tail: new CapsuleGeometry(0.042, 0.13, 4, 8).translate(0, 0.1, 0),
  tip: new SphereGeometry(0.046, 8, 6),
}

const BLOB_Y = 0.105
let _blob: { geo: CircleGeometry; mat: MeshBasicMaterial } | null = null
function contactBlob() {
  if (_blob) return _blob
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.75)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  const geo = new CircleGeometry(0.4, 20)
  geo.rotateX(-Math.PI / 2)
  const mat = new MeshBasicMaterial({ color: P.nightDeep, map: new CanvasTexture(canvas), transparent: true, opacity: 0.5, depthWrite: false })
  _blob = { geo, mat }
  return _blob
}
const noRaycast = () => {}

// Pose parameter table. Indices:
// 0 bodyY 1 pitch 2 sx 3 sy 4 sz 5 headPitch 6 headZ 7 headY 8 fy 9 fz 10 hy 11 hz
// 12 flA 13 frA 14 hlA 15 hrA 16 legS 17 tailX 18 tailY 19 tailZ 20 tailTh 21 tailCurl 22 gait 23 headYaw
const N = 24
const POSES: Record<CatPose, number[]> = {
  walk: [0.34, 0, 1, 1, 1, 0, 0.5, 0.06, 0.3, 0.16, 0.3, -0.16, 0, 0, 0, 0, 1, 0, 0.38, -0.25, -1.2, 0.2, 1, 0],
  run: [0.3, 0.04, 1, 1, 1, -0.05, 0.5, 0.04, 0.3, 0.16, 0.3, -0.16, 0, 0, 0, 0, 1, 0, 0.34, -0.25, -1.65, 0.1, 1.5, 0],
  sit: [0.16, -0.6, 1, 1, 1, 0.55, 0.5, 0.05, 0.3, 0.1, 0.17, -0.12, 0, 0, -1.35, -1.35, 1, 0.15, 0.05, -0.2, 1.5, 1.1, 0, 0],
  curl: [0.14, 0, 1.4, 0.9, 0.85, 0.5, 0.36, 0, 0.1, 0.1, 0.1, -0.1, 0, 0, 0, 0, 0.01, 0.18, 0.06, 0, 1.57, 1.35, 0, 0.55],
  groom: [0.16, -0.6, 1, 1, 1, 0.95, 0.5, 0.03, 0.3, 0.1, 0.17, -0.12, -2.05, 0, -1.35, -1.35, 1, 0.15, 0.05, -0.2, 1.5, 1.1, 0, 0.25],
  beg: [0.16, -0.88, 1, 1, 1, 0.42, 0.5, 0.06, 0.3, 0.02, 0.17, -0.12, -2.45, -0.35, -1.35, -1.35, 1, 0.15, 0.05, -0.2, 1.5, 1.1, 0, 0],
  stretch: [0.4, 0.4, 1, 1, 1, -0.1, 0.5, 0.0, 0.15, 0.3, 0.3, -0.16, -1.25, -1.25, 0, 0, 1, 0, 0.44, -0.25, -1.0, 0.2, 0, 0],
  watch: [0.16, -0.52, 1, 1, 1, 0.62, 0.52, 0.04, 0.3, 0.12, 0.17, -0.12, -0.1, -0.1, -1.35, -1.35, 1, 0.12, 0.08, -0.22, 1.35, 0.85, 0, 0],
  petted: [0.36, 0.22, 1.04, 1.06, 0.96, -0.18, 0.5, 0.08, 0.22, 0.24, 0.32, -0.16, -0.65, -0.65, 0.1, 0.1, 1, 0, 0.44, -0.22, -0.2, 0.15, 0, 0],
}
const TGT = POSES
const LEG_FX = [0.1, -0.1, 0.11, -0.11] as const
const _legAng = [0, 0, 0, 0]

/**
 * Chunky marmalade market cat in a clay scarf with a little bell. ~0.7 m long, ~0.45 m tall sitting, on y = 0, facing +Z.
 * Pose and speed are read from `anim.current` every frame; poses are eased, the trot follows speed.
 */
export function CatModel({ anim }: { anim: { current: { pose: CatPose; speed: number } } }) {
  const body = useRef<Group>(null)
  const bodyMesh = useRef<Group>(null)
  const head = useRef<Group>(null)
  const legs = useRef<(Group | null)[]>([null, null, null, null])
  const tail = useRef<(Group | null)[]>([null, null, null])
  const earL = useRef<Group>(null)
  const earR = useRef<Group>(null)
  const eyes = useRef<(Mesh | null)[]>([null, null])
  const blob = useRef<Mesh>(null)
  const cur = useRef<number[] | null>(null)
  const phase = useRef(0)
  const clock = useRef(0)
  const blinkAt = useRef(2)
  const blinkT = useRef(-1)
  const flickAt = useRef(4)
  const flickT = useRef(-1)
  const seed = useRef(0)
  const { geo: bgeo, mat: bmat } = contactBlob()

  useFrame((_, delta) => {
    const g = body.current
    if (!g) return
    const dt = Math.min(delta, 0.05)
    const a = anim.current
    if (!cur.current) cur.current = TGT.walk.slice()
    if (seed.current === 0) {
      seed.current = Math.random() * 6
      blinkAt.current = 1 + Math.random() * 3
      flickAt.current = 2 + Math.random() * 4
    }
    const c = cur.current
    const tg = TGT[a.pose] ?? TGT.walk
    const k = 1 - Math.exp(-7 * dt)
    for (let i = 0; i < N; i++) c[i] += (tg[i] - c[i]) * k
    clock.current += dt
    const t = clock.current + seed.current
    const calm = motion.reduced ? 0.3 : 1
    const moving = a.pose === 'walk' || a.pose === 'run'
    const spd = moving ? Math.min(a.speed, 4) : 0
    const stride = Math.min(1, spd / 0.4)
    phase.current += dt * spd * 11 * calm
    const gait = c[22] * stride
    const s = Math.sin(phase.current)
    const s2 = Math.sin(phase.current * 2)
    const curl = c[16] < 0.5
    const purr = a.pose === 'petted' ? Math.sin(t * 6.5) * 0.025 * calm : 0
    const breathe = Math.sin(t * (curl ? 1.4 : 2.4)) * (curl ? 0.05 : 0.018) * calm + purr

    g.position.set(0, c[0] + Math.abs(s2) * 0.03 * gait * (a.pose === 'run' ? 1.5 : 1), -0.2)
    g.rotation.x = c[1] + s2 * 0.05 * gait + (a.pose === 'petted' ? Math.sin(t * 2.4) * 0.05 * calm : 0)
    const bm = bodyMesh.current
    if (bm) bm.scale.set(c[2] * (1 + breathe * 0.5), c[3] * (1 + breathe), c[4])

    const h = head.current
    if (h) {
      h.position.set(0, c[7], c[6])
      const groomBob = a.pose === 'groom' ? Math.sin(t * 7) * 0.12 * calm : 0
      const petNod = a.pose === 'petted' ? Math.sin(t * 3.2) * 0.08 * calm : 0
      const watchYaw = a.pose === 'watch' ? (Math.sin(t * 1.1) * 0.32 + Math.sin(t * 2.6) * 0.1) * calm : 0
      const begYaw = a.pose === 'beg' ? Math.sin(t * 1.5) * 0.18 * calm : 0
      const begTilt = a.pose === 'beg' ? Math.sin(t * 1.5) * 0.12 * calm : a.pose === 'petted' ? Math.sin(t * 2.1) * 0.14 * calm : 0
      h.rotation.set(c[5] + groomBob + petNod + Math.sin(phase.current * 2) * 0.05 * gait, c[23] + watchYaw + begYaw, begTilt)
    }

    const L = legs.current
    const wag = a.pose === 'beg' ? Math.sin(t * 5) * 0.22 * calm : 0
    const swing = 0.65 * gait
    const lift = a.pose === 'groom' ? Math.sin(t * 7) * 0.18 * calm : 0
    _legAng[0] = c[12] + s * swing + wag + lift
    _legAng[1] = c[13] - s * swing
    _legAng[2] = c[14] - s * swing
    _legAng[3] = c[15] + s * swing
    for (let i = 0; i < 4; i++) {
      const l = L[i]
      if (!l) continue
      const front = i < 2
      l.position.set(LEG_FX[i] ?? 0, front ? c[8] : c[10], front ? c[9] : c[11])
      l.rotation.x = _legAng[i] ?? 0
      l.scale.setScalar(Math.max(0.001, c[16]))
    }

    const T = tail.current
    const tailFreq = a.pose === 'petted' ? 5.2 : a.pose === 'watch' ? 3.2 : 1.6
    const tailAmp = a.pose === 'petted' ? 0.45 : a.pose === 'watch' ? 0.5 : 0.3
    const sway = Math.sin(t * tailFreq) * tailAmp * calm + Math.sin(phase.current) * 0.15 * gait
    const tg0 = T[0]
    if (tg0) {
      tg0.position.set(c[17], c[18], c[19])
      tg0.rotation.set(c[20], 0, c[21] * 0.3 + sway * 0.5, 'YXZ')
    }
    const t1 = T[1]
    if (t1) t1.rotation.set(0.3 * (1 - c[21] * 0.4), 0, c[21] * 0.55 + sway * 0.7)
    const t2 = T[2]
    if (t2) t2.rotation.set(0.35, 0, c[21] * 0.5 + Math.sin(t * tailFreq - 0.8) * (tailAmp + 0.1) * calm)

    // ear flick and blink
    if (!motion.reduced) {
      if (flickT.current < 0 && t > flickAt.current) {
        flickT.current = 0
        flickAt.current = t + 3 + Math.random() * 6
      }
      if (blinkT.current < 0 && t > blinkAt.current) {
        blinkT.current = 0
        blinkAt.current = t + 2 + Math.random() * 4
      }
    }
    let flick = 0
    if (flickT.current >= 0) {
      flickT.current += dt
      flick = Math.sin(flickT.current * 30) * 0.35 * Math.max(0, 1 - flickT.current * 3)
      if (flickT.current > 0.33) flickT.current = -1
    }
    if (earL.current) earL.current.rotation.z = 0.35 + flick
    if (earR.current) earR.current.rotation.z = -0.35
    let open = 1
    if (blinkT.current >= 0) {
      blinkT.current += dt
      open = Math.abs(blinkT.current - 0.08) / 0.08 > 1 ? 1 : Math.max(0.1, Math.abs(blinkT.current - 0.08) / 0.08)
      if (blinkT.current > 0.16) blinkT.current = -1
    }
    if (a.pose === 'curl') open = 0.1
    else if (a.pose === 'petted') open = 0.18
    for (const e of eyes.current) if (e) e.scale.y = open
    if (blob.current) blob.current.scale.set(c[2] * 0.9, 1, a.pose === 'curl' ? 0.9 : 1.5)
  })

  const fur = pencil(P.fur)
  const cream = pencil(P.cream)
  const dark = pencil(P.nightDeep)
  const scarf = pencil(P.clay, { kind: 'paper' })
  const legRefs = [0, 1, 2, 3]
  return (
    <group scale={0.9}>
      <mesh ref={blob} geometry={bgeo} material={bmat} position={[0, BLOB_Y - 0.09, 0]} renderOrder={1} raycast={noRaycast} />
      <group ref={body} position={[0, 0.34, -0.2]}>
        <group ref={bodyMesh}>
          <mesh geometry={GEO.body} material={fur} position={[0, 0, 0.2]} />
          <mesh geometry={GEO.chest} material={cream} position={[0, -0.04, 0.4]} scale={[1.05, 1, 0.9]} />
          <mesh geometry={GEO.chest} material={pencil(P.carrot)} position={[0, 0.1, 0.14]} scale={[0.9, 0.35, 1.2]} />
        </group>
        <group ref={head} position={[0, 0.06, 0.5]}>
          <mesh geometry={GEO.head} material={fur} scale={[1.12, 0.95, 1]} />
          <mesh geometry={GEO.muzzle} material={cream} position={[0, -0.04, 0.1]} scale={[1.2, 0.85, 0.9]} />
          <mesh geometry={GEO.nose} material={pencil(P.pink)} position={[0, -0.01, 0.16]} />
          <group ref={earL} position={[0.085, 0.1, 0]}>
            <mesh geometry={GEO.ear} material={fur} position={[0, 0.04, 0]} />
          </group>
          <group ref={earR} position={[-0.085, 0.1, 0]}>
            <mesh geometry={GEO.ear} material={fur} position={[0, 0.04, 0]} />
          </group>
          <mesh ref={(m) => { eyes.current[0] = m }} geometry={GEO.eye} material={dark} position={[0.06, 0.03, 0.115]} />
          <mesh ref={(m) => { eyes.current[1] = m }} geometry={GEO.eye} material={dark} position={[-0.06, 0.03, 0.115]} />
          <mesh geometry={GEO.scarf} material={scarf} position={[0, -0.1, -0.03]} rotation={[Math.PI / 2 - 0.3, 0, 0]} scale={[1.1, 1, 1]} />
          <mesh geometry={GEO.bell} material={pencil(P.goldLight)} position={[0, -0.14, 0.07]} />
        </group>
      </group>
      {legRefs.map((i) => (
        <group key={i} ref={(l) => { legs.current[i] = l }} position={[0, 0.3, 0]}>
          <mesh geometry={GEO.leg} material={fur} />
          <mesh geometry={GEO.paw} material={cream} position={[0, -0.29, 0.01]} scale={[1, 0.7, 1.2]} />
        </group>
      ))}
      <group ref={(l) => { tail.current[0] = l }} position={[0, 0.38, -0.25]}>
        <mesh geometry={GEO.tail} material={fur} />
        <group ref={(l) => { tail.current[1] = l }} position={[0, 0.17, 0]}>
          <mesh geometry={GEO.tail} material={pencil(P.carrot)} />
          <group ref={(l) => { tail.current[2] = l }} position={[0, 0.17, 0]}>
            <mesh geometry={GEO.tail} material={fur} />
            <mesh geometry={GEO.tip} material={cream} position={[0, 0.27, 0]} />
          </group>
        </group>
      </group>
    </group>
  )
}
