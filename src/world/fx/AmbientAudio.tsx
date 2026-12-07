import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { duckMusic, setMuted, setVolume, startAmbience, updateAmbience } from '../../audio/ambience'
import { useSettings } from '../core/settings'
import { useWorld } from '../core/store'
import { gust } from '../core/wind'

/** Starts the soundscape on the first key or click, follows the mute flag, ducks the music while a person is followed, and mixes the crowd by camera focus. */
export function AmbientAudio() {
  useEffect(() => {
    setVolume(useSettings.getState().volume)
    const start = () => startAmbience()
    const key = (e: KeyboardEvent) => {
      startAmbience()
      if (e.code === 'KeyM' && !e.repeat) {
        const w = useWorld.getState()
        w.setMuted(!w.muted)
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', start)
    const unsub = useWorld.subscribe((s, prev) => {
      if (s.muted !== prev.muted) setMuted(s.muted)
      if ((s.watching !== null) !== (prev.watching !== null)) duckMusic(s.watching !== null)
    })
    const unsubVolume = useSettings.subscribe((s, prev) => {
      if (s.volume !== prev.volume) setVolume(s.volume)
    })
    return () => {
      unsubVolume()
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', start)
      unsub()
    }
  }, [])

  useFrame(({ clock }) => {
    const { x, z } = useWorld.getState().focus
    // louder in the market lanes than out on the hallway axis, and quieter in the far north by the river
    const lane = Math.min(1, Math.abs(x) / 8)
    const south = Math.max(0, Math.min(1, (z + 8) / 20))
    updateAmbience(x, 0.35 + 0.65 * lane * south, gust(clock.elapsedTime))
  })

  return null
}
