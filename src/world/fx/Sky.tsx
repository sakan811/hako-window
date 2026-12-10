import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { P } from '../core/palette'
import { day } from '../core/daycycle'
import { motion } from '../core/motion'
import { PARTICLE_SHARE, quality } from '../core/quality'
import { insideCase } from '../scenery/displayCaseShared'

// Everything here lives in camera space at the far plane, so it only shows where the
// background is bare (above the river and backdrops) and is occluded by the whole map.
// Every material is insideCase(): the sky only draws through the glass of the display case, not in the gallery round it.
const DEPTH = -250
const N_STARS = 260

// seeded so the star field is stable and render stays pure
function mulberry(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const starVert = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPx;
  uniform float uCalm;
  uniform float uShow;
  varying float vTw;
  void main() {
    vTw = (0.8 + 0.2 * sin(uTime * (0.25 + aPhase * 0.25) + aPhase * 40.0) * uCalm + 0.2 * (1.0 - uCalm)) * uShow;
    gl_PointSize = aSize * uPx * (0.8 + 0.4 * vTw);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const starFrag = /* glsl */ `
  varying float vTw;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    // tiny pencil cross glint
    a += 0.5 * smoothstep(0.06, 0.0, min(abs(c.x), abs(c.y))) * smoothstep(0.5, 0.1, d);
    gl_FragColor = vec4(vec3(1.0, 0.96, 0.85) * 1.4, a * vTw);
  }
`
const auroraFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  varying vec2 vUv;
  void main() {
    float x = vUv.x * 6.0;
    float wave = sin(x * 1.3 + uTime * 0.12) * 0.12 + sin(x * 2.9 - uTime * 0.2) * 0.05;
    float y = vUv.y - 0.35 - wave;
    float band = smoothstep(0.0, 0.05, y) * smoothstep(0.55, 0.05, y);
    // vertical curtain streaks
    float streak = 0.55 + 0.45 * sin(x * 14.0 + sin(x * 3.0 + uTime * 0.3) * 2.0);
    float sweep = 0.5 + 0.5 * sin(vUv.x * 3.0 + uTime * 0.07);
    vec3 col = mix(vec3(0.25, 0.85, 0.62), vec3(0.45, 0.4, 0.9), smoothstep(0.1, 0.5, y) * 0.8 + 0.2 * sweep);
    float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
    gl_FragColor = vec4(col, band * streak * edge * uAmp);
  }
`

function haloTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,0.9)')
    g.addColorStop(0.25, 'rgba(255,255,255,0.3)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(c)
}

/** Night sky: twinkling stars, a faint aurora band, a soft moon with a halo and a rare shooting star. */
export function Sky() {
  const root = useRef<THREE.Group>(null)
  const shoot = useRef<THREE.Mesh>(null)
  const moon = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.Mesh>(null)
  const dpr = useThree((s) => s.gl.getPixelRatio())
  const st = useRef({ next: 8, age: -1, x: 0, y: 0, dx: 0, dy: 0 })

  const starGeo = useMemo(() => {
    const rnd = mulberry(7)
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(N_STARS * 3)
    const size = new Float32Array(N_STARS)
    const ph = new Float32Array(N_STARS)
    for (let i = 0; i < N_STARS; i++) {
      pos[i * 3] = (rnd() - 0.5) * 170
      pos[i * 3 + 1] = (rnd() - 0.3) * 80
      pos[i * 3 + 2] = DEPTH
      size[i] = 2 + rnd() * 3.5
      ph[i] = rnd()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1))
    return g
  }, [])
  const starRef = useRef<THREE.ShaderMaterial>(null)
  const auroraRef = useRef<THREE.ShaderMaterial>(null)
  const starMat = useMemo(
    () =>
      insideCase(
        new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uPx: { value: dpr }, uCalm: { value: 1 }, uShow: { value: 1 } },
          vertexShader: starVert,
          fragmentShader: starFrag,
          transparent: true,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      ),
    [dpr],
  )
  const auroraMat = useMemo(
    () =>
      insideCase(
        new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uAmp: { value: 0.13 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
          fragmentShader: auroraFrag,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          fog: false,
          toneMapped: false,
        }),
      ),
    [],
  )
  const tex = useMemo(() => haloTex(), [])
  const haloMat = useMemo(
    () =>
      insideCase(
        new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(P.coolLight).multiplyScalar(0.9), transparent: true, opacity: 0.35, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }),
      ),
    [tex],
  )
  const moonMat = useMemo(() => insideCase(new THREE.MeshBasicMaterial({ color: new THREE.Color(P.cream).multiplyScalar(1.3), transparent: true, fog: false, toneMapped: false })), [])
  const shootMat = useMemo(
    () => insideCase(new THREE.MeshBasicMaterial({ color: new THREE.Color(P.goldLight).multiplyScalar(1.8), transparent: true, depthWrite: false, fog: false, toneMapped: false })),
    [],
  )
  // starMat is rebuilt when the render scale changes: dispose only that one then, not the materials still on screen
  useEffect(() => () => starMat.dispose(), [starMat])
  useEffect(
    () => () => {
      starGeo.dispose()
      auroraMat.dispose()
      tex.dispose()
      haloMat.dispose()
      moonMat.dispose()
      shootMat.dispose()
    },
    [starGeo, auroraMat, tex, haloMat, moonMat, shootMat],
  )

  useFrame(({ camera, clock }, dt) => {
    const g = root.current
    if (!g) return
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    const t = clock.elapsedTime
    const sm = starRef.current
    const am = auroraRef.current
    if (sm) {
      sm.uniforms.uTime!.value = t
      sm.uniforms.uCalm!.value = motion.reduced ? 0 : 1
      sm.uniforms.uShow!.value = day.stars
    }
    if (am) {
      am.uniforms.uTime!.value = motion.reduced ? 0 : t
      am.uniforms.uAmp!.value = 0.13 * day.stars
    }
    if (moon.current) {
      moon.current.visible = day.stars > 0.01
      ;(moon.current.material as THREE.MeshBasicMaterial).opacity = day.stars
    }
    if (halo.current) {
      halo.current.visible = day.stars > 0.01
      ;(halo.current.material as THREE.MeshBasicMaterial).opacity = 0.35 * day.stars
    }
    const nStars = Math.floor(N_STARS * (PARTICLE_SHARE[quality.level] ?? 1))
    if (starGeo.drawRange.count !== nStars) starGeo.setDrawRange(0, nStars)
    // shooting star: one every ~25-60 s, a quick streak that fades
    const sh = shoot.current
    const s = st.current
    if (!sh) return
    if (s.age < 0) {
      sh.visible = false
      if (!motion.reduced && quality.level > 0 && day.stars > 0.8 && t > s.next) {
        s.age = 0
        s.x = -40 + Math.random() * 60
        s.y = 8 + Math.random() * 22
        const a = Math.PI + 0.3 + Math.random() * 0.4 // heading down-right... in camera space
        s.dx = Math.cos(a - Math.PI) * 60
        s.dy = -Math.abs(Math.sin(a - Math.PI)) * 28 - 8
        s.next = t + 25 + Math.random() * 35
      }
      return
    }
    s.age += dt
    const k = s.age / 0.9
    if (k >= 1) {
      s.age = -1
      sh.visible = false
      return
    }
    sh.visible = true
    sh.position.set(s.x + s.dx * k, s.y + s.dy * k, DEPTH + 1)
    sh.rotation.z = Math.atan2(s.dy, s.dx)
    sh.scale.set(5 * Math.sin(Math.PI * k) + 0.01, 0.12, 1)
  })

  return (
    <group ref={root} renderOrder={-10}>
      <points geometry={starGeo} frustumCulled={false}>
        <primitive object={starMat} ref={starRef} attach="material" />
      </points>
      <mesh position={[0, 24, DEPTH - 1]} frustumCulled={false}>
        <planeGeometry args={[190, 46]} />
        <primitive object={auroraMat} ref={auroraRef} attach="material" />
      </mesh>
      <mesh ref={halo} position={[-30, 18, DEPTH + 0.5]} frustumCulled={false} material={haloMat}>
        <planeGeometry args={[24, 24]} />
      </mesh>
      <mesh ref={moon} position={[-30, 18, DEPTH + 1]} frustumCulled={false} material={moonMat}>
        <circleGeometry args={[1.8, 24]} />
      </mesh>
      <mesh ref={shoot} visible={false} frustumCulled={false} material={shootMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  )
}
