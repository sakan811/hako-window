import { useSyncExternalStore } from 'react'
import { useWorld } from '../world/core/store'
import { nearestInterior, peek, togglePeek } from '../world/core/view'

type PeekState = { near: boolean; on: boolean }

let state: PeekState = { near: false, on: false }
const listeners = new Set<() => void>()
let timer = 0

/** Re-read the camera focus; swaps `state` (and tells subscribers) only when something changed. */
function refresh() {
  const f = useWorld.getState().focus
  const near = nearestInterior(f.x, f.z) !== null
  if (state.near === near && state.on === peek.on) return
  state = { near, on: peek.on }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  if (listeners.size === 1) {
    refresh()
    timer = window.setInterval(refresh, 250)
  }
  return () => {
    listeners.delete(l)
    if (listeners.size === 0) window.clearInterval(timer)
  }
}

const toggle = () => {
  useWorld.getState().setWatching(null)
  togglePeek()
  refresh()
}

/**
 * Look-inside toggle: whether a building is near the camera focus and whether it is open. One shared 250 ms poll
 * serves the touch fab and the desktop pill, so both always agree.
 */
export function usePeek() {
  const s = useSyncExternalStore(subscribe, () => state)
  return { ...s, toggle }
}
