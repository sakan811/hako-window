/**
 * Touch / compact-screen chrome for the HUD: bottom sheets, the dock, the floating view controls and the gesture
 * coach mark. Hud.tsx decides when to use them and fills them with the same panels the desktop layout shows.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { camInput } from '../world/core/camInput'
import { useDialogFocus } from './useDialogFocus'
import { usePeek } from './usePeek'
import './TouchHud.css'

/** Short landscape screens: sheets come in from the right and the dock stands as a side rail (see TouchHud.css). */
const SIDE_QUERY = '(max-height: 500px) and (orientation: landscape)'
/** Drag the grab handle this far (px) to close a sheet. */
const SWIPE_CLOSE_PX = 70

/**
 * A modal sheet over a scrim: closed by the scrim, the close button, Escape or swiping the handle away.
 * Without `title` the children bring their own header and close button.
 */
export function Sheet({
  title,
  label,
  onClose,
  children,
}: {
  title?: string
  /** accessible name of a sheet without a title */
  label?: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; side: boolean; d: number } | null>(null)

  useDialogFocus(ref)

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const sheet = ref.current
      if (e.code === 'Tab' && sheet) {
        // the sheet is modal: Tab goes round inside it, not on to the dock behind the scrim
        const stops = [...sheet.querySelectorAll<HTMLElement>('button, input, select, a[href]')].filter((el) => !el.matches(':disabled') && el.getClientRects().length > 0)
        const now = document.activeElement
        const inside = sheet.contains(now) && now !== sheet
        const edge = e.shiftKey ? stops[0] : stops[stops.length - 1]
        if (!inside || now === edge) {
          e.preventDefault()
          ;(e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus()
        }
        return
      }
      if (e.code !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [onClose])

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    drag.current = { x: e.clientX, y: e.clientY, side: window.matchMedia(SIDE_QUERY).matches, d: 0 }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* pointer already gone */
    }
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = drag.current
    if (!s || !ref.current) return
    s.d = Math.max(0, s.side ? e.clientX - s.x : e.clientY - s.y)
    ref.current.style.transform = s.side ? `translateX(${s.d}px)` : `translateY(${s.d}px)`
  }
  const up = () => {
    const s = drag.current
    drag.current = null
    if (!s) return
    if (s.d > SWIPE_CLOSE_PX) onClose()
    else if (ref.current) ref.current.style.transform = ''
  }

  return (
    <>
      <div className="hud-scrim" onClick={onClose} aria-hidden="true" />
      <div className="hud-card hud-sheet" ref={ref} role="dialog" aria-modal="true" aria-label={title ?? label} tabIndex={-1}>
        <div
          className="hud-sheet-grip"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <span className="hud-sheet-handle" aria-hidden="true" />
          {title && (
            <div className="hud-sheet-head">
              <h2>{title}</h2>
              <button type="button" className="hud-close-btn" aria-label={`Close ${title}`} onClick={onClose}>
                ×
              </button>
            </div>
          )}
        </div>
        {children}
      </div>
    </>
  )
}

export function DockButton({
  label,
  className = '',
  onClick,
  children,
}: {
  label: string
  className?: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" className={`hud-dock-btn ${className}`} onClick={onClick}>
      {children}
      <span>{label}</span>
    </button>
  )
}

/** Floating recenter button, plus a toggle for the hold buttons (the one-finger alternative to the gestures). */
export function ViewControls({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const inside = usePeek()
  return (
    <div className="hud-tools">
      {open && children}
      <div className="hud-fabs">
        <button
          type="button"
          className="hud-card hud-fab"
          aria-label="View controls"
          aria-expanded={open}
          aria-pressed={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 1.5v13M1.5 8h13M6 3.5l2-2 2 2M6 12.5l2 2 2-2M3.5 6l-2 2 2 2M12.5 6l2 2-2 2" />
          </svg>
        </button>
        {(inside.near || inside.on) && (
          <button
            type="button"
            className="hud-card hud-fab hud-fab-inside"
            aria-label={inside.on ? 'Step back outside' : 'Go inside the nearest building'}
            aria-pressed={inside.on}
            onClick={inside.toggle}
          >
            <svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 7.5 8 2.5l6 5M3.5 6.5V13.5h9V6.5M6.5 13.5v-3.5h3v3.5" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className="hud-card hud-fab"
          aria-label="Recenter view"
          onClick={() => {
            camInput.reset = true
          }}
        >
          <svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="8" cy="8" r="4.5" />
            <circle cx="8" cy="8" r="1.4" fill="currentColor" />
            <path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15" />
          </svg>
        </button>
      </div>
    </div>
  )
}

const GESTURES: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Drag', desc: 'move around' },
  { keys: 'Pinch · double-tap', desc: 'zoom' },
  { keys: 'Tap a district or building', desc: 'go inside; House button steps out' },
  { keys: 'Twist two fingers', desc: 'orbit' },
  { keys: 'Two fingers up/down', desc: 'tilt' },
  { keys: 'Tap a person', desc: 'follow & overhear' },
]

/** One-time list of the touch gestures; re-opened from the settings sheet. */
export function CoachMark({ onDismiss }: { onDismiss: () => void }) {
  return (
    <aside className="hud-card hud-coach" aria-label="Touch gestures">
      <h2>Look around</h2>
      <ul className="hud-legend-list">
        {GESTURES.map((g) => (
          <li key={g.keys}>
            <span className="hud-legend-keys">{g.keys}</span>
            <span className="hud-legend-desc">{g.desc}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="hud-coach-ok" onClick={onDismiss}>
        Got it
      </button>
    </aside>
  )
}
