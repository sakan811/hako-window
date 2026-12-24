import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { blip, voicePitch } from '../audio/ambience'
import { camInput, type CamButton } from '../world/core/camInput'
import { debug } from '../world/core/debug'
import { LAYOUT } from '../world/core/layout'
import { P } from '../world/core/palette'
import {
  DAY_PHASES,
  dayPhaseAt,
  dayHours,
  dayPosition,
  formatHours,
  setDayHour,
  syncDayToReal,
  selectDayPhase,
  setDayLocked,
  switchChristmas,
  useDayControl,
} from '../world/core/daycycle'
import { isChristmas } from '../world/core/christmas'
import { CHRISTMAS_MOMENTS, playMoment } from '../world/core/moments'
import { marketPhase } from '../world/core/phase'
import { playSight, randomSight, sightSection, sightTime, sightWhere, SIGHTS, suits, visitSight, type Sight } from '../world/core/sights'
import { motion } from '../world/core/motion'
import { regionAt, type Region } from '../world/core/regions'
import {
  AUTO_MAX_DPR,
  RESOLUTION_STEPS,
  useSettings,
  type CaptionSize,
  type ParticleDensity,
} from '../world/core/settings'
import { POSTCARDS, useWorld, type EventWhisper, type Postcard } from '../world/core/store'
import { findNpc, linesForPhase, NPCS, type NpcDef } from '../world/characters/npcData'
import { moodOf, sim } from '../world/sim/core'
import { INTERIORS, type InteriorKind } from '../world/core/interiors'
import { FOLLOW_ZOOM, enterInterior, enterSection, followPerson, leaveSection, rabbit, showSpot, useRabbit } from '../world/core/rabbit'
import { SECTIONS, sectionDef, sectionForInterior, type SectionId } from '../world/core/sections'
import { interiorDef } from '../world/core/interiors'
import { listHappenings } from '../world/sim/happening'
import { CoachMark, DockButton, Sheet, ViewControls } from './TouchHud'
import { TOUR_IDLE_S, useIdleTour } from './useIdleTour'
import { useDialogFocus } from './useDialogFocus'
import { usePeek } from './usePeek'
import './Hud.css'

const TYPE_MS = 24
/** An overheard line stays up this long after it has finished typing (plus a little per letter). */
const HOLD_MS = 2200
const HOLD_PER_CHAR_MS = 35
/** Touch or narrow screens get the compact HUD layout. */
const COMPACT_QUERY = '(pointer: coarse), (max-width: 680px)'
/** How often the title card checks which area the camera looks at. */
const REGION_POLL_MS = 250
/** How often the HUD gently checks the evening phase (0..2). */
const PHASE_POLL_MS = 1000
/** How often the Residents tab refreshes agent status while open. */
const RESIDENT_POLL_MS = 1000
/** Wait this long after mount, so the scene is visible before the idle countdown starts. */
const TITLE_DELAY_MS = 3000
/** The title card collapses to its small form this long after the delay, or on the first key press. */
const TITLE_IDLE_MS = 8000
const LEGEND_STORAGE_KEY = 'hako-window.legend.dismissed'
/** Picking something from the "Now" list zooms to this. */
/** Touch and narrow screens get the dock-and-sheets layout (TouchHud.tsx); everything else the desktop cards. */
/** On compact screens the title chip shrinks to one line this soon. */
const COMPACT_TITLE_IDLE_MS = 2000
const HINT_STORAGE_KEY = 'hako-window.hint.dismissed'
const COACH_STORAGE_KEY = 'hako-window.coach.dismissed'

/** Bare modifier presses (e.g. Shift for a fast pan) do not count as interaction. */
const MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
])

type EveningPhase = 0 | 1 | 2
type PamphletTab = 'strips' | 'interiors' | 'residents' | 'now'
type StripKind = Region['strip']

const PARTICLE_DENSITY_OPTIONS: ReadonlyArray<{ value: ParticleDensity; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const CAPTION_SIZE_OPTIONS: ReadonlyArray<{ value: CaptionSize; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
]

const TOUCH_CONTROLS: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Drag', desc: 'pan around' },
  { keys: 'Pinch · double-tap', desc: 'zoom (out to the whole case)' },
  { keys: 'Twist · side buttons', desc: 'orbit, tilt, reset' },
  { keys: 'Tap person', desc: 'follow & overhear' },
]

const DESKTOP_CONTROLS: ReadonlyArray<{ keys: string; desc: string }> = [
  { keys: 'Click a person', desc: 'follow & overhear' },
  { keys: 'Drag / WASD', desc: 'pan view' },
  { keys: 'Right- or Shift-drag / Q·R', desc: 'orbit & tilt' },
  { keys: 'Wheel / + − / double-click', desc: 'zoom' },
  { keys: 'Click a building / I', desc: 'go inside · Esc steps back out' },
  { keys: '1–6 · [ / ] · P', desc: 'postcards · cycle · photo' },
  { keys: 'Home · Esc', desc: 'reset view · stop following' },
  { keys: 'M · H', desc: 'mute · hide title' },
]

/** The overview hub has no people or buildings to click, only districts. */
const hubControls = (items: typeof DESKTOP_CONTROLS, verb: string) => [
  { keys: `${verb} a district`, desc: 'explore it · Esc steps back out' },
  ...items.filter((i) => !/person|building/i.test(i.keys)),
]
const TOUCH_HUB_CONTROLS = hubControls(TOUCH_CONTROLS, 'Tap')
const DESKTOP_HUB_CONTROLS = hubControls(DESKTOP_CONTROLS, 'Click')

interface InteriorEntry {
  id: string
  kind: InteriorKind
  name: string
  /** The district it stands in, as the overview names it. */
  strip: string
  x: number
  z: number
}

interface ResidentEntry {
  id: string
  name: string
  strip: StripKind
  regionName: string
  activity: string
}

/** Every building you can go into (core/interiors.ts), listed west to east; the strip comes from where it stands. */
const INTERIOR_BLURB: Record<InteriorKind, string> = {
  hearth: 'A warm hearth room',
  tavern: 'Counter, stools and lamplight',
  shop: 'Shelves and a till',
  hall: 'A big room of its own',
}

const INTERIOR_ENTRIES: readonly InteriorEntry[] = INTERIORS.filter((d) => d.enterable)
  .map((d) => {
    const name = d.name.replace(/^the /i, '')
    const strip = sectionDef(sectionForInterior(d.id))?.name ?? 'Hallway'
    return { id: d.id, kind: d.kind, name: name.charAt(0).toUpperCase() + name.slice(1), strip, x: d.x, z: d.z }
  })
  .sort((a, b) => a.x - b.x)

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const n = Number.parseInt(full, 16)
  if (!Number.isFinite(n)) return `rgba(31, 40, 36, ${alpha})`
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function syncPaletteCssVars(): void {
  const root = document.documentElement.style
  const vars: Record<string, string> = {
    '--p-beige': P.beige,
    '--p-cream': P.cream,
    '--p-snow': P.snow,
    '--p-sage-mist': P.sageMist,
    '--p-tea-green': P.teaGreen,
    '--p-tangerine': P.tangerine,
    '--p-clay': P.clay,
    '--p-clay-deep': P.clayDeep,
    '--p-clay-light': P.clayLight,
    '--p-dusty-green': P.dustyGreen,
    '--p-dusk': P.dusk,
    '--p-night': P.night,
    '--p-night-deep': P.nightDeep,
    '--p-gallery': P.gallery,
    '--p-wood-dark': P.woodDark,
    '--p-cocoa': P.cocoa,
    '--p-stone-shade': P.stoneShade,
    '--p-iron': P.iron,
    '--p-gold-light': P.goldLight,
    '--p-ink': P.galleryFloor,
    '--p-border': P.woodDark,
    '--p-shadow': hexToRgba(P.gallery, 0.45),
    '--p-shadow-deep': hexToRgba(P.gallery, 0.25),
  }
  for (const [key, value] of Object.entries(vars)) {
    root.setProperty(key, value)
  }
}

