import { useEffect, useRef, useState } from 'react'
import { blip, voicePitch } from '../audio/ambience'
import { useWorld } from '../world/core/store'
import { regionAt } from '../world/core/regions'
import { AUTO_MAX_DPR, RESOLUTION_STEPS, useSettings } from '../world/core/settings'
import { findNpc, type NpcDef } from '../world/characters/npcData'
import { moodOf, sim } from '../world/sim/core'
import './Hud.css'

const TYPE_MS = 24
/** An overheard line stays up this long after it has finished typing (plus a little per letter). */
const HOLD_MS = 2200
const HOLD_PER_CHAR_MS = 35
/** How often the title card checks which area the camera looks at. */
const REGION_POLL_MS = 250
/** Wait this long after mount, so the scene is visible before the idle countdown starts. */
const TITLE_DELAY_MS = 3000
/** The title card collapses to its small form this long after the delay, or on the first key press. */
const TITLE_IDLE_MS = 8000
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

/**
 * Title card state: collapsed (title only) after TITLE_DELAY_MS + TITLE_IDLE_MS or the first key press,
 * whichever comes first. H toggles it at any time.
 */
function useTitleCollapsed() {
  const [collapsed, setCollapsed] = useState(false)
  // true until the auto-collapse has happened or the visitor has taken over with H
  const auto = useRef(true)

  useEffect(() => {
    const collapse = () => {
      if (!auto.current) return
      auto.current = false
      setCollapsed(true)
    }
    const timer = window.setTimeout(collapse, TITLE_DELAY_MS + TITLE_IDLE_MS)
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'KeyH') {
        // leave Ctrl/Cmd/Alt+H to the browser and other shortcuts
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
  }, [])

  return collapsed
}

/** Sound volume and render resolution. Opens from the settings button; closes on Esc or a click elsewhere. */
function SettingsPanel({ onClose }: { onClose: () => void }) {
  const volume = useSettings((s) => s.volume)
  const resolution = useSettings((s) => s.resolution)
  const setVolume = useSettings((s) => s.setVolume)
  const setResolution = useSettings((s) => s.setResolution)
  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // capture phase + stopPropagation: Escape only closes the panel, it does not also stop following a person
    const key = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      if (ref.current && t && !ref.current.contains(t) && !t.closest('.hud-settings-toggle')) onClose()
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('pointerdown', down)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('pointerdown', down)
    }
  }, [onClose])

  // hand the keyboard back to the camera after a slider or button, so the arrow keys pan again
  const release = (e: { currentTarget: HTMLElement }) => e.currentTarget.blur()
  const pct = Math.round(volume * 100)

  return (
    <div className="hud-card hud-settings" ref={ref} role="dialog" aria-label="Settings">
      <label className="hud-setting">
        <span>
          sound volume <b>{muted ? 'muted' : `${pct}%`}</b>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={pct}
          aria-label="Sound volume"
          onChange={(e) => {
            setVolume(Number(e.target.value) / 100)
            if (muted && Number(e.target.value) > 0) setMuted(false)
          }}
          onPointerUp={release}
          onKeyUp={release}
        />
      </label>
      <div className="hud-setting">
        <span>
          resolution <b>{resolution === 'auto' ? `auto (up to ${AUTO_MAX_DPR}x)` : `${resolution}x`}</b>
        </span>
        <div className="hud-seg" role="group" aria-label="Resolution">
          {(['auto', ...RESOLUTION_STEPS] as const).map((r) => (
            <button
              key={r}
              type="button"
              className="hud-seg-btn"
              aria-pressed={resolution === r}
              onClick={(e) => {
                setResolution(r)
                release(e)
              }}
            >
              {r === 'auto' ? 'auto' : `${r}x`}
            </button>
          ))}
        </div>
        <small>Higher is sharper but heavier. Auto lowers it when the frame rate drops.</small>
      </div>
    </div>
  )
}

/** The area the camera looks at, polled from the store's mutable focus (which never triggers re-renders itself). */
function useRegion() {
  const [region, setRegion] = useState(() => {
    const f = useWorld.getState().focus
    return regionAt(f.x, f.z)
  })
  useEffect(() => {
    const timer = window.setInterval(() => {
      const f = useWorld.getState().focus
      const r = regionAt(f.x, f.z)
      setRegion((prev) => (prev.id === r.id ? prev : r))
    }, REGION_POLL_MS)
    return () => window.clearInterval(timer)
  }, [])
  return region
}

