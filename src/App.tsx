import { advance, Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { P } from './world/core/palette'
import { ACTIVE_MAP } from './world/core/mapConfig'
import { rateBounds, startPacer } from './world/core/pace'
import { quality } from './world/core/quality'
import { createTierHold } from './world/core/tierHold'
import { autoMaxDpr, useSettings } from './world/core/settings'
import { rabbit, useRabbit } from './world/core/rabbit'
import { DisplayCase } from './world/scenery/DisplayCase'
import { OverviewHub } from './world/scenery/OverviewHub'
import { SectionStage } from './world/scenery/SectionStage'
import { Snow } from './world/scenery/Snow'
import { ActiveSection } from './world/sections'
import { Npcs, SimTicker } from './world/characters/Npcs'
import { RoomStage } from './world/scenery/RoomStage'
import { CameraRig } from './world/characters/CameraRig'
import { Lighting } from './world/fx/Lighting'
import { PencilEffects } from './world/fx/PencilEffects'
import { Breath } from './world/fx/Breath'
import { Steam } from './world/fx/Steam'
import { Sky } from './world/fx/Sky'
import { SkyLanterns } from './world/fx/SkyLanterns'
import { EventFx } from './world/fx/EventFx'
import { SleighFlight } from './world/fx/SleighFlight'
import { Sights } from './world/fx/Sights'
import { AmbientAudio } from './world/fx/AmbientAudio'
import { PhotoMode } from './world/fx/PhotoMode'
import { Whispers } from './world/fx/Whispers'
import { Hud } from './ui/Hud'
import { RabbitUi } from './ui/RabbitUi'
import { debug } from './world/core/debug'
import { useWorld } from './world/core/store'

/** Dev only: hands the scene to window.__hako for the collision footprint audit. */
function SceneProbe() {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  const cam = useThree((s) => s.camera)
  useEffect(() => {
    debug.scene = scene
    debug.info = gl.info
    debug.cam = cam
  }, [scene, gl, cam])
  return null
}

const removeLoadingCard = () => document.getElementById('hako-loading')?.remove()

/** Takes down index.html's loading card once a frame has been drawn (priority 2 runs after the composer). */
function FirstFrame() {
  const frames = useRef(0)
  useFrame(() => {
    // the second frame: by then the first one is on screen
    if (frames.current < 2 && ++frames.current === 2) removeLoadingCard()
  }, 2)
  return null
}

/** A plain note instead of a blank page when WebGL or the scene fails. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    removeLoadingCard()
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="hako-paper" role="alert">
        The miniature could not be drawn. Please check your connection and reload; if it stays away, try a browser with WebGL 2 turned on.
      </div>
    )
  }
}

/** Touch-first devices start on a lighter tier (no AO / MSAA, 1.5x cap); the monitor can still raise the tier. */
const COARSE_QUERY = '(pointer: coarse)'
/** PerformanceMonitor factor a touch device starts at: inside tier 1 (0.4..0.8). */
const PHONE_FACTOR = 0.7
/** Render scale at a PerformanceMonitor factor (0..1), in steps of 0.05. */
const dprAt = (factor: number, phone: boolean) =>
  Math.round((0.75 + (autoMaxDpr(phone) - 0.75) * factor) * 20) / 20
const startDpr = (phone: boolean) => dprAt(phone ? PHONE_FACTOR : 1, phone)
const tierHold = createTierHold()
const isCoarse = () => typeof window !== 'undefined' && !!window.matchMedia?.(COARSE_QUERY).matches
if (isCoarse()) quality.level = 1

/** Tracks the primary pointer, so docking a tablet or plugging in a mouse moves between the phone and desktop tiers without a reload. */
function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(isCoarse)
  useEffect(() => {
    const mq = window.matchMedia?.(COARSE_QUERY)
    if (!mq) return
    const update = () => setCoarse(mq.matches)
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return coarse
}

export default function App() {
  // adaptive quality: PerformanceMonitor scales resolution and drops MSAA when the frame rate sags
  const PHONE = useCoarsePointer()
  const [autoDpr, setAutoDpr] = useState(() => startDpr(PHONE))
  const resolution = useSettings((s) => s.resolution)
  // a fixed render scale from the settings panel wins over the adaptive one
  const dpr = resolution === 'auto' ? autoDpr : resolution
  const [msaa, setMsaa] = useState(PHONE ? 0 : 2)
  // a pointer change re-tiers: phones start lighter, desktops restart at full until the monitor says otherwise
  useEffect(() => {
    const mq = window.matchMedia?.(COARSE_QUERY)
    if (!mq) return
    const retier = () => {
      setAutoDpr(startDpr(mq.matches))
      setMsaa(mq.matches ? 0 : 2)
      // only cap on a touch screen; the PerformanceMonitor raises it again by itself
      if (mq.matches) quality.level = Math.min(quality.level, 1)
    }
    mq.addEventListener('change', retier)
    return () => mq.removeEventListener('change', retier)
  }, [])
  const section = useRabbit((s) => s.section)
  const inside = useRabbit((s) => s.inside)
  const showDioramaCase = !section
  // sync browser tab title with the active diorama
  useEffect(() => {
    document.title = `${ACTIVE_MAP.displayName} · Hako Window`
  }, [])
  // stop rendering while the tab is hidden (the clock then resumes without a catch-up burst)
  const [hidden, setHidden] = useState(() => document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  // phones: core/pace.ts asks for the frames, fewer while nobody touches the screen. The mode itself stays the same, since
  // every change of frameloop sets the clock back to 0
  useEffect(() => (PHONE && !hidden ? startPacer((now) => advance(now)) : undefined), [PHONE, hidden])
  return (
    <SceneBoundary>
      <Canvas
        shadows="percentage"
        frameloop={hidden ? 'never' : PHONE ? 'demand' : 'always'}
        dpr={dpr}
        orthographic
        // near < 0: the ortho camera also draws what lies behind it, so the zoomed-out display case and table never clip
        camera={{ zoom: 5, position: [20, 20, 20], near: -600, far: 900 }}
        gl={{ antialias: false, stencil: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.tabIndex = 0
          gl.domElement.setAttribute('role', 'img')
          gl.domElement.setAttribute('aria-label', '3D miniature of a winter market in a glass display case')
        }}
        // a click (not a drag) on empty ground lets go of the person the camera follows
        onPointerMissed={(e) => {
          if (e.button === 0) useWorld.getState().setWatching(null)
        }}
      >
        <color attach="background" args={[P.gallery]} />
        <Suspense fallback={null}>
          {import.meta.env.DEV && <SceneProbe />}
          <SimTicker />
          <Lighting />
          <Snow />
          {showDioramaCase && <DisplayCase />}
          {!section ? (
            <OverviewHub />
          ) : (
            <>
              {!inside && <SectionStage section={section} />}
              <ActiveSection section={section}>
                <Npcs />
              </ActiveSection>
            </>
          )}
          <RoomStage />
          <CameraRig />
          <PerformanceMonitor
            // start at the tier the device starts on: drei's default of 0.5 turned the first improvement into a drop.
            // No `flipflops`: drei counts every steady window as one, so a smooth machine would hit the limit.
            // `tierHold` settles a machine that sits between two tiers instead
            key={PHONE ? 'phone' : 'desktop'}
            factor={PHONE ? PHONE_FACTOR : 1}
            bounds={rateBounds}
            onDecline={(api) => tierHold.drop(api, rabbit.section)}
            onIncline={(api) => tierHold.climb(api, rabbit.section, performance.now())}
            onChange={({ factor }) => {
              setAutoDpr(dprAt(factor, PHONE))
              setMsaa(!PHONE && factor > 0.8 ? 2 : 0)
              quality.level = factor > 0.8 ? 2 : factor > 0.4 ? 1 : 0
            }}
          />
          <Sky />
          <SkyLanterns />
          <EventFx />
          <SleighFlight />
          <Sights />
          <Breath />
          <Steam />
          <AmbientAudio />
          <Whispers />
          <PhotoMode />
          <PencilEffects multisampling={msaa} />
          <FirstFrame />
        </Suspense>
      </Canvas>
      <Hud />
      <RabbitUi />
    </SceneBoundary>
  )
}