function readPhase(): EveningPhase {
  const raw = marketPhase(debug.clockT)
  return (((raw % 3) + 3) % 3) as EveningPhase
}

function readDismissed(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function writeDismissed(key: string, dismissed: boolean): void {
  try {
    localStorage.setItem(key, dismissed ? '1' : '0')
  } catch {
    /* private mode or storage full */
  }
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const touchPts = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0
  return coarse || touchPts
}

function readResidentsSnapshot(): ResidentEntry[] {
  return NPCS.filter((npc) => !sim.agents.get(npc.id)?.gone).map((npc) => {
    const agent = sim.agents.get(npc.id)
    const fallbackPt = npc.route.kind === 'idle' ? npc.route : (npc.route.points[0] ?? { x: 0, z: 0 })
    const region = regionAt(agent ? agent.x : fallbackPt.x, agent ? agent.z : fallbackPt.z)
    const activity = agent?.status || (npc.route.kind === 'idle' ? 'at their spot' : 'strolling')
    return {
      id: npc.id,
      name: npc.name,
      strip: region.strip,
      regionName: region.name,
      activity,
    }
  })
}

function blurOnPointer(e: ReactMouseEvent<HTMLElement>): void {
  if (e.detail > 0) e.currentTarget.blur()
}

/** Closes an open floating card on capture-phase Escape (without unfollowing) or on click outside. */
function useDismissOnOutsideOrEsc(
  active: boolean,
  ref: React.RefObject<HTMLElement | null>,
  toggleSelector: string,
  onClose: () => void,
) {
  useEffect(() => {
    if (!active) return
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      // inside a compact sheet, the sheet and its scrim do the dismissing
      if (ref.current && t && !ref.current.contains(t) && !t.closest(`${toggleSelector}, .hud-sheet, .hud-scrim`)) onClose()
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('pointerdown', down)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('pointerdown', down)
    }
  }, [active, ref, toggleSelector, onClose])
}

/**
 * Title card state: collapsed (title only) after TITLE_DELAY_MS + TITLE_IDLE_MS or the first key press,
 * whichever comes first. H toggles it at any time.
 */
function useTitleCollapsed(idleMs: number) {
  const [collapsed, setCollapsed] = useState(false)
  const auto = useRef(true)

  useEffect(() => {
    const collapse = () => {
      if (!auto.current) return
      auto.current = false
      setCollapsed(true)
    }
    const timer = window.setTimeout(collapse, TITLE_DELAY_MS + idleMs)
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'KeyH') {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        auto.current = false
        setCollapsed((c) => !c)
      } else if (!MODIFIER_CODES.has(e.code)) {
        collapse()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [idleMs])

  return collapsed
}

/** The riverside walk belongs to London, the hallway and Tokyo, but seen from the river district it is part of the river. */
function focusRegion(): Region {
  const { x, z } = useWorld.getState().focus
  return regionAt(x, rabbit.section === 'river' ? Math.min(z, LAYOUT.north.waterZ[1] - 0.1) : z)
}

/** The area the camera looks at, polled from the store's mutable focus (which never triggers re-renders itself). */
function useRegion() {
  const [region, setRegion] = useState(() => {
    return focusRegion()
  })
  useEffect(() => {
    const timer = window.setInterval(() => {
      const r = focusRegion()
      setRegion((prev) => (prev.id === r.id ? prev : r))
    }, REGION_POLL_MS)
    return () => window.clearInterval(timer)
  }, [])
  return region
}

/** Current evening phase (0..2), gently polled without per-frame React renders. */
function usePhase(): EveningPhase {
  const [phase, setPhase] = useState<EveningPhase>(readPhase)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = readPhase()
      setPhase((prev) => (prev === next ? prev : next))
    }, PHASE_POLL_MS)
    return () => window.clearInterval(timer)
  }, [])
  return phase
}

/** Tracks touch-first vs desktop input so the control legend shows tailored hints. */
function useIsTouch(): boolean {
  const [isTouch, setIsTouch] = useState(detectTouchDevice)
  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)')
    if (!mq) return
    const update = () => setIsTouch(detectTouchDevice())
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return isTouch
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const update = () => setMatches(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [query])
  return matches
}

/** Index of the day phase now, polled slowly (the day clock is mutated per frame, never subscribed to). */
function useDayPhaseIndex(): number {
  const [i, setI] = useState(() => dayPhaseAt(dayPosition(debug.clockT)))
  useEffect(() => {
    const timer = window.setInterval(() => setI(dayPhaseAt(dayPosition(debug.clockT))), 500)
    return () => window.clearInterval(timer)
  }, [])
  return i
}

const DAY_PHASE_TITLES: readonly string[] = [
  'Evening: lamps warming up',
  'Night: snow and sky lanterns',
  'Pre-dawn: the blue hour',
  'Sunrise: lamps fading',
  'Day: market in daylight',
  'Golden hour: long warm light',
]

/** The clock time the day shows ("19:42"), polled slowly like the phase. */
function useDayClockText(): string {
  const [text, setText] = useState(() => formatHours(dayHours()))
  useEffect(() => {
    const timer = window.setInterval(() => setText(formatHours(dayHours())), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return text
}

/** Quiet inline mark of the time of day; icon, name and tooltip all follow the day clock (the visitor's local time by default). */
function PhaseEmblem() {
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

/** Toolbar and dock icons. */
function SoundIcon({ muted, size = 14 }: { muted: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 6v4h3l4 3V3L5 6H2z" fill="currentColor" />
      {muted ? (
        <path d="M12 6l3 4M15 6l-3 4" />
      ) : (
        <>
          <path d="M11.5 5.5a3.5 3.5 0 0 1 0 5" />
          <path d="M13.5 3.5a6 6 0 0 1 0 9" />
        </>
      )}
    </svg>
  )
}

function PamphletIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 3.5h4.5a1.5 1.5 0 0 1 1 1.4v8.2a1.5 1.5 0 0 0-1-.4H2.5V3.5Z" />
      <path d="M13.5 3.5H9a1.5 1.5 0 0 0-1 1.4v8.2a1.5 1.5 0 0 1 1-.4h4.5V3.5Z" />
    </svg>
  )
}

function SettingsIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 4.5h12M2 8h12M2 11.5h12" />
      <circle cx="5" cy="4.5" r="1.5" fill="currentColor" />
      <circle cx="10.5" cy="8" r="1.5" fill="currentColor" />
      <circle cx="6.5" cy="11.5" r="1.5" fill="currentColor" />
    </svg>
  )
}

function PostcardIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="3.2" width="12" height="9.6" rx="1.6" />
      <path d="M4.2 10.6l2.6-2.8 2.2 2.2 1.6-1.6 1.6 2.2" />
      <circle cx="11" cy="6.1" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

function PhotoIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 5h2.6l1.2-1.8h4.4L11.4 5H14v8H2V5Z" />
      <circle cx="8" cy="8.8" r="2.4" />
    </svg>
  )
}

function ResetIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="4.5" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" />
      <path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15" />
    </svg>
  )
}

/** Quiet, dismissible control legend tailored to touch or desktop. */
function ControlLegend({ isTouch, onHub, onDismiss }: { isTouch: boolean; onHub: boolean; onDismiss: () => void }) {
  const items = onHub ? (isTouch ? TOUCH_HUB_CONTROLS : DESKTOP_HUB_CONTROLS) : isTouch ? TOUCH_CONTROLS : DESKTOP_CONTROLS
  return (
    <aside className="hud-card hud-legend" aria-label="Controls guide">
      <div className="hud-legend-head">
        <span className="hud-legend-title">
          Controls <span className="hud-legend-mode">{isTouch ? 'Touch' : 'Desktop'}</span>
        </span>
        <button
          type="button"
          className="hud-close-btn"
          aria-label="Dismiss controls guide"
          onClick={(e) => {
            blurOnPointer(e)
            onDismiss()
          }}
        >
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

const TOUCH_BUTTONS: ReadonlyArray<{ id: CamButton | 'reset'; label: string; glyph: string }> = [
  { id: 'zoomIn', label: 'Zoom in', glyph: '+' },
  { id: 'zoomOut', label: 'Zoom out', glyph: '−' },
  { id: 'rotL', label: 'Orbit left', glyph: '↺' },
  { id: 'rotR', label: 'Orbit right', glyph: '↻' },
  { id: 'tiltUp', label: 'Tilt up', glyph: '▲' },
  { id: 'tiltDown', label: 'Tilt down', glyph: '▼' },
  { id: 'reset', label: 'Reset view', glyph: '⌂' },
]

/** The compact view pad: zoom, orbit and tilt in two rows (recenter has its own floating button). */
const VIEW_PAD_BUTTONS = (['zoomIn', 'rotL', 'tiltUp', 'zoomOut', 'rotR', 'tiltDown'] as const).map(
  (id) => TOUCH_BUTTONS.find((b) => b.id === id)!,
)

/** How long one keyboard press of a camera button holds it. */
const KEY_STEP_MS = 250

/** On-screen camera buttons for touch screens: hold to zoom, orbit or tilt; the camera reads camInput every frame. */
function TouchControls({ buttons = TOUCH_BUTTONS, className = '' }: { buttons?: typeof TOUCH_BUTTONS; className?: string }) {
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

/** The curated viewpoints themselves. */
function PostcardTray({ onPick }: { onPick?: () => void }) {
  const handleSelect = (p: Postcard, e: ReactMouseEvent<HTMLButtonElement>) => {
    blurOnPointer(e)
    if (showSpot(p)) onPick?.()
  }

  return (
    <div className="hud-card hud-postcard-tray" role="region" aria-label="Curated postcards">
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

/** Collapsible strip of curated postcard viewpoints (1–6). */
function PostcardStrip({ raised }: { raised: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])

  useDismissOnOutsideOrEsc(open, ref, '.hud-postcard-toggle', close)

  return (
    <div
      ref={ref}
      className={`hud-postcards${open ? ' is-open' : ''}${raised ? ' is-above-caption' : ''}`}
    >
      {open && <PostcardTray />}
      <button
        type="button"
        className="hud-card hud-action hud-postcard-toggle"
        aria-expanded={open}
        aria-pressed={open}
        onClick={(e) => {
          blurOnPointer(e)
          setOpen((o) => !o)
        }}
      >
        <PostcardIcon />
        postcards
      </button>
    </div>
  )
}

/** How much longer a whisper stays once the pointer or focus leaves it. */
const WHISPER_LINGER_MS = 4000

/** Brief, quiet handwritten toast emitted on timed evening beats. */
function WhisperToast({ whisper, raised, compact = false }: { whisper: EventWhisper; raised: boolean; compact?: boolean }) {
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
      role="status"
      aria-live="polite"
    >
      <button type="button" className="hud-whisper-main" onClick={handleInspect}>
        <span className="hud-whisper-text">{whisper.text}</span>
        <span className="hud-whisper-cue">
          <span className="hud-whisper-dot" aria-hidden="true" />
          {whisper.here ? 'happening here now' : `${compact ? 'Tap' : 'Click'} to ${whisper.sight ? 'go and see' : 'glide closer'}`}
        </span>
      </button>
      <button type="button" className="hud-close-btn" aria-label="Dismiss whisper" onClick={handleDismiss}>
        ×
      </button>
    </div>
  )
}

/** How many sights the guide's Now tab suggests. */
const IDEAS = 5

/** Optional museum pamphlet drawer: strips, rooms you can go inside, residents, and what is happening right now. */
function PamphletDrawer({ onClose, compact }: { onClose: () => void; compact: boolean }) {
  const [tab, setTab] = useState<PamphletTab>('strips')
  const [stripFilter, setStripFilter] = useState<'all' | StripKind>('all')
  const [residents, setResidents] = useState<ResidentEntry[]>(readResidentsSnapshot)
  const [happenings, setHappenings] = useState(listHappenings)
  // a few from all over, different ones each time the guide opens; the settings panel has the whole list
  const [ideas] = useState(() =>
    SIGHTS.filter((s) => suits(s))
      .map((s) => ({ s, k: Math.random() }))
      .sort((a, b) => a.k - b.k)
      .slice(0, IDEAS)
      .map(({ s }) => s),
  )
  const watching = useWorld((s) => s.watching)
  const insideId = useRabbit((s) => s.inside)
  const ref = useRef<HTMLDivElement>(null)

  useDismissOnOutsideOrEsc(true, ref, '.hud-pamphlet-toggle', onClose)
  useDialogFocus(ref, !compact)

  useEffect(() => {
    if (tab !== 'now') return
    const timer = window.setInterval(() => setHappenings(listHappenings()), RESIDENT_POLL_MS)
    return () => window.clearInterval(timer)
  }, [tab])

  useEffect(() => {
    if (tab !== 'residents') return
    const timer = window.setInterval(() => {
      setResidents(readResidentsSnapshot())
    }, RESIDENT_POLL_MS)
    return () => window.clearInterval(timer)
  }, [tab])

  const filteredResidents = useMemo(
    () => (stripFilter === 'all' ? residents : residents.filter((r) => r.strip === stripFilter)),
    [residents, stripFilter],
  )

  const closeOnCompactScreen = () => {
    if (compact) onClose()
  }

  return (
    <div
      className="hud-card hud-pamphlet"
      ref={ref}
      role={compact ? undefined : 'dialog'}
      tabIndex={compact ? undefined : -1}
      aria-label={compact ? undefined : 'Museum pamphlet directory'}
    >
      <div className="hud-pamphlet-head">
        <img
          className="hud-pamphlet-logo"
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt=""
          aria-hidden="true"
        />
        <div className="hud-pamphlet-titles">
          <span>Fuyu Market</span>
          <h2>Museum Pamphlet</h2>
        </div>
        <button
          type="button"
          className="hud-close-btn"
          aria-label="Close pamphlet"
          onClick={(e) => {
            blurOnPointer(e)
            onClose()
          }}
        >
          ×
        </button>
      </div>

      <div className="hud-seg" role="tablist" aria-label="Directory sections">
        {(
          [
            { id: 'strips', label: 'Strips' },
            { id: 'interiors', label: 'Interiors' },
            { id: 'residents', label: 'Residents' },
            { id: 'now', label: 'Now' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="hud-seg-btn"
            aria-selected={tab === t.id}
            aria-pressed={tab === t.id}
            onClick={(e) => {
              blurOnPointer(e)
              if (t.id === 'residents') setResidents(readResidentsSnapshot())
              if (t.id === 'now') setHappenings(listHappenings())
              setTab(t.id)
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="hud-pamphlet-body">
        {tab === 'strips' && (
          <>
            <p className="hud-pamphlet-note">Each district is its own rabbit hole, loaded only when you step inside.</p>
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="hud-dir-item"
                onClick={(e) => {
                  blurOnPointer(e)
                  enterSection(s.id)
                  closeOnCompactScreen()
                }}
              >
                <div className="hud-dir-row">
                  <span className="hud-dir-name">{s.name}</span>
                  <span className="hud-dir-tag">district</span>
                </div>
                <span className="hud-dir-sub">{s.subtitle}</span>
              </button>
            ))}
          </>
        )}

        {tab === 'interiors' && (
          <>
            <p className="hud-pamphlet-note">
              {insideId
                ? 'You are inside a room. Step outside (Esc) to pick another building.'
                : 'Every building is a closed box from outside. Click one, or choose it here, to step into its room.'}
            </p>
            {INTERIOR_ENTRIES.map((b) => (
              <button
                key={b.id}
                type="button"
                className="hud-dir-item"
                disabled={!!insideId}
                onClick={(e) => {
                  blurOnPointer(e)
                  enterInterior(b.id)
                  closeOnCompactScreen()
                }}
              >
                <div className="hud-dir-row">
                  <span className="hud-dir-name">{b.name}</span>
                  <span className="hud-dir-tag">{b.strip}</span>
                </div>
                <span className="hud-dir-sub">{INTERIOR_BLURB[b.kind]} · with an annex room</span>
              </button>
            ))}
          </>
        )}

        {tab === 'now' && (
          <>
            <p className="hud-pamphlet-note">Not sure where to look? These suit the hour. Pick one and it begins.</p>
            <SightButtons
              list={ideas}
              onPlay={closeOnCompactScreen}
              blurb
            />
            <p className="hud-pamphlet-note">
              {happenings.length > 0
                ? 'People to follow right now:'
                : 'No chats or performances just now.'}
            </p>
            {happenings.map((h) => {
              const isWatched = watching === h.leadId
              return (
                <button
                  key={`${h.kind}:${h.leadId}`}
                  type="button"
                  className={`hud-dir-item${isWatched ? ' is-active' : ''}`}
                  onClick={(e) => {
                    blurOnPointer(e)
                    followPerson(h.leadId, FOLLOW_ZOOM)
                    closeOnCompactScreen()
                  }}
                >
                  <div className="hud-dir-row">
                    <span className="hud-dir-name">{h.title}</span>
                    <span className="hud-dir-tag">
                      {isWatched ? 'following' : h.kind === 'chat' ? 'chat' : 'performance'}
                    </span>
                  </div>
                  <span className="hud-dir-sub">{h.detail}</span>
                </button>
              )
            })}
          </>
        )}

        {tab === 'residents' && (
          <>
            <div className="hud-pamphlet-filters" role="group" aria-label="Filter residents by strip">
              {(['all', 'Hallway', 'London', 'Tokyo', 'Riverside', 'Strasbourg', 'Nuremberg', 'Prague', 'Vienna', 'Grove'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className="hud-filter-pill"
                  aria-pressed={stripFilter === f}
                  onClick={(e) => {
                    blurOnPointer(e)
                    setStripFilter(f)
                  }}
                >
                  {f === 'all' ? `All (${residents.length})` : f}
                </button>
              ))}
            </div>
            {filteredResidents.map((r) => {
              const isWatched = watching === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  className={`hud-dir-item${isWatched ? ' is-active' : ''}`}
                  onClick={(e) => {
                    blurOnPointer(e)
                    followPerson(r.id)
                    closeOnCompactScreen()
                  }}
                >
                  <div className="hud-dir-row">
                    <span className="hud-dir-name">{r.name}</span>
                    <span className="hud-dir-tag">{isWatched ? 'following' : r.strip}</span>
                  </div>
                  <span className="hud-dir-sub">
                    {r.regionName} · {r.activity}
                  </span>
                </button>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}

/** Buttons that each take the camera to a sight and start it there (core/sights.ts). */
function SightButtons({ list, onPlay, blurb = false }: { list: readonly Sight[]; onPlay: () => void; blurb?: boolean }) {
  return (
    <div className={`hud-sights${blurb ? ' is-wide' : ''}`} role="group" aria-label="Things to see">
      {list.map((s) => (
        <button
          key={s.id}
          type="button"
          className="hud-dir-item"
          title={blurb ? undefined : s.blurb}
          onClick={(e) => {
            blurOnPointer(e)
            playSight(s, debug.clockT)
            // the panel would cover what happens next
            onPlay()
          }}
        >
          <span className="hud-dir-name">{s.name}</span>
          <span className="hud-dir-sub">{blurb ? `${sightWhere(s)} · ${s.blurb}` : `${sightWhere(s)} · ${suits(s) ? 'now' : sightTime(s).toLowerCase()}`}</span>
        </button>
      ))}
    </div>
  )
}

/** The whole list of sights behind one pill per district; it opens on those that suit the hour. */
function SightPicker({ onPlay }: { onPlay: () => void }) {
  const [filter, setFilter] = useState<'now' | SectionId | ''>('now')
  const pills = [{ id: 'now' as const, label: 'Now' }, { id: '' as const, label: 'Overhead' }, ...SECTIONS.map((s) => ({ id: s.id, label: s.name }))]
  return (
    <>
      <div className="hud-pamphlet-filters" role="group" aria-label="Filter things to see by district">
        {pills.map((p) => (
          <button
            key={p.id}
            type="button"
            className="hud-filter-pill"
            aria-pressed={filter === p.id}
            onClick={(e) => {
              blurOnPointer(e)
              setFilter(p.id)
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <SightButtons list={SIGHTS.filter((s) => (filter === 'now' ? suits(s) : sightSection(s) === filter))} onPlay={onPlay} />
    </>
  )
}

/** Audio levels, render scale, particles, camera feel and caption comfort settings. */
function SettingsPanel({ onClose, onHelp }: { onClose: () => void; onHelp?: () => void }) {
  const volume = useSettings((s) => s.volume)
  const ambienceVolume = useSettings((s) => s.ambienceVolume)
  const musicVolume = useSettings((s) => s.musicVolume)
  const resolution = useSettings((s) => s.resolution)
  const particleDensity = useSettings((s) => s.particleDensity)
  const cameraInertia = useSettings((s) => s.cameraInertia)
  const captionSize = useSettings((s) => s.captionSize)
  const highContrastCaptions = useSettings((s) => s.highContrastCaptions)
  const calmMotion = useSettings((s) => s.calmMotion)
  const idleTour = useSettings((s) => s.idleTour)
  const christmasMode = useSettings((s) => s.christmasMode) // also re-renders when it is switched
  const christmas = isChristmas()
  const setCalmMotion = useSettings((s) => s.setCalmMotion)
  const setIdleTour = useSettings((s) => s.setIdleTour)
  const surprises = useSettings((s) => s.surprises)
  const setSurprises = useSettings((s) => s.setSurprises)

  const setVolume = useSettings((s) => s.setVolume)
  const setAmbienceVolume = useSettings((s) => s.setAmbienceVolume)
  const setMusicVolume = useSettings((s) => s.setMusicVolume)
  const setResolution = useSettings((s) => s.setResolution)
  const setParticleDensity = useSettings((s) => s.setParticleDensity)
  const setCameraInertia = useSettings((s) => s.setCameraInertia)
  const setCaptionSize = useSettings((s) => s.setCaptionSize)
  const setHighContrastCaptions = useSettings((s) => s.setHighContrastCaptions)

  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)
  const ref = useRef<HTMLDivElement>(null)
  const locked = useDayControl((s) => s.locked)
  const synced = useDayControl((s) => s.synced)
  const dusk = useDayControl((s) => s.dusk)
  const clock = useDayClockText()
  const [dayMinutes, setDayMinutes] = useState(() => dayHours() * 60)
  useEffect(() => {
    const timer = window.setInterval(() => setDayMinutes(dayHours() * 60), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const dayPhase = useDayPhaseIndex()

  useDismissOnOutsideOrEsc(true, ref, '.hud-settings-toggle', onClose)
  useDialogFocus(ref, !onHelp)

  // hand the keyboard back to the camera after a pointer used a slider, so the arrow keys pan again
  // (keyboard users keep their focus; buttons use blurOnPointer)
  const release = (e: { currentTarget: HTMLElement }) => e.currentTarget.blur()
  const masterPct = Math.round(volume * 100)
  const ambiencePct = Math.round(ambienceVolume * 100)
  const musicPct = Math.round(musicVolume * 100)

  return (
    <div
      className="hud-card hud-settings"
      ref={ref}
      // inside the compact sheet (which passes onHelp) the sheet is the dialog
      role={onHelp ? undefined : 'dialog'}
      tabIndex={onHelp ? undefined : -1}
      aria-label={onHelp ? undefined : 'Settings'}
    >
      {onHelp && (
        <button type="button" className="hud-help-btn" onClick={onHelp}>
          Show touch gestures
        </button>
      )}
      <div className="hud-settings-section">
        <h3>Things to see</h3>
        <button
          type="button"
          className="hud-help-btn"
          onClick={() => {
            const s = randomSight(true)
            if (s) playSight(s, debug.clockT)
            onClose()
          }}
        >
          Surprise me
        </button>
        <SightPicker onPlay={onClose} />
        <div className="hud-setting">
          <small>Pick one to go there and see it start. If it belongs to another hour, the clock moves too.</small>
        </div>
        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>random events</span>
            <small>Every minute or so one that suits the hour starts by itself.</small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={surprises}
            aria-label="Random events"
            onClick={(e) => {
              setSurprises(!surprises)
              blurOnPointer(e)
            }}
          >
            {surprises ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div className="hud-settings-section">
        <h3>Christmas</h3>
        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>Christmas mode</span>
            <small>
              Lights on all day and bells at midnight. Comes on by itself on 24 and 25 December
              {christmas && christmasMode === 'auto' ? '; switched off, it stays off until you reload.' : '.'}
            </small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={christmas}
            aria-label="Christmas mode"
            onClick={(e) => {
              switchChristmas(!christmas)
              blurOnPointer(e)
            }}
          >
            {christmas ? 'On' : 'Off'}
          </button>
        </div>
        {christmas && (
          <div className="hud-moments" role="group" aria-label="Christmas by the hour">
            {CHRISTMAS_MOMENTS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="hud-dir-item"
                onClick={(e) => {
                  blurOnPointer(e)
                  playMoment(m, debug.clockT)
                  // the panel would cover what happens next
                  onClose()
                }}
              >
                <span className="hud-dir-row">
                  <span className="hud-dir-name">{m.name}</span>
                  <span className="hud-dir-tag">{m.time}</span>
                </span>
                <span className="hud-dir-sub">{m.blurb}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="hud-settings-section">
        <h3>Time of day</h3>
        <div className="hud-setting">
          <span>
            time of day{' '}
            <b>
              {clock} · {locked !== null ? `held: ${DAY_PHASES[locked]}` : dusk ? 'waiting at dusk' : synced ? 'your local time' : 'running'}
            </b>
          </span>
          <input
            type="range"
            className="hud-slider"
            min={0}
            max={1439}
            step={1}
            value={Math.floor(dayMinutes + 1e-6)}
            aria-label="Time of day"
            aria-valuetext={clock}
            onChange={(e) => {
              const m = Number(e.target.value)
              setDayMinutes(m)
              setDayHour(m / 60)
            }}
            onPointerUp={release}
            onPointerCancel={release}
          />
          <div className="hud-seg hud-seg-phases" role="group" aria-label="Time of day">
            {DAY_PHASES.map((name, i) => (
              <button
                key={name}
                type="button"
                className="hud-seg-btn"
                aria-pressed={dayPhase === i}
                onClick={(e) => {
                  selectDayPhase(i, debug.clockT)
                  blurOnPointer(e)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <small>
            {dusk
              ? 'The market waits at dusk for Christmas until evening comes to your clock. Drag to pick another hour, or jump to a phase.'
              : 'Follows your clock and keeps passing in real time. Drag to pick another hour, or jump to a phase.'}
          </small>
          {synced ? (
            <p className="hud-sync-note" role="status">
              following your local time
            </p>
          ) : (
            <button
              type="button"
              className="hud-seg-btn hud-sync-btn"
              onClick={(e) => {
                syncDayToReal()
                blurOnPointer(e)
              }}
            >
              use my local time
            </button>
          )}
        </div>

        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>hold this time of day</span>
            <small>Stops the clock on the current phase.</small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={locked !== null}
            aria-label="Hold this time of day"
            onClick={(e) => {
              setDayLocked(locked === null, debug.clockT)
              blurOnPointer(e)
            }}
          >
            {locked !== null ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div className="hud-settings-section">
        <h3>Sound</h3>
        <label className="hud-setting">
          <span>
            master volume <b>{muted ? 'muted' : `${masterPct}%`}</b>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={masterPct}
            aria-label="Master volume"
            onChange={(e) => {
              const v = Number(e.target.value)
              setVolume(v / 100)
              if (muted && v > 0) setMuted(false)
            }}
            onPointerUp={release}
            onPointerCancel={release}
          />
        </label>
        <label className="hud-setting">
          <span>
            ambience <b>{`${ambiencePct}%`}</b>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={ambiencePct}
            aria-label="Ambience volume"
            onChange={(e) => setAmbienceVolume(Number(e.target.value) / 100)}
            onPointerUp={release}
            onPointerCancel={release}
          />
        </label>
        <label className="hud-setting">
          <span>
            music box <b>{`${musicPct}%`}</b>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={musicPct}
            aria-label="Music box volume"
            onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
            onPointerUp={release}
            onPointerCancel={release}
          />
        </label>
      </div>

      <div className="hud-settings-section">
        <h3>Picture</h3>
        <div className="hud-setting">
          <span>
            render scale <b>{resolution === 'auto' ? `auto (up to ${AUTO_MAX_DPR}x)` : `${resolution}x`}</b>
          </span>
          <div className="hud-seg" role="group" aria-label="Render scale">
            {(['auto', ...RESOLUTION_STEPS] as const).map((r) => (
              <button
                key={r}
                type="button"
                className="hud-seg-btn"
                aria-pressed={resolution === r}
                onClick={(e) => {
                  setResolution(r)
                  blurOnPointer(e)
                }}
              >
                {r === 'auto' ? 'auto' : `${r}x`}
              </button>
            ))}
          </div>
          <small>Higher is sharper but heavier. Auto lowers it when the frame rate drops.</small>
        </div>

        <div className="hud-setting">
          <span>
            particle density <b>{particleDensity}</b>
          </span>
          <div className="hud-seg" role="group" aria-label="Particle density">
            {PARTICLE_DENSITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="hud-seg-btn"
                aria-pressed={particleDensity === opt.value}
                onClick={(e) => {
                  setParticleDensity(opt.value)
                  blurOnPointer(e)
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="hud-settings-section">
        <h3>Comfort</h3>
        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>calm motion</span>
            <small>
              {motion.system
                ? 'On because your system asks to reduce motion.'
                : 'Gentler wind, snow and rides; the camera does not coast.'}
            </small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={calmMotion || motion.system}
            aria-label="Calm motion"
            disabled={motion.system}
            onClick={(e) => {
              setCalmMotion(!calmMotion)
              blurOnPointer(e)
            }}
          >
            {calmMotion || motion.system ? 'On' : 'Off'}
          </button>
        </div>

        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>idle tour</span>
            <small>After {TOUR_IDLE_S} quiet seconds, follows people around. Any input ends it.</small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={idleTour}
            aria-label="Idle tour"
            onClick={(e) => {
              setIdleTour(!idleTour)
              blurOnPointer(e)
            }}
          >
            {idleTour ? 'On' : 'Off'}
          </button>
        </div>

        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>camera inertia</span>
            <small>Gentle coast after panning or orbiting.</small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={cameraInertia}
            aria-label="Camera inertia"
            onClick={(e) => {
              setCameraInertia(!cameraInertia)
              blurOnPointer(e)
            }}
          >
            {cameraInertia ? 'On' : 'Off'}
          </button>
        </div>

        <div className="hud-setting">
          <span>
            caption size <b>{captionSize}</b>
          </span>
          <div className="hud-seg" role="group" aria-label="Caption size">
            {CAPTION_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="hud-seg-btn"
                aria-pressed={captionSize === opt.value}
                onClick={(e) => {
                  setCaptionSize(opt.value)
                  blurOnPointer(e)
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="hud-toggle-row">
          <div className="hud-toggle-copy">
            <span>high-contrast captions</span>
            <small>Deep ink backing for crisp readability.</small>
          </div>
          <button
            type="button"
            className="hud-toggle-btn"
            aria-pressed={highContrastCaptions}
            aria-label="High-contrast captions"
            onClick={(e) => {
              setHighContrastCaptions(!highContrastCaptions)
              blurOnPointer(e)
            }}
          >
            {highContrastCaptions ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </div>
  )
}

/** DOM overlay: title card, adaptive controls legend, postcards, whispers, pamphlet, settings and overheard caption. */
export function Hud() {
  const inside = usePeek()
  useEffect(() => {
    syncPaletteCssVars()
  }, [])

  const compact = useMediaQuery(COMPACT_QUERY)
  const titleCollapsed = useTitleCollapsed(compact ? COMPACT_TITLE_IDLE_MS : TITLE_IDLE_MS)
  const photo = useWorld((s) => s.photo)
  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)
  const watching = useWorld((s) => s.watching)
  const hovered = useWorld((s) => s.hovered)
  const eventWhisper = useWorld((s) => s.eventWhisper)

  // one panel at a time; 'postcards' is only used by the compact sheets (desktop has its own tray)
  const [panel, setPanel] = useState<'pamphlet' | 'settings' | 'postcards' | null>(null)
  const pamphletOpen = panel === 'pamphlet'
  const settingsOpen = panel === 'settings'
  const closePanel = useCallback(() => setPanel(null), [])
  const togglePanel = (next: 'pamphlet' | 'settings') => setPanel((p) => (p === next ? null : next))
  const [legendOpen, setLegendOpen] = useState(() => !readDismissed(LEGEND_STORAGE_KEY))
  const [coachOpen, setCoachOpen] = useState(() => !readDismissed(COACH_STORAGE_KEY))
  const [hintOpen, setHintOpen] = useState(() => !readDismissed(HINT_STORAGE_KEY))
  const isTouch = useIsTouch()

  // not while something is being read or framed
  const touring = useIdleTour(useSettings((s) => s.idleTour) && !photo && !panel && !(compact && coachOpen))

  const region = useRegion()
  // inside a building the title names the room you are in, not the street outside
  const activeSection = useRabbit((st) => st.section)
  const insideRoom = useRabbit((st) => st.inside)
  const roomName = insideRoom ? interiorDef(insideRoom)?.name.replace(/^the /, 'The ').replace(/^an /, 'An ') : undefined
  const activeSectionName = activeSection ? sectionDef(activeSection)?.name : undefined
  const phase = usePhase()
  const watched = watching ? findNpc(watching) : undefined
  const hoveredNpc = hovered && hovered !== watching ? findNpc(hovered) : undefined
  const hasBottomCard = Boolean(watched || hoveredNpc)

  // the always-mounted screen-reader status; written directly, so a new line does not re-render the HUD
  const liveRef = useRef<HTMLParagraphElement>(null)
  const announce = useCallback((line: string) => {
    const el = liveRef.current
    if (el && el.textContent !== line) el.textContent = line
  }, [])
  useEffect(() => {
    if (!watching && liveRef.current) liveRef.current.textContent = ''
  }, [watching])
  const liveRegion = <p ref={liveRef} className="hud-sr" role="status" />

  // photo mode hides the HUD, so its panels must not stay open behind it (and swallow Escape)
  useEffect(
    () =>
      useWorld.subscribe((s, prev) => {
        if (s.photo && !prev.photo) setPanel(null)
      }),
    [],
  )

  const dismissLegend = useCallback(() => {
    setLegendOpen(false)
    writeDismissed(LEGEND_STORAGE_KEY, true)
  }, [])

  // the legend is first-visit help, not furniture: once the visitor starts moving the camera (wheel, drag) or 15 s pass, it gets out of the scene's way
  useEffect(() => {
    if (!legendOpen) return
    const t = window.setTimeout(dismissLegend, 15000)
    const onWheel = () => dismissLegend()
    window.addEventListener('wheel', onWheel, { passive: true, once: true })
    // a click or the start of a drag on the scene counts too (not presses on the HUD itself, so the legend toggle still works)
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === 'CANVAS') dismissLegend()
    }
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [legendOpen, dismissLegend])

  // on a phone the first-visit coach sheet covers much of the model: it folds away on its own after 20 s (six gestures take a moment to read)
  useEffect(() => {
    if (!compact || !coachOpen) return
    const t = window.setTimeout(() => {
      setCoachOpen(false)
      writeDismissed(COACH_STORAGE_KEY, true)
    }, 20000)
    return () => window.clearTimeout(t)
  }, [compact, coachOpen])

  const toggleLegend = (e: ReactMouseEvent<HTMLButtonElement>) => {
    blurOnPointer(e)
    setLegendOpen((prev) => {
      const next = !prev
      writeDismissed(LEGEND_STORAGE_KEY, !next)
      return next
    })
  }

  const hintShown = !compact && hintOpen && !watched && !hoveredNpc && !panel && !insideRoom && !photo
  const dismissHint = () => {
    setHintOpen(false)
    writeDismissed(HINT_STORAGE_KEY, true)
  }
  useEffect(() => {
    if (compact || !hintOpen) return
    const t = window.setTimeout(dismissHint, 16000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact, hintOpen])

  if (compact) {
    const coachShown = coachOpen && !watched && !panel && !insideRoom
    return (
      <div className={`hud is-compact${photo ? ' is-photo' : ''}${watched ? ' is-following' : ''}`}>
        {liveRegion}
        <div className="hud-topcol">
          <div className={titleCollapsed ? 'hud-card hud-title is-collapsed' : 'hud-card hud-title'}>
            <span className="hud-region-sub">
              {activeSectionName ? `Fuyu Market · ${activeSectionName}` : 'Fuyu Market · Overview'}
            </span>
            <div className="hud-title-row">
              <h1 key={roomName ?? (activeSection ? region.id : 'overview')}>
                {roomName ?? (activeSection ? region.name : 'Choose a District')}
              </h1>
              <PhaseEmblem />
            </div>
          </div>
          {!inside.on && activeSection && !photo && (
            <button
              type="button"
              className="hud-card hud-action"
              onClick={() => leaveSection()}
            >
              back to map
            </button>
          )}
          {!photo && eventWhisper && <WhisperToast whisper={eventWhisper} raised={false} compact />}
        </div>

        <button
          type="button"
          className="hud-card hud-sound"
          aria-label="Mute sound"
          aria-pressed={muted}
          onClick={() => setMuted(!muted)}
        >
          <SoundIcon muted={muted} size={20} />
        </button>

        <div className="hud-bottom">
          {!photo && !coachShown && (
            <ViewControls>
              <TouchControls buttons={VIEW_PAD_BUTTONS} className="hud-viewpad" />
            </ViewControls>
          )}
          {watched && (
            <div className="hud-follow">
              <div className="hud-follow-bar">
                <button
                  type="button"
                  className="hud-card hud-fab"
                  aria-label="Previous person"
                  onClick={() => {
                    camInput.cycle = -1
                  }}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="hud-card hud-fab"
                  aria-label="Next person"
                  onClick={() => {
                    camInput.cycle = 1
                  }}
                >
                  ›
                </button>
                <button
                  type="button"
                  className="hud-card hud-fab hud-stop"
                  aria-label="Stop following"
                  onClick={() => useWorld.getState().setWatching(null)}
                >
                  ×
                </button>
              </div>
              <Overheard key={watched.id} npc={watched} phase={phase} onSpeak={announce} touring={touring} compact />
            </div>
          )}
        </div>

        <nav className="hud-card hud-dock" aria-label="Menu">
          <DockButton label="Places" className="hud-pamphlet-toggle" onClick={() => setPanel('pamphlet')}>
            <PamphletIcon size={22} />
          </DockButton>
          <DockButton label="Postcards" className="hud-postcard-toggle" onClick={() => setPanel('postcards')}>
            <PostcardIcon size={22} />
          </DockButton>
          <DockButton
            label="Photo"
            className="hud-photo-toggle"
            onClick={() => {
              closePanel()
              useWorld.getState().setPhoto(true)
            }}
          >
            <PhotoIcon size={22} />
          </DockButton>
          <DockButton label="Settings" className="hud-settings-toggle" onClick={() => setPanel('settings')}>
            <SettingsIcon size={22} />
          </DockButton>
        </nav>

        {coachShown && (
          <CoachMark
            onDismiss={() => {
              setCoachOpen(false)
              writeDismissed(COACH_STORAGE_KEY, true)
            }}
          />
        )}

        {!photo && pamphletOpen && (
          <Sheet label="Museum pamphlet" onClose={closePanel}>
            <PamphletDrawer onClose={closePanel} compact />
          </Sheet>
        )}
        {!photo && panel === 'postcards' && (
          <Sheet title="Postcards" onClose={closePanel}>
            <PostcardTray onPick={closePanel} />
          </Sheet>
        )}
        {!photo && settingsOpen && (
          <Sheet title="Settings" onClose={closePanel}>
            <SettingsPanel
              onClose={closePanel}
              onHelp={() => {
                closePanel()
                useWorld.getState().setWatching(null)
                setCoachOpen(true)
              }}
            />
          </Sheet>
        )}
      </div>
    )
  }

  return (
    <div className={`hud${photo ? ' is-photo' : ''}${watched ? ' is-following' : ''}`}>
      {liveRegion}
      {hintShown && (
        <aside className="hud-card hud-hint" aria-label="Getting started">
          <span>
            {activeSection
              ? 'drag to look around · click a building to go inside · click a person to follow'
              : 'drag to look around · click a district to explore it'}
          </span>
          <button type="button" className="hud-close-btn" aria-label="Dismiss hint" onClick={dismissHint}>
            ×
          </button>
        </aside>
      )}
      <div className="hud-actions">
        <button
          type="button"
          className="hud-card hud-action"
          onClick={(e) => {
            blurOnPointer(e)
            setMuted(!muted)
          }}
          aria-pressed={muted}
          aria-label={muted ? 'Sound off' : 'Sound on'}
          title={muted ? 'Sound off (M)' : 'Sound on (M)'}
        >
          <SoundIcon muted={muted} />
          <kbd>M</kbd>
        </button>

        {(inside.near || inside.on) && activeSection && (
          <button
            type="button"
            className="hud-card hud-action"
            onClick={(e) => {
              blurOnPointer(e)
              inside.toggle()
            }}
            aria-pressed={inside.on}
          >
            {inside.on ? 'step outside' : 'go inside'} <kbd>I</kbd>
          </button>
        )}

        {!inside.on && activeSection && (
          <button
            type="button"
            className="hud-card hud-action"
            onClick={(e) => {
              blurOnPointer(e)
              leaveSection()
            }}
          >
            back to map <kbd>Esc</kbd>
          </button>
        )}

        <button
          type="button"
          className="hud-card hud-action hud-action-icon hud-pamphlet-toggle"
          onClick={(e) => {
            blurOnPointer(e)
            togglePanel('pamphlet')
          }}
          aria-pressed={pamphletOpen}
          aria-expanded={pamphletOpen}
          aria-label="Museum pamphlet"
          title="Museum pamphlet"
        >
          <PamphletIcon />
        </button>

        <button
          type="button"
          className="hud-card hud-action hud-action-icon hud-settings-toggle"
          onClick={(e) => {
            blurOnPointer(e)
            togglePanel('settings')
          }}
          aria-pressed={settingsOpen}
          aria-expanded={settingsOpen}
          aria-label="Settings"
          title="Settings"
        >
          <SettingsIcon />
        </button>

        <button
          type="button"
          className="hud-card hud-action hud-action-icon"
          onClick={(e) => {
            blurOnPointer(e)
            camInput.reset = true
          }}
          aria-label="Reset view"
          title="Reset view (Home)"
        >
          <ResetIcon />
        </button>

        <button
          type="button"
          className="hud-card hud-action hud-action-icon"
          onClick={(e) => {
            // the toolbar is about to hide: drop focus even for the keyboard, so Space / Enter reach photo mode
            e.currentTarget.blur()
            useWorld.getState().setPhoto(true)
          }}
          aria-label="Photo mode"
          title="Photo mode (P)"
        >
          <PhotoIcon />
        </button>

        <button
          type="button"
          className="hud-card hud-action hud-action-icon hud-legend-toggle"
          onClick={toggleLegend}
          aria-pressed={legendOpen}
          aria-expanded={legendOpen}
          aria-label="Toggle controls guide"
          title="Controls guide"
        >
          ?
        </button>
      </div>

      {pamphletOpen && <PamphletDrawer onClose={closePanel} compact={false} />}
      {settingsOpen && <SettingsPanel onClose={closePanel} />}

      <div className="hud-top-left">
        <div className={titleCollapsed ? 'hud-card hud-title is-collapsed' : 'hud-card hud-title'}>
          <div className="hud-title-head">
            <img
              className="hud-logo"
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt=""
              aria-hidden="true"
            />
            <div className="hud-title-copy">
              <div className="hud-title-meta">
                <span className="hud-region-sub">
                  {activeSectionName ? `Fuyu Market · ${activeSectionName}` : 'Fuyu Market · Overview'}
                </span>
                <PhaseEmblem />
              </div>
              <h1 key={roomName ?? (activeSection ? region.id : 'overview')}>
                {roomName ?? (activeSection ? region.name : 'Choose a District')}
              </h1>
            </div>
          </div>
          <p className="hud-title-note">Miniature museum diorama under glass · H compacts</p>
        </div>

        {legendOpen && <ControlLegend isTouch={isTouch} onHub={!activeSection} onDismiss={dismissLegend} />}
      </div>

      {isTouch && !photo && <TouchControls />}

      {!photo && <PostcardStrip raised={hasBottomCard} />}

      {!photo && eventWhisper && <WhisperToast whisper={eventWhisper} raised={hasBottomCard} />}

      {hoveredNpc && !watched && (
        <div className="hud-card hud-prompt">
          {hoveredNpc.name} <small>· click to follow</small>
        </div>
      )}

      {watched && <Overheard key={watched.id} npc={watched} phase={phase} onSpeak={announce} touring={touring} />}
    </div>
  )
}

const SIM_POLL_MS = 150

/** What the followed person is up to, and either the conversation they are in or their own phase-aware small talk. */
function Overheard({
  npc,
  phase,
  onSpeak,
  touring,
  compact = false,
}: {
  npc: NpcDef
  phase: EveningPhase
  onSpeak: (line: string) => void
  /** the idle tour chose this person */
  touring: boolean
  compact?: boolean
}) {
  const [now, setNow] = useState<{
    status: string
    mood: string
    line: { speaker: string; text: string; seq: number } | null
  }>({ status: '', mood: 'calm', line: null })

  useEffect(() => {
    const timer = window.setInterval(() => {
      const a = sim.agents.get(npc.id)
      if (!a) return
      const mood = moodOf(a)
      setNow((p) =>
        p.status === a.status && p.mood === mood && p.line?.seq === a.convo?.seq
          ? p
          : { status: a.status, mood, line: a.convo },
      )
    }, SIM_POLL_MS)
    return () => window.clearInterval(timer)
  }, [npc.id])

  // where their own small talk has got to, kept while a live conversation takes the caption over
  const [ownAt, setOwnAt] = useState(0)
  const ownLines = useMemo(() => captionLines(npc, phase), [npc, phase])
  // the name tag shows whoever is speaking, so say whose status this is when that is someone else
  const whose = now.line && now.line.speaker !== npc.name ? `${npc.name} · ` : ''
  const note = `${touring ? 'on tour · ' : ''}${whose}${MOOD_WORD[now.mood] ?? ''}${now.status}`

  return now.line ? (
    <Caption key={now.line.seq} speaker={now.line.speaker} lines={[now.line.text]} note={note} onSpeak={onSpeak} compact={compact} once />
  ) : (
    <Caption key="own" speaker={npc.name} lines={ownLines} note={note} onSpeak={onSpeak} compact={compact} start={ownAt} onIndex={setOwnAt} />
  )
}

const MOOD_WORD: Record<string, string> = {
  happy: 'cheerful, ',
  laugh: 'laughing, ',
  sad: 'a bit lonely, ',
  surprised: 'wide-eyed, ',
  sleepy: 'sleepy, ',
}

/** Phase-aware overheard lines for an NPC, followed by any repeat conversations. */
function captionLines(npc: NpcDef, phase: EveningPhase): readonly string[] {
  const phased = linesForPhase(npc, phase)
  return npc.repeat ? [...phased, ...npc.repeat.flat()] : phased
}

/** Overheard speech of the followed person: types out each line, holds it, then moves on (looping). Click skips ahead. */
function Caption({
  speaker,
  lines,
  note,
  once = false,
  compact = false,
  start = 0,
  onIndex,
  onSpeak,
}: {
  speaker: string
  lines: readonly string[]
  note?: string
  once?: boolean
  /** compact layout: no keyboard hint (there is a stop button beside the caption) */
  compact?: boolean
  start?: number
  onIndex?: (i: number) => void
  /** receives each full line once, for screen readers */
  onSpeak: (line: string) => void
}) {
  const captionSize = useSettings((s) => s.captionSize)
  const highContrastCaptions = useSettings((s) => s.highContrastCaptions)

  const [index, setIndex] = useState(start)
  useEffect(() => {
    onIndex?.(index)
  }, [onIndex, index])

  const text = lines[index % lines.length] ?? ''
  const [shownState, setShownState] = useState(() => ({ text, count: 0 }))
  const shown = shownState.text === text ? shownState.count : 0
  const done = shown >= text.length

  useEffect(() => {
    onSpeak(`${speaker}: ${text}`)
  }, [onSpeak, speaker, text])

  useEffect(() => {
    if (done) {
      // a line of a live conversation stays up until the next one
      if (once) return
      const id = window.setTimeout(() => {
        setIndex((i) => i + 1)
        setShownState({ text, count: 0 })
      }, HOLD_MS + text.length * HOLD_PER_CHAR_MS)
      return () => window.clearTimeout(id)
    }
    // a soft blip per letter (not for spaces), pitched per speaker
    if (shown > 0 && text[shown - 1] !== ' ') blip(voicePitch(speaker))
    const id = window.setTimeout(() => setShownState({ text, count: shown + 1 }), TYPE_MS)
    return () => window.clearTimeout(id)
  }, [shown, done, once, speaker, text])

  const onClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    blurOnPointer(e)
    if (done) {
      if (once) return
      setIndex((i) => i + 1)
      setShownState({ text, count: 0 })
    } else setShownState({ text, count: text.length })
  }

  const classes = [
    'hud-card',
    'hud-caption',
    captionSize === 'large' ? 'is-large' : '',
    highContrastCaptions ? 'is-high-contrast' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type="button" className={classes} onClick={onClick}>
      <span className="hud-name">{speaker}</span>
      <span className="hud-text" aria-hidden="true">
        {text.slice(0, shown)}
        {/* invisible remainder keeps the box size steady while typing */}
        <span className="hud-ghost">{text.slice(shown)}</span>
      </span>
      <span className="hud-next">
        {note && <span className="hud-note">{note}</span>}
        {!compact && (
          <>
            <kbd>Esc</kbd> or click the ground to stop following
          </>
        )}
      </span>
    </button>
  )
}
