import { useEffect, useRef } from 'react'

const depthOf = (state: unknown): number => {
  const n = (state as { hako?: unknown } | null)?.hako
  return typeof n === 'number' ? n : 0
}

/**
 * Makes the phone's own Back (button or edge swipe) go one step out of what is open instead of off the site. The browser
 * history holds one entry per open layer: `depth` is how many are open, `stepBack` closes the top one.
 */
export function useSystemBack(depth: number, stepBack: () => void) {
  const want = useRef(depth)
  const step = useRef(stepBack)
  const sync = useRef(() => {})
  // our own history.go is under way: its popstate is no wish of the visitor's. A ref, so a second mount does not go again
  const going = useRef(false)
  useEffect(() => {
    step.current = stepBack
  }, [stepBack])

  useEffect(() => {
    // the entry the browser is on; a reload may start in the middle
    let at = depthOf(history.state)
    const push = () => {
      at += 1
      history.pushState({ hako: at }, '')
    }
    sync.current = () => {
      if (going.current) return
      while (at < want.current) push()
      if (at > want.current) {
        going.current = true
        history.go(want.current - at)
      }
    }
    const onPop = (e: PopStateEvent) => {
      at = depthOf(e.state)
      if (going.current) {
        going.current = false
        sync.current()
      } else if (at < want.current) {
        // The entry comes straight back and goes again once the layer has closed. A district takes a moment to fold away, and
        // the end of the tour uncovers the district under it: a second Back must find an entry here, not leave the site
        push()
        step.current()
      } else sync.current()
    }
    window.addEventListener('popstate', onPop)
    sync.current()
    return () => {
      window.removeEventListener('popstate', onPop)
      sync.current = () => {}
    }
  }, [])

  useEffect(() => {
    want.current = depth
    sync.current()
  }, [depth])
}
