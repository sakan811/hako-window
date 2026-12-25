/**
 * Touch / compact-screen chrome for the HUD: bottom sheets, the dock, the floating view controls and the gesture
 * coach mark. Hud.tsx decides when to use them and fills them with the same panels the desktop layout shows.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { camInput } from '../world/core/camInput'
import { DoorIcon, ResetIcon, TourIcon } from './icons'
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
        {inside.near && (
          <button type="button" className="hud-card hud-fab hud-fab-inside" aria-label={`Go inside ${inside.name}`} onClick={inside.toggle}>
            <DoorIcon size={22} />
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
          <ResetIcon size={22} />
        </button>
      </div>
    </div>
  )
}

const GESTURES: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Tap', desc: 'go inside, or follow a person' },
  { keys: 'Drag', desc: 'move around' },
  { keys: 'Pinch · twist', desc: 'zoom and turn' },
  { keys: 'Two fingers up', desc: 'tilt' },
  { keys: 'Tap, then drag', desc: 'zoom with one finger' },
]

/** The welcome of a first visit: the touch gestures, and the tour for whoever would rather be shown. Re-opened from the settings sheet. */
export function CoachMark({ minutes, resume, onTour, onDismiss }: { minutes: number; resume: boolean; onTour: () => void; onDismiss: () => void }) {
  return (
    <aside className="hud-card hud-coach" aria-label="Welcome">
      <h2>Welcome to Fuyu Market</h2>
      <ul className="hud-legend-list">
        {GESTURES.map((g) => (
          <li key={g.keys}>
            <span className="hud-legend-keys">{g.keys}</span>
            <span className="hud-legend-desc">{g.desc}</span>
          </li>
        ))}
      </ul>
      <div className="hud-coach-actions">
        <button type="button" className="hud-primary-btn" onClick={onTour}>
          <TourIcon size={18} />
          {resume ? 'Carry on with the tour' : 'Take the tour'} · {minutes} min
        </button>
        <button type="button" className="hud-coach-ok" onClick={onDismiss}>
          Look around
        </button>
      </div>
    </aside>
  )
}
