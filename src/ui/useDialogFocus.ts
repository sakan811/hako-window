import { useEffect, type RefObject } from 'react'

/** A panel or sheet takes focus when it opens and hands it back when it closes (unless something else has taken it meanwhile). */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    if (!active) return
    const before = document.activeElement
    const panel = ref.current
    panel?.focus({ preventScroll: true })
    return () => {
      const now = document.activeElement
      if (before instanceof HTMLElement && before.isConnected && (now === document.body || panel?.contains(now))) {
        before.focus({ preventScroll: true })
      }
    }
  }, [ref, active])
}
