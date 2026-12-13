/**
 * The optional hands-free tour: after a while without input the camera follows one person after another, preferring
 * chats and performances. Any key, pointer or wheel input ends it and leaves the camera where it is.
 */
import { useEffect, useState } from 'react'
import { camInput } from '../world/core/camInput'
import { debug } from '../world/core/debug'
import { useWorld } from '../world/core/store'
import { sim } from '../world/sim/core'
import { listHappenings } from '../world/sim/happening'

export const TOUR_IDLE_S = 45
/** How long the tour stays with one person. */
const DWELL_MS = 24000
const POLL_MS = 500
/** Close enough to see faces and gestures; CameraRig goes closer by itself for people indoors. */
const TOUR_ZOOM = 48
/** People visited this recently are passed over. */
const RECENT = 6
const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const

const pick = <T,>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)]

function nextPerson(recent: readonly string[]): string | undefined {
  const fresh = (id: string) => !recent.includes(id)
  const happening = pick(listHappenings().map((h) => h.leadId).filter(fresh))
  if (happening) return happening
  const around = [...sim.agents.values()].filter((a) => !a.gone && !a.ride).map((a) => a.id)
  return pick(around.filter(fresh)) ?? pick(around)
}

/** Runs the tour while `enabled`; returns whether it is showing someone now. */
export function useIdleTour(enabled: boolean): boolean {
  const [touring, setTouring] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let lastInput = performance.now()
    let running = false
    // the person the tour last chose: after the visitor takes over they may still be followed
    let chosen: string | null = null
    let since = 0
    const recent: string[] = []

    const stop = () => {
      if (!running) return
      running = false
      setTouring(false)
    }
    const onInput = () => {
      lastInput = performance.now()
      stop()
    }
    const tick = () => {
      const now = performance.now()
      if (document.hidden) {
        lastInput = now
        return
      }
      const w = useWorld.getState()
      // someone else is being followed: that was not the tour's doing, so leave them be
      if (w.watching !== null && w.watching !== chosen) {
        stop()
        lastInput = now
        return
      }
      if (!running && now - lastInput < (debug.tourIdleS ?? TOUR_IDLE_S) * 1000) return
      if (running && w.watching === chosen && now - since < DWELL_MS) return
      const id = nextPerson(recent)
      if (!id) return
      recent.push(id)
      if (recent.length > RECENT) recent.shift()
      chosen = id
      since = now
      running = true
      setTouring(true)
      w.setWatching(id)
      camInput.zoomTo = TOUR_ZOOM
    }

    for (const type of INPUTS) window.addEventListener(type, onInput, { capture: true, passive: true })
    const timer = window.setInterval(tick, POLL_MS)
    return () => {
      window.clearInterval(timer)
      for (const type of INPUTS) window.removeEventListener(type, onInput, { capture: true })
      stop()
    }
  }, [enabled])

  return touring
}
