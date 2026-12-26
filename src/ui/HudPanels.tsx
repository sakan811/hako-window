import { useCallback, useEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react'
import { camInput, type CamButton } from '../world/core/camInput'
import { DAY_PHASES } from '../world/core/daycycle'
import { debug } from '../world/core/debug'
import { showSpot, useRabbit } from '../world/core/rabbit'
import { sightIsHere, visitSight } from '../world/core/sights'
import { POSTCARDS, useWorld, type EventWhisper, type Postcard } from '../world/core/store'
import { TourPanel } from './TourUi'
import { blurOnPointer, useDismissOnOutsideOrEsc, useDayPhaseIndex, DAY_PHASE_TITLES, useDayClockText, TOUCH_BUTTONS } from './hudHooks'
import { useDialogFocus } from './useDialogFocus'

// The smaller HUD parts: controls legend, touch buttons, postcards, whispers, tour panel.

const DESKTOP_CONTROLS: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Click a person', desc: 'follow & overhear' },
  { keys: 'Drag / WASD', desc: 'pan view' },
  { keys: 'Wheel / + − / double-click', desc: 'zoom' },
  { keys: 'Touchpad', desc: 'two fingers pan · pinch zooms' },
  { keys: 'Right- or Shift-drag / Q·E', desc: 'orbit & tilt' },
  { keys: 'Shift + scroll', desc: 'orbit & tilt' },
  { keys: 'Z·X / F·V', desc: 'quarter turn / tilt' },
  { keys: 'Click a building / I', desc: 'go inside · Esc steps back out' },
  { keys: '1–6 · [ / ] · P', desc: 'postcards · cycle · photo' },
  { keys: '0 or Home · Esc', desc: 'reset view · stop following' },
  { keys: 'T · Space', desc: 'start the tour · pause it' },
  { keys: 'M · H', desc: 'mute · hide title' },
]

/** The overview hub has no people or buildings to click, only districts. */
const HUB_CONTROLS: typeof DESKTOP_CONTROLS = [
  { keys: 'Click a district', desc: 'explore it · Esc steps back out' },
  ...DESKTOP_CONTROLS.filter((i) => !/person|building/i.test(i.keys)),
]

/** Added on a laptop that has a touch screen as well as a mouse or trackpad. */
const TOUCH_SCREEN_ROW = { keys: 'Touch', desc: 'drag, pinch and twist · tap to pick' }

/** Quiet inline mark of the time of day; icon, name and tooltip all follow the day clock (the visitor's local time by default). */
export function PhaseEmblem() {
  const i = useDayPhaseIndex()
  const clock = useDayClockText()
  const label = `${DAY_PHASES[i]!} ${clock}`
  return (
    <span className="hud-phase" title={DAY_PHASE_TITLES[i]}>
      <svg
        className="hud-phase-icon"
        width="13"
        height="13"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {(i === 0 || i === 2) && (
          <>
            <path d="M10.8 3.2a4.8 4.8 0 1 0 2 8.1 4.1 4.1 0 0 1-2-8.1Z" />
            <path d="M2.5 13.2h11" />
          </>
        )}
        {i === 1 && (
          <>
            <path d="M8 2.2l1.2 3.3 3.3 1.2-3.3 1.2L8 11.2 6.8 7.9 3.5 6.7l3.3-1.2L8 2.2Z" />
            <circle cx="12.8" cy="12" r="0.8" fill="currentColor" stroke="none" />
            <circle cx="3.4" cy="11.5" r="0.7" fill="currentColor" stroke="none" />
          </>
        )}
        {i === 3 && (
          <>
            <path d="M3 12.5h10M5 12.5a3 3 0 0 1 6 0M8 4.5v1.8M3.6 7.2l1.2 1M12.4 7.2l-1.2 1" />
          </>
        )}
        {(i === 4 || i === 5) && (
          <>
            <circle cx="8" cy="8" r="2.6" />
            <path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" />
          </>
        )}
      </svg>
      <span>{label}</span>
    </span>
  )
}

