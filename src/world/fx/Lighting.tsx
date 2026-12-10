import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { phaseCycle } from '../core/phase'
import { WarmLights } from './WarmLights'

interface PhaseMood {
  fog: THREE.Color
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  hemiIntensity: number
  ambientColor: THREE.Color
  ambientIntensity: number
  moonColor: THREE.Color
  moonIntensity: number
  fillColor: THREE.Color
  fillIntensity: number
}

const MOODS: readonly [PhaseMood, PhaseMood, PhaseMood] = [
  // Phase 0 (early evening): warmer dusk sky, clayLight bounce, softer night fog, warmer beige moon
  {
    fog: new THREE.Color(P.night),
    hemiSky: new THREE.Color(P.sageMist),
    hemiGround: new THREE.Color(P.clayLight),
    hemiIntensity: 1.05,
    ambientColor: new THREE.Color(P.dusk),
    ambientIntensity: 0.26,
    moonColor: new THREE.Color(P.beige),
    moonIntensity: 1.15,
    fillColor: new THREE.Color(P.warmLight),
    fillIntensity: 0.3,
  },
  // Phase 1 (middle evening): balanced baseline
  {
    fog: new THREE.Color(P.nightDeep),
    hemiSky: new THREE.Color(P.dusk),
    hemiGround: new THREE.Color(P.clayDeep),
    hemiIntensity: 0.95,
    ambientColor: new THREE.Color(P.night),
    ambientIntensity: 0.25,
    moonColor: new THREE.Color(P.coolLight),
    moonIntensity: 1.2,
    fillColor: new THREE.Color(P.warmLight),
    fillIntensity: 0.35,
  },
  // Phase 2 (late evening): deeper night & fog, lower ambient so lanterns pop, crisper moon, warmer/higher fill
  {
    fog: new THREE.Color(P.nightDeep),
    hemiSky: new THREE.Color(P.night),
    hemiGround: new THREE.Color(P.clayDeep),
    hemiIntensity: 0.78,
    ambientColor: new THREE.Color(P.nightDeep),
    ambientIntensity: 0.16,
    moonColor: new THREE.Color(P.coolLight),
    moonIntensity: 1.28,
    fillColor: new THREE.Color(P.tangerine),
    fillIntensity: 0.44,
  },
]

const TRANSITION_START = 0.75

// Moody night lighting: a cool moon from upper-left-back casts the shadows,
// a warm hemisphere bounce keeps the toon bands readable, and a low warm fill
// lifts the shadow side so the festive colours still read. Eases smoothly
// across the three evening phases.
export function Lighting() {
  const fogRef = useRef<THREE.Fog>(null)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const moonRef = useRef<THREE.DirectionalLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)

  useFrame(({ clock }) => {
    const { phase, next, frac } = phaseCycle(clock.elapsedTime)
    const raw = THREE.MathUtils.clamp((frac - TRANSITION_START) / (1 - TRANSITION_START), 0, 1)
    const blend = raw * raw * (3 - 2 * raw)
    const a = MOODS[phase]!
    const b = MOODS[next]!

    if (fogRef.current) fogRef.current.color.copy(a.fog).lerp(b.fog, blend)
    if (hemiRef.current) {
      hemiRef.current.color.copy(a.hemiSky).lerp(b.hemiSky, blend)
      hemiRef.current.groundColor.copy(a.hemiGround).lerp(b.hemiGround, blend)
      hemiRef.current.intensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, blend)
    }
    if (ambientRef.current) {
      ambientRef.current.color.copy(a.ambientColor).lerp(b.ambientColor, blend)
      ambientRef.current.intensity = THREE.MathUtils.lerp(a.ambientIntensity, b.ambientIntensity, blend)
    }
    if (moonRef.current) {
      moonRef.current.color.copy(a.moonColor).lerp(b.moonColor, blend)
      moonRef.current.intensity = THREE.MathUtils.lerp(a.moonIntensity, b.moonIntensity, blend)
    }
    if (fillRef.current) {
      fillRef.current.color.copy(a.fillColor).lerp(b.fillColor, blend)
      fillRef.current.intensity = THREE.MathUtils.lerp(a.fillIntensity, b.fillIntensity, blend)
    }
  })

  return (
    <>
      {/* fog starts past the far corner of the table at the fully zoomed-out case view (~105 m deep), so the plinth
          and case edges stay crisp against the gallery */}
      <fog ref={fogRef} attach="fog" args={[P.nightDeep, 110, 260]} />

      <hemisphereLight ref={hemiRef} args={[P.dusk, P.clayDeep, 0.95]} />
      <ambientLight ref={ambientRef} color={P.night} intensity={0.25} />

      <directionalLight
        ref={moonRef}
        castShadow
        color={P.coolLight}
        intensity={1.2}
        position={[-24, 36, -16]}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-58}
        shadow-camera-right={58}
        shadow-camera-top={58}
        shadow-camera-bottom={-58}
        shadow-camera-near={1}
        shadow-camera-far={180}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />

      <directionalLight ref={fillRef} color={P.warmLight} intensity={0.35} position={[12, 6, 14]} />

      {/* fake warm point lights near the camera focus, fed into the pencil surface pass (no real lights) */}
      <WarmLights />
    </>
  )
}
