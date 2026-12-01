import { P } from '../core/palette'

// Moody night lighting: a cool moon from upper-left-back casts the shadows,
// a warm hemisphere bounce keeps the toon bands readable, and a low warm fill
// lifts the shadow side so the festive colours still read.
export function Lighting() {
  return (
    <>
      <fog attach="fog" args={[P.nightDeep, 40, 110]} />

      <hemisphereLight args={[P.dusk, '#5a3f2e', 0.9]} />
      <ambientLight color={P.night} intensity={0.25} />

      <directionalLight
        castShadow
        color={P.coolLight}
        intensity={1.1}
        position={[-24, 36, -16]}
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={1}
        shadow-camera-far={130}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />

      <directionalLight color={P.warmLight} intensity={0.35} position={[12, 6, 14]} />
    </>
  )
}
