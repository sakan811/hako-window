import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Suspense, useEffect, useState } from 'react'
import { P } from './world/core/palette'
import { quality } from './world/core/quality'
import { Scenery } from './world/scenery'
import { Props } from './world/props'
import { Player } from './world/characters/Player'
import { Npcs } from './world/characters/Npcs'
import { CameraRig } from './world/characters/CameraRig'
import { Lighting } from './world/fx/Lighting'
import { PencilEffects } from './world/fx/PencilEffects'
import { Breath } from './world/fx/Breath'
import { Steam } from './world/fx/Steam'
import { Footprints } from './world/fx/Footprints'
import { AmbientAudio } from './world/fx/AmbientAudio'
import { ClickToMove } from './world/fx/ClickToMove'
import { PhotoMode } from './world/fx/PhotoMode'
import { Whispers } from './world/fx/Whispers'
import { Hud } from './ui/Hud'

export default function App() {
  // adaptive quality: PerformanceMonitor scales resolution and drops MSAA when the frame rate sags
  const [dpr, setDpr] = useState(1.5)
  const [msaa, setMsaa] = useState(4)
  // stop rendering while the tab is hidden (the clock then resumes without a catch-up burst)
  const [hidden, setHidden] = useState(() => document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return (
    <>
      <Canvas
        shadows
        frameloop={hidden ? 'never' : 'always'}
        dpr={dpr}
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
          <PerformanceMonitor
            flipflops={3}
            onChange={({ factor }) => {
              setDpr(Math.round((0.75 + 1.25 * factor) * 20) / 20)
              setMsaa(factor > 0.8 ? 4 : 0)
              quality.level = factor > 0.8 ? 2 : factor > 0.4 ? 1 : 0
            }}
            onFallback={() => {
              setDpr(0.75)
              setMsaa(0)
              quality.level = 0
            }}
          />
          <Footprints />
          <Breath />
          <Steam />
          <AmbientAudio />
          <ClickToMove />
          <Whispers />
          <PhotoMode />
          <PencilEffects multisampling={msaa} />
        </Suspense>
      </Canvas>
      <Hud />
    </>
  )
}
