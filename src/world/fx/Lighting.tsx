import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { day, tickDay } from '../core/daycycle'
import { tickSnowCover } from '../core/materials'
import { quality } from '../core/quality'
import { WarmLights } from './WarmLights'

// One light for the whole map. The day / night cycle (core/daycycle.ts) is ticked here once per frame and sets
// the fog, hemisphere, ambient, key (moon at night, sun by day) and fill lights. Nothing here depends on where
// the camera looks or which building it is zoomed into, so the time of day is the same everywhere in the case.
const SHADOW_RES: [number, number] = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches ? [1024, 1024] : [4096, 4096]

export function Lighting() {
  const fogRef = useRef<THREE.Fog>(null)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const keyRef = useRef<THREE.DirectionalLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)

  const frame = useRef(0)
  useFrame(({ clock, gl }) => {
    tickDay(clock.elapsedTime)
    tickSnowCover()
    // the moon / sun shadow map is the single biggest GPU cost: redraw it every few frames (3 / 4 / 6 by quality tier);
    // moving people and rides still get a shadow that follows them, only a touch less often
    gl.shadowMap.autoUpdate = false
    const every = quality.level >= 2 ? 3 : quality.level === 1 ? 4 : 6
    if (frame.current++ % every === 0) gl.shadowMap.needsUpdate = true
    fogRef.current?.color.copy(day.fog)
    const h = hemiRef.current
    if (h) {
      h.color.copy(day.hemiSky)
      h.groundColor.copy(day.hemiGround)
      h.intensity = day.hemiI
    }
    const a = ambientRef.current
    if (a) {
      a.color.copy(day.ambient)
      a.intensity = day.ambientI
    }
    const k = keyRef.current
    if (k) {
      k.color.copy(day.key)
      k.intensity = day.keyI
      k.position.copy(day.keyPos)
    }
    const f = fillRef.current
    if (f) {
      f.color.copy(day.fill)
      f.intensity = day.fillI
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
        ref={keyRef}
        castShadow
        color={P.coolLight}
        intensity={1.2}
        position={[-24, 36, -16]}
        shadow-mapSize={SHADOW_RES}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
        shadow-camera-near={1}
        shadow-camera-far={260}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />

      <directionalLight ref={fillRef} color={P.warmLight} intensity={0.35} position={[12, 6, 14]} />

      {/* fake warm point lights near the camera focus, fed into the pencil surface pass (no real lights) */}
      <WarmLights />
    </>
  )
}
