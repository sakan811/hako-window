import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { day, tickDay } from '../core/daycycle'
import { interiorDef } from '../core/interiors'
import { LAYOUT } from '../core/layout'
import { tickSnowCover, tickSurfaceLight } from '../core/materials'
import { pace } from '../core/pace'
import { quality } from '../core/quality'
import { rabbit, STAGE_RADIUS } from '../core/rabbit'
import { sectionDef } from '../core/sections'
import { WarmLights } from './WarmLights'

// One light for the whole map. The day / night cycle (core/daycycle.ts) is ticked here once per frame and sets
// the fog, hemisphere, ambient, key (moon at night, sun by day) and fill lights. The light itself does not
// depend on where you are, so the time of day is the same everywhere in the case; only the shadow map is fitted to what is
// on show (the case, one section or one room), so its texels are not spent on ground nobody sees.
const SHADOW_RES: [number, number] = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches ? [1024, 1024] : [2048, 2048]

/** How far up the light the shadow camera stands. Only the direction of `day.keyPos` matters to a directional light. */
const KEY_DIST = 140
/** Room around the ground circle for roofs and upper walls that catch a shadow. */
const SHADOW_PAD = 6
/** Least shadow normal bias, metres. */
const NORMAL_BIAS = 0.04
/** How far the gallery wall behind a district turns to the colour of the sky in full daylight (0..1). */
const DAY_WALL = 0.6
const GALLERY = new THREE.Color(P.gallery)
const _dir = new THREE.Vector3()

/** Centres the shadow camera on the active room, section or whole case, just wide enough to cover it from any sun angle. */
function fitShadow(light: THREE.DirectionalLight) {
  const room = rabbit.id ? interiorDef(rabbit.id) : undefined
  const b = sectionDef(rabbit.section) ?? LAYOUT.diorama
  // a section's deck reaches 3 m past its bounds (scenery/SectionStage.tsx)
  const r = (room ? STAGE_RADIUS : Math.hypot((b.maxX - b.minX) / 2 + 3, (b.maxZ - b.minZ) / 2 + 3)) + SHADOW_PAD
  light.target.position.set(room?.x ?? (b.minX + b.maxX) / 2, 0, room?.z ?? (b.minZ + b.maxZ) / 2)
  light.target.updateMatrixWorld() // the target is not in the scene graph
  // a coarse map (the whole case, or a phone) needs the bias to grow with its texels, or flat ground speckles at low sun
  light.shadow.normalBias = Math.max(NORMAL_BIAS, ((2 * r) / SHADOW_RES[0]) * 0.9)
  const cam = light.shadow.camera
  cam.left = cam.bottom = -r
  cam.right = cam.top = r
  cam.near = Math.max(1, KEY_DIST - r - LAYOUT.diorama.glassTop)
  cam.far = KEY_DIST + r
  cam.updateProjectionMatrix()
}

export function Lighting() {
  const fogRef = useRef<THREE.Fog>(null)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const keyRef = useRef<THREE.DirectionalLight>(null)
  const fillRef = useRef<THREE.DirectionalLight>(null)

  const frame = useRef(0)
  const fitted = useRef<string | null>(null)
  useFrame(({ clock, gl, scene }) => {
    tickDay(clock.elapsedTime)
    tickSnowCover()
    tickSurfaceLight()
    // the moon / sun shadow map is the single biggest GPU cost: redraw it every few frames (3 / 4 / 6 by quality tier);
    // moving people and rides still get a shadow that follows them, only a touch less often
    gl.shadowMap.autoUpdate = false
    const place = `${rabbit.section}/${rabbit.id}`
    if (fitted.current !== place && keyRef.current) {
      fitted.current = place
      fitShadow(keyRef.current)
      frame.current = 0 // redraw now
    }
    const every = quality.level >= 2 ? 3 : quality.level === 1 ? 4 : 6
    // half as many frames when a phone idles (core/pace.ts): the shadows keep their rate
    if (frame.current++ % (pace.idle ? Math.ceil(every / 2) : every) === 0) gl.shadowMap.needsUpdate = true
    fogRef.current?.color.copy(day.fog)
    // a district has no glass case to show the sky, so the wall behind it brightens with the day instead. The gallery stays
    // dim round the whole case (its sky shows through the glass) and round a single room
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(GALLERY).lerp(day.skyLow, rabbit.section && !rabbit.id ? DAY_WALL * (1 - day.night) : 0)
    }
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
      k.position.copy(k.target.position).addScaledVector(_dir.copy(day.keyPos).normalize(), KEY_DIST)
    }
    const f = fillRef.current
    if (f) {
      f.color.copy(day.fill)
      f.intensity = day.fillI
    }
  })

  return (
    <>
      {/* fog starts past the far corner of the table at the fully zoomed-out case view (~131 m deep), so the plinth
          and case edges stay crisp against the gallery */}
      <fog ref={fogRef} attach="fog" args={[P.nightDeep, 135, 285]} />

      <hemisphereLight ref={hemiRef} args={[P.dusk, P.clayDeep, 0.95]} />
      <ambientLight ref={ambientRef} color={P.night} intensity={0.25} />

      <directionalLight
        ref={keyRef}
        castShadow
        color={P.coolLight}
        intensity={1.2}
        position={[-24, 36, -16]}
        shadow-mapSize={SHADOW_RES}
        shadow-bias={-0.0005}
      />

      <directionalLight ref={fillRef} color={P.warmLight} intensity={0.35} position={[12, 6, 14]} />

      {/* fake warm point lights near the camera focus, fed into the pencil surface pass (no real lights) */}
      <WarmLights />
    </>
  )
}
