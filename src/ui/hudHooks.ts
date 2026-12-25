import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import type { CamButton } from '../world/core/camInput'
import { dayPhaseAt, dayHours, dayPosition, formatHours } from '../world/core/daycycle'
import { debug } from '../world/core/debug'
import { LAYOUT } from '../world/core/layout'
import { P } from '../world/core/palette'
import { marketPhase } from '../world/core/phase'
import { rabbit } from '../world/core/rabbit'
import { regionAt, type Region } from '../world/core/regions'
import { useWorld } from '../world/core/store'

// Hooks and small helpers shared by the HUD files.

/** Touch or narrow screens get the compact HUD layout. */
export const COMPACT_QUERY = '(pointer: coarse), (max-width: 680px)'

/** How often the title card checks which area the camera looks at. */
const REGION_POLL_MS = 250

/** How often the HUD gently checks the evening phase (0..2). */
const PHASE_POLL_MS = 1000

/** Wait this long after mount, so the scene is visible before the idle countdown starts. */
const TITLE_DELAY_MS = 3000

/** The title card collapses to its small form this long after the delay, or on the first key press. */
export const TITLE_IDLE_MS = 8000

/** On compact screens the title chip shrinks to one line this soon. */
export const COMPACT_TITLE_IDLE_MS = 2000

export const WELCOME_STORAGE_KEY = 'hako-window.welcome.dismissed'

export const COACH_STORAGE_KEY = 'hako-window.coach.dismissed'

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

export type EveningPhase = 0 | 1 | 2

export type StripKind = Region['strip']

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

export function syncPaletteCssVars(): void {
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

export function readDismissed(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

export function writeDismissed(key: string, dismissed: boolean): void {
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

export function blurOnPointer(e: ReactMouseEvent<HTMLElement>): void {
  if (e.detail > 0) e.currentTarget.blur()
}

/** Closes an open floating card on capture-phase Escape (without unfollowing) or on click outside. */
export function useDismissOnOutsideOrEsc(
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
export function useTitleCollapsed(idleMs: number) {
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
export function useRegion() {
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
export function usePhase(): EveningPhase {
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
export function useIsTouch(): boolean {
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

export function useMediaQuery(query: string): boolean {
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
export function useDayPhaseIndex(): number {
  const [i, setI] = useState(() => dayPhaseAt(dayPosition(debug.clockT)))
  useEffect(() => {
    const timer = window.setInterval(() => setI(dayPhaseAt(dayPosition(debug.clockT))), 500)
    return () => window.clearInterval(timer)
  }, [])
  return i
}

export const DAY_PHASE_TITLES: readonly string[] = [
  'Evening: lamps warming up',
  'Night: snow and sky lanterns',
  'Pre-dawn: the blue hour',
  'Sunrise: lamps fading',
  'Day: market in daylight',
  'Golden hour: long warm light',
]

/** The clock time the day shows ("19:42"), polled slowly like the phase. */
export function useDayClockText(): string {
  const [text, setText] = useState(() => formatHours(dayHours()))
  useEffect(() => {
    const timer = window.setInterval(() => setText(formatHours(dayHours())), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return text
}

export const TOUCH_BUTTONS: ReadonlyArray<{ id: CamButton | 'reset'; label: string; glyph: string }> = [
  { id: 'zoomIn', label: 'Zoom in', glyph: '+' },
  { id: 'zoomOut', label: 'Zoom out', glyph: '−' },
  { id: 'rotL', label: 'Orbit left', glyph: '↺' },
  { id: 'rotR', label: 'Orbit right', glyph: '↻' },
  { id: 'tiltUp', label: 'Tilt up', glyph: '▲' },
  { id: 'tiltDown', label: 'Tilt down', glyph: '▼' },
  { id: 'reset', label: 'Reset view', glyph: '⌂' },
]

/** The compact view pad: zoom, orbit and tilt in two rows (recenter has its own floating button). */
export const VIEW_PAD_BUTTONS = (['zoomIn', 'rotL', 'tiltUp', 'zoomOut', 'rotR', 'tiltDown'] as const).map(
  (id) => TOUCH_BUTTONS.find((b) => b.id === id)!,
)
