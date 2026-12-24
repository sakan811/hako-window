import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  duckMusic,
  setAmbienceVolume,
  setAreaMix,
  setBuskerMix,
  setInteriorMix,
  setMusicVolume,
  setMuted,
  setVolume,
  startAmbience,
  updateAmbience,
  type OutdoorAreaMix,
} from '../../audio/ambience'
import { LAYOUT } from '../core/layout'
import { useSettings } from '../core/settings'
import { useWorld } from '../core/store'
import { activeInteriorAt } from '../core/view'
import { gust } from '../core/wind'
import { buskerPerformanceAt } from '../sim/core'

type AudioSettings = {
  volume: number
  ambienceVolume?: number
  musicVolume?: number
}

function smoothFalloff(dist: number, inner: number, outer: number): number {
  if (dist <= inner) return 1
  if (dist >= outer) return 0
  const u = (outer - dist) / (outer - inner)
  return u * u * (3 - 2 * u)
}

const areaScratch: OutdoorAreaMix = { rink: 0, pond: 0, shrine: 0, sizzle: 0 }

/** Starts the soundscape on the first key or click, follows mute and volume settings, ducks the music while a person is followed, and mixes outdoor/indoor beds and busker motifs by camera focus. */
export function AmbientAudio() {
  useEffect(() => {
    const initial = useSettings.getState() as AudioSettings
    setMuted(useWorld.getState().muted)
    setVolume(initial.volume)
    setAmbienceVolume(initial.ambienceVolume ?? 1)
    setMusicVolume(initial.musicVolume ?? 1)
    const start = () => startAmbience()
    const key = (e: KeyboardEvent) => {
      startAmbience()
      if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const w = useWorld.getState()
        w.setMuted(!w.muted)
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', start)
    // a touch only counts as a user gesture once the finger lifts
    window.addEventListener('pointerup', start)
    const unsub = useWorld.subscribe((s, prev) => {
      if (s.muted !== prev.muted) setMuted(s.muted)
      if ((s.watching !== null) !== (prev.watching !== null)) duckMusic(s.watching !== null)
    })
    const unsubVolume = useSettings.subscribe((s, prev) => {
      const cur = s as AudioSettings
      const old = prev as AudioSettings
      if (cur.volume !== old.volume) setVolume(cur.volume)
      const ambCur = cur.ambienceVolume ?? 1
      const ambOld = old.ambienceVolume ?? 1
      if (ambCur !== ambOld) setAmbienceVolume(ambCur)
      const musCur = cur.musicVolume ?? 1
      const musOld = old.musicVolume ?? 1
      if (musCur !== musOld) setMusicVolume(musCur)
    })
    return () => {
      unsubVolume()
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('pointerup', start)
      unsub()
    }
  }, [])

  useFrame(({ camera, clock }) => {
    const { x, z } = useWorld.getState().focus
    const active = activeInteriorAt(x, z, camera.zoom)
    setInteriorMix(active ? active.kind : null, active ? active.weight : 0)

    // Outdoor area beds: ice rink, koi pond, shrine suzu bell, and Nakamise yatai griddle
    const rink = LAYOUT.iceRink
    const rinkDx = Math.max(0, Math.abs(x - rink.x) - rink.width / 2)
    const rinkDz = Math.max(0, Math.abs(z - rink.z) - rink.depth / 2)
    areaScratch.rink = smoothFalloff(Math.hypot(rinkDx, rinkDz), 1.5, 11)

    const pond = LAYOUT.pond
    const pondDist = Math.max(0, Math.hypot(x - pond.x, z - pond.z) - pond.r)
    areaScratch.pond = smoothFalloff(pondDist, 1.5, 12)

    const shrine = LAYOUT.shrine
    areaScratch.shrine = smoothFalloff(Math.hypot(x - shrine.x, z - shrine.z), 3, 16)

    let minYataiD2 = Infinity
    for (let i = 0; i < LAYOUT.yatai.length; i++) {
      const y = LAYOUT.yatai[i]!
      const dx = x - y.x
      const dz = z - y.z
      const d2 = dx * dx + dz * dz
      if (d2 < minYataiD2) minYataiD2 = d2
    }
    areaScratch.sizzle = smoothFalloff(Math.sqrt(minYataiD2), 3.5, 11)
    setAreaMix(areaScratch)

    // Live busker / bandstand / barrel organ motifs woven into the music box
    const perf = buskerPerformanceAt(x, z)
    setBuskerMix(perf ? perf.kind : null, perf ? perf.weight : 0)

    // louder in the market lanes than out on the hallway axis, and quieter in the far north by the river
    const lane = Math.min(1, Math.abs(x) / 8)
    const south = Math.max(0, Math.min(1, (z + 8) / 20))
    updateAmbience(x, 0.35 + 0.65 * lane * south, gust(clock.elapsedTime))
  })

  return null
}
