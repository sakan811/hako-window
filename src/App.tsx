import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { P } from './world/core/palette'
import { Scenery } from './world/scenery'
import { Props } from './world/props'
import { Player } from './world/characters/Player'
import { Npcs } from './world/characters/Npcs'
import { CameraRig } from './world/characters/CameraRig'
import { Lighting } from './world/fx/Lighting'
import { PencilEffects } from './world/fx/PencilEffects'
import { Footprints } from './world/fx/Footprints'
import { AmbientAudio } from './world/fx/AmbientAudio'
import { ClickToMove } from './world/fx/ClickToMove'
import { PhotoMode } from './world/fx/PhotoMode'
import { Whispers } from './world/fx/Whispers'
import { Hud } from './ui/Hud'

export default function App() {
  return (
    <>
      <Canvas
        shadows
        dpr={[1, 2]}
        orthographic
        camera={{ zoom: 38, position: [20, 20, 20], near: 0.1, far: 300 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[P.nightDeep]} />
        <Suspense fallback={null}>
          <Lighting />
          <Scenery />
          <Props />
          <Npcs />
          <Player />
          <CameraRig />
          <Footprints />
          <AmbientAudio />
          <ClickToMove />
          <Whispers />
          <PhotoMode />
          <PencilEffects />
        </Suspense>
      </Canvas>
      <Hud />
    </>
  )
}
