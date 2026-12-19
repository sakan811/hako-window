import { useSyncExternalStore } from 'react'
import { useWorld } from '../world/core/store'
import { nearestInterior } from '../world/core/interiors'
import { rabbit, toggleInterior, useRabbit } from '../world/core/rabbit'

type PeekState = { near: boolean; on: boolean; name: string }

let state: PeekState = { near: false, on: false, name: '' }
const listeners = new Set<() => void>()
let timer = 0
let unsub: (() => void) | null = null

/** Re-read the camera focus; swaps `state` (and tells subscribers) only when something changed. */
function refresh() {
  const f = useWorld.getState().focus
  const here = rabbit.id ? useRabbit.getState().inside : ''
  const b = rabbit.id ? null : nearestInterior(f.x, f.z)
  const next: PeekState = { near: b !== null, on: here !== '', name: b?.name ?? '' }
  if (state.near === next.near && state.on === next.on && state.name === next.name) return
  state = next
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  if (listeners.size === 1) {
    refresh()
    timer = window.setInterval(refresh, 250)
    unsub = useRabbit.subscribe(refresh)
  }
  return () => {
    listeners.delete(l)
    if (listeners.size === 0) {
      window.clearInterval(timer)
      unsub?.()
    }
  }
}

const toggle = () => {
  useWorld.getState().setWatching(null)
  toggleInterior()
  refresh()
}

/**
 * Rabbit-hole toggle: whether a building is near the camera focus (so the button can offer "go inside") and whether you are
 * inside one. One shared 250 ms poll serves the touch fab and the desktop pill, so both always agree.
 */
export function usePeek() {
  const s = useSyncExternalStore(subscribe, () => state)
  return { ...s, toggle }
}
