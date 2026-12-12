import { useEffect, useState } from 'react'
import { useWorld } from '../world/core/store'
import { nearestInterior, peek, togglePeek } from '../world/core/view'

/** Look-inside toggle: polls whether a building is near the camera focus and whether it is open. Used by touch fab and desktop pill. */
export function usePeek() {
  const [state, setState] = useState({ near: false, on: false })
  useEffect(() => {
    const tick = () => {
      const f = useWorld.getState().focus
      const near = nearestInterior(f.x, f.z) !== null
      setState((s) => (s.near === near && s.on === peek.on ? s : { near, on: peek.on }))
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [])
  const toggle = () => {
    const w = useWorld.getState()
    w.setWatching(null)
    togglePeek()
    setState((s) => ({ ...s, on: peek.on }))
  }
  return { ...state, toggle }
}
