import { useEffect } from 'react'
import { useWorld } from '../world/core/store'
import { endTour, holdTour, nextStop, prevStop, startTour, toggleTour, useTour } from '../world/core/tour'

const usesKeys = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest('button, input, select, textarea, a[href], [contenteditable]'))

/**
 * T starts or pauses the tour. While it runs: Space pauses, [ and ] step, Esc ends it. (Moving the camera steps off it: core/tour.ts.)
 * `covered`: a panel is open, which holds the tour; `uncover` closes it.
 */
export function useTourInput(covered: boolean, uncover: () => void) {
  const mode = useTour((s) => s.mode)
  const running = mode === 'playing' || mode === 'paused'

  useEffect(() => {
    holdTour(covered)
    return () => holdTour(false)
  }, [covered])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || useWorld.getState().photo) return
      const act = (f: () => void) => {
        e.preventDefault()
        e.stopPropagation()
        f()
      }
      // a letter in a text field is no shortcut
      if (e.code === 'KeyT' && !(e.target instanceof Element && e.target.closest('input[type=search]'))) {
        const s = useTour.getState()
        if (covered) uncover()
        act(() => (s.mode === 'off' ? startTour(s.index) : toggleTour()))
        return
      }
      if (!running || covered) return
      if (e.code === 'Escape') act(endTour)
      else if (e.code === 'BracketLeft') act(prevStop)
      else if (e.code === 'BracketRight') act(nextStop)
      else if (e.code === 'Space' && !usesKeys(e.target)) act(toggleTour)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [running, covered, uncover])
}