/** DOM overlay: title card (area at the camera focus), actions, settings, hovered name and the overheard caption. */
export function Hud() {
  const titleCollapsed = useTitleCollapsed()
  const photo = useWorld((s) => s.photo)
  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)
  const watching = useWorld((s) => s.watching)
  const hovered = useWorld((s) => s.hovered)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const region = useRegion()
  const watched = watching ? findNpc(watching) : undefined
  const hoveredNpc = hovered && hovered !== watching ? findNpc(hovered) : undefined

  return (
    <div className={photo ? 'hud is-photo' : 'hud'}>
      <div className="hud-actions">
        <button type="button" className="hud-card hud-action" onClick={() => setMuted(!muted)} aria-pressed={muted}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '4px' }}>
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
          {muted ? 'sound off' : 'sound on'} <kbd>M</kbd>
        </button>
        <button type="button" className="hud-card hud-action hud-settings-toggle" onClick={() => setSettingsOpen((o) => !o)} aria-pressed={settingsOpen} aria-expanded={settingsOpen}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '5px' }}>
            <path d="M2 4.5h12M2 8h12M2 11.5h12" />
            <circle cx="5" cy="4.5" r="1.5" fill="currentColor" />
            <circle cx="10.5" cy="8" r="1.5" fill="currentColor" />
            <circle cx="6.5" cy="11.5" r="1.5" fill="currentColor" />
          </svg>
          settings
        </button>
      </div>
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      <div className={titleCollapsed ? 'hud-card hud-title is-collapsed' : 'hud-card hud-title'}>
        <span className="hud-region-sub">Winter Market · {region.strip}</span>
        <h1 key={region.id}>{region.name}</h1>
        <p>
          WASD / drag to pan · right-drag or Q/R to orbit · PgUp/PgDn to tilt · scroll to zoom (in to see inside, out
          for the whole case) · Home resets · click a person to follow · P photo · H hides this
        </p>
      </div>

      {hoveredNpc && !watched && (
        <div className="hud-card hud-prompt">
          {hoveredNpc.name} <small>· click to follow</small>
        </div>
      )}

      {watched && <Overheard key={watched.id} npc={watched} />}
    </div>
  )
}

const SIM_POLL_MS = 150

/** What the followed person is up to, and either the conversation they are in or their own small talk. */
function Overheard({ npc }: { npc: NpcDef }) {
  const [now, setNow] = useState<{ status: string; mood: string; line: { speaker: string; text: string; seq: number } | null }>({ status: '', mood: 'calm', line: null })
  useEffect(() => {
    const timer = window.setInterval(() => {
      const a = sim.agents.get(npc.id)
      if (!a) return
      const mood = moodOf(a)
      setNow((p) => (p.status === a.status && p.mood === mood && p.line?.seq === a.convo?.seq ? p : { status: a.status, mood, line: a.convo }))
    }, SIM_POLL_MS)
    return () => window.clearInterval(timer)
  }, [npc.id])
  // where their own small talk has got to, kept while a live conversation takes the caption over
  const [ownAt, setOwnAt] = useState(0)
  const note = `${MOOD_WORD[now.mood] ?? ''}${now.status}`
  return now.line ? (
    <Caption key={now.line.seq} speaker={now.line.speaker} lines={[now.line.text]} note={note} once />
  ) : (
    <Caption key="own" speaker={npc.name} lines={captionLines(npc)} note={note} start={ownAt} onIndex={setOwnAt} />
  )
}
const MOOD_WORD: Record<string, string> = { happy: 'cheerful, ', laugh: 'laughing, ', sad: 'a bit lonely, ', surprised: 'wide-eyed, ', sleepy: 'sleepy, ' }

/** Everything a person says, in order: their first lines, then each further conversation. */
function captionLines(def: { lines: readonly string[]; repeat?: readonly (readonly string[])[] }): readonly string[] {
  return def.repeat ? [...def.lines, ...def.repeat.flat()] : def.lines
}

/** Overheard speech of the followed person: types out each line, holds it, then moves on (looping). Click skips ahead. */
function Caption({ speaker, lines, note, once = false, start = 0, onIndex }: { speaker: string; lines: readonly string[]; note?: string; once?: boolean; start?: number; onIndex?: (i: number) => void }) {
  const [index, setIndex] = useState(start)
  useEffect(() => {
    onIndex?.(index)
  }, [onIndex, index])
  const [shown, setShown] = useState(0)
  const text = lines[index % lines.length] ?? ''
  const done = shown >= text.length

  useEffect(() => {
    if (done) {
      // a line of a live conversation stays up until the next one
      if (once) return
      const id = window.setTimeout(() => {
        setIndex((i) => i + 1)
        setShown(0)
      }, HOLD_MS + text.length * HOLD_PER_CHAR_MS)
      return () => window.clearTimeout(id)
    }
    // a soft blip per letter (not for spaces), pitched per speaker
    if (shown > 0 && text[shown - 1] !== ' ') blip(voicePitch(speaker))
    const id = window.setTimeout(() => setShown((n) => n + 1), TYPE_MS)
    return () => window.clearTimeout(id)
  }, [shown, done, once, speaker, text])

  const onClick = () => {
    if (done) {
      if (once) return
      setIndex((i) => i + 1)
      setShown(0)
    } else setShown(text.length)
  }

  return (
    <button type="button" className="hud-card hud-caption" onClick={onClick} aria-live="polite">
      <span className="hud-name">{speaker}</span>
      <span className="hud-text">
        {text.slice(0, shown)}
        {/* invisible remainder keeps the box size steady while typing */}
        <span className="hud-ghost">{text.slice(shown)}</span>
      </span>
      <span className="hud-next">
        {note && <span className="hud-note">{note}</span>}
        <kbd>Esc</kbd> or click the ground to stop following
      </span>
    </button>
  )
}
