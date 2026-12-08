import { P } from '../core/palette'
import { WarmLights } from './WarmLights'

// Moody night lighting: a cool moon from upper-left-back casts the shadows,
// a warm hemisphere bounce keeps the toon bands readable, and a low warm fill
// lifts the shadow side so the festive colours still read.
export function Lighting() {
  return (
    <>
      {/* fog starts past the far corner of the table at the fully zoomed-out case view (~105 m deep), so the plinth
          and case edges stay crisp against the gallery */}
      <fog attach="fog" args={[P.nightDeep, 110, 260]} />

      <hemisphereLight args={[P.dusk, P.clayDeep, 0.95]} />
      <ambientLight color={P.night} intensity={0.25} />

      <directionalLight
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

      <directionalLight color={P.warmLight} intensity={0.35} position={[12, 6, 14]} />

      {/* fake warm point lights near the camera focus, fed into the pencil surface pass (no real lights) */}
      <WarmLights />
    </>
  )
}