/** Controls guide of the desktop layout (compact screens show the CoachMark instead). */
export function ControlLegend({ isTouch, onHub, onClose }: { isTouch: boolean; onHub: boolean; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)
  useDismissOnOutsideOrEsc(true, ref, '.hud-legend-toggle', onClose)
  useDialogFocus(ref)
  const base = onHub ? HUB_CONTROLS : DESKTOP_CONTROLS
  const items = isTouch ? [...base, TOUCH_SCREEN_ROW] : base
  return (
    <aside className="hud-card hud-legend" ref={ref} tabIndex={-1} role="dialog" aria-label="Controls guide">
      <div className="hud-panel-head">
        <h2>Controls</h2>
        <button type="button" className="hud-close-btn" aria-label="Close controls guide" onClick={onClose}>
          ×
        </button>
      </div>
      <ul className="hud-legend-list">
        {items.map((item) => (
          <li key={item.keys}>
            <span className="hud-legend-keys">{item.keys}</span>
            <span className="hud-legend-desc">{item.desc}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

/** The tour panel as a desktop card (compact screens put it in a sheet). */
export function TourPanelCard({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useDismissOnOutsideOrEsc(true, ref, '.hud-tour-toggle', onClose)
  useDialogFocus(ref)
  return <TourPanel panelRef={ref} dialog onClose={onClose} />
}

/** How long one keyboard press of a camera button holds it. */
const KEY_STEP_MS = 250

/** On-screen camera buttons for touch screens: hold to zoom, orbit or tilt; the camera reads camInput every frame. */
export function TouchControls({ buttons = TOUCH_BUTTONS, className = '' }: { buttons?: typeof TOUCH_BUTTONS; className?: string }) {
  const press = (id: CamButton | 'reset') => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    if (id === 'reset') {
      camInput.reset = true
      return
    }
    camInput.held.add(id)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* pointer already gone: the release handlers below still clear the button */
    }
  }
  const release = (id: CamButton | 'reset') => () => {
    if (id !== 'reset') camInput.held.delete(id)
  }
  // Enter / Space (or a synthetic click) has no pointer to hold: hold the button for a short step instead.
  // Pointer clicks (detail > 0) were already handled by the pointer events.
  const steps = useRef(new Map<CamButton, number>())
  const step = (id: CamButton | 'reset') => (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (e.detail !== 0) return
    if (id === 'reset') {
      camInput.reset = true
      return
    }
    window.clearTimeout(steps.current.get(id))
    camInput.held.add(id)
    steps.current.set(
      id,
      window.setTimeout(() => camInput.held.delete(id), KEY_STEP_MS),
    )
  }
  useEffect(() => {
    const timers = steps.current
    return () => {
      for (const t of timers.values()) window.clearTimeout(t)
      for (const b of buttons) if (b.id !== 'reset') camInput.held.delete(b.id)
    }
  }, [buttons])
  return (
    <div className={`hud-touch ${className}`} role="group" aria-label="Camera controls">
      {buttons.map((b) => (
        <button
          key={b.id}
          type="button"
          className="hud-card hud-touch-btn"
          aria-label={b.label}
          onClick={step(b.id)}
          onPointerDown={press(b.id)}
          onPointerUp={release(b.id)}
          onPointerCancel={release(b.id)}
          onLostPointerCapture={release(b.id)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {b.glyph}
        </button>
      ))}
    </div>
  )
}

/** Title and close button of a desktop panel (a compact sheet brings its own). */
export function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="hud-panel-head">
      <h2>{title}</h2>
      <button type="button" className="hud-close-btn" aria-label={`Close ${title.toLowerCase()}`} onClick={onClose}>
        ×
      </button>
    </div>
  )
}

/** The curated viewpoints themselves. */
export function PostcardTray({ onPick }: { onPick?: () => void }) {
  const handleSelect = (p: Postcard, e: ReactMouseEvent<HTMLButtonElement>) => {
    blurOnPointer(e)
    if (showSpot(p)) onPick?.()
  }

  return (
    <div className="hud-postcard-tray" role="group" aria-label="Curated postcards">
      {POSTCARDS.map((p, idx) => (
        <button key={p.id} type="button" className="hud-postcard-btn" onClick={(e) => handleSelect(p, e)}>
          <kbd>{idx + 1}</kbd>
          <span className="hud-postcard-copy">
            <strong>{p.label}</strong>
            <small>{p.subtitle}</small>
          </span>
        </button>
      ))}
    </div>
  )
}

/** The postcards as a desktop panel; it stays open so several can be tried. */
export function PostcardPanel({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useDismissOnOutsideOrEsc(true, ref, '.hud-postcard-toggle', onClose)
  useDialogFocus(ref)
  return (
    <div className="hud-card hud-postcards" ref={ref} role="dialog" tabIndex={-1} aria-label="Postcards">
      <PanelHead title="Postcards" onClose={onClose} />
      <PostcardTray />
    </div>
  )
}

/** How much longer a whisper stays once the pointer or focus leaves it. */
const WHISPER_LINGER_MS = 4000

/** Brief, quiet handwritten toast emitted on timed evening beats. */
export function WhisperToast({ whisper, raised, compact = false }: { whisper: EventWhisper; raised: boolean; compact?: boolean }) {
  // while the pointer or keyboard focus is on the toast it never expires (tickEvents reads the same expiresAt)
  const hold = useRef({ hover: false, focus: false })
  const setHold = useCallback((key: 'hover' | 'focus', on: boolean) => {
    hold.current[key] = on
    const held = hold.current.hover || hold.current.focus
    const cur = useWorld.getState().eventWhisper
    if (!cur || held === (cur.expiresAt === Infinity)) return
    useWorld.getState().setEventWhisper({ ...cur, expiresAt: held ? Infinity : Date.now() + WHISPER_LINGER_MS })
  }, [])
  // unmounted while held (photo mode): let it expire again
  useEffect(
    () => () => {
      setHold('hover', false)
      setHold('focus', false)
    },
    [setHold],
  )

  useEffect(() => {
    if (whisper.expiresAt === Infinity) return
    const remaining = Math.max(0, whisper.expiresAt - Date.now())
    const timer = window.setTimeout(() => {
      const cur = useWorld.getState().eventWhisper
      if (cur && cur.expiresAt === whisper.expiresAt) useWorld.getState().setEventWhisper(null)
    }, remaining + 80)
    return () => window.clearTimeout(timer)
  }, [whisper])

  // they may have left since it began
  useRabbit((s) => `${s.section}/${s.inside}`)
  const here = whisper.here && (!whisper.sight || sightIsHere(whisper.sight))

  const handleInspect = (e: ReactMouseEvent<HTMLButtonElement>) => {
    blurOnPointer(e)
    if (whisper.sight) {
      useWorld.getState().setEventWhisper(null)
      visitSight(whisper.sight, debug.clockT)
      return
    }
    if (showSpot({ x: whisper.x, z: whisper.z, zoom: whisper.zoom })) useWorld.getState().setEventWhisper(null)
  }

  const handleDismiss = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    blurOnPointer(e)
    useWorld.getState().setEventWhisper(null)
  }

  return (
    <div
      key={`${whisper.id}-${whisper.text}`}
      className={`hud-card hud-whisper${raised ? ' is-above-caption' : ''}`}
      onPointerEnter={() => setHold('hover', true)}
      onPointerLeave={() => setHold('hover', false)}
      onFocus={() => setHold('focus', true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHold('focus', false)
      }}
    >
      <button type="button" className="hud-whisper-main" onClick={handleInspect}>
        <span className="hud-whisper-text">{whisper.text}</span>
        <span className="hud-whisper-cue">
          <span className="hud-whisper-dot" aria-hidden="true" />
          {here ? 'happening here now' : `${compact ? 'Tap' : 'Click'} to ${whisper.sight ? 'go and see' : 'glide closer'}`}
        </span>
      </button>
      <button type="button" className="hud-close-btn" aria-label="Dismiss whisper" onClick={handleDismiss}>
        ×
      </button>
    </div>
  )
}
