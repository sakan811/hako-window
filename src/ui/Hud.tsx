import { useEffect, useRef, useState } from 'react'
import { blip, voicePitch } from '../audio/ambience'
import { useWorld } from '../world/core/store'
import { typing } from '../world/core/input'
import { Joystick } from './Joystick'
import './Hud.css'

const TYPE_MS = 24
/** Wait this long after mount, so the scene is visible before the idle countdown starts. */
const TITLE_DELAY_MS = 3000
/** The title card collapses to its small form this long after the delay, or on the first key press. */
const TITLE_IDLE_MS = 8000
/** Bare modifier presses (e.g. Shift to run) do not count as interaction. */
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
  // true until the auto-collapse has happened or the player has taken over with H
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

/** DOM overlay: title card, talk prompt, and the dialogue box. */
export function Hud() {
  const titleCollapsed = useTitleCollapsed()
  const nearby = useWorld((s) => s.nearbyNpc)
  const dialogue = useWorld((s) => s.dialogue)
  const advance = useWorld((s) => s.advanceDialogue)
  const choose = useWorld((s) => s.chooseDialogue)
  const interact = useWorld((s) => s.nearbyInteract)
  const seat = useWorld((s) => s.seat)
  const photo = useWorld((s) => s.photo)
  const pov = useWorld((s) => s.pov)
  const setPov = useWorld((s) => s.setPov)
  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)

  return (
    <div className={photo ? 'hud is-photo' : 'hud'}>
      <div className="hud-actions">
        <button type="button" className="hud-card hud-action" onClick={() => setPov(!pov)} aria-pressed={pov}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '5px' }}>
            <circle cx="8" cy="4.2" r="2.2" fill="currentColor" />
            <path d="M4.5 14v-4.2a3.5 3.5 0 0 1 7 0V14" />
          </svg>
          {pov ? 'iso view' : 'street view'} <kbd>V</kbd>
        </button>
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
      </div>
      <div className={titleCollapsed ? 'hud-card hud-title is-collapsed' : 'hud-card hud-title'}>
        <h1>Winter Market</h1>
        <p>
          {pov
            ? 'Street View · drag or Q/R to look · WASD to walk · scroll to zoom · V / Esc to exit · H hides/shows this'
            : 'WASD / arrows to walk · Shift to run · E to talk · V street view · scroll to zoom · right-drag or Q/R to rotate · H hides/shows this'}
        </p>
      </div>

      {seat && !dialogue && (
        <div className="hud-card hud-prompt">
          Press <kbd>E</kbd> to stand up
        </div>
      )}

      {nearby && !seat && !dialogue && (
        <div className="hud-card hud-prompt">
          Press <kbd>E</kbd> to talk to {nearby.name}
        </div>
      )}

      {interact && !nearby && !seat && !dialogue && (
        <div className="hud-card hud-prompt">
          Press <kbd>E</kbd> to {interact.prompt}
        </div>
      )}

      <Joystick />

      {dialogue && (
        <DialogueBox
          key={`${dialogue.speaker}:${dialogue.index}`}
          speaker={dialogue.speaker}
          text={dialogue.lines[dialogue.index] ?? ""}
          onNext={advance}
          choices={dialogue.index >= dialogue.lines.length - 1 ? dialogue.choices : undefined}
          onChoose={choose}
        />
      )}
    </div>
  )
}

function DialogueBox({
  speaker,
  text,
  onNext,
  choices,
  onChoose,
}: {
  speaker: string
  text: string
  onNext: () => void
  choices?: { label: string }[]
  onChoose: (i: number) => void
}) {
  const [shown, setShown] = useState(0)
  const done = shown >= text.length

  // let the E/Space/Enter handler finish the line first instead of skipping it unseen
  useEffect(() => {
    typing.done = done
    typing.finish = () => setShown(text.length)
    return () => {
      typing.done = true
      typing.finish = null
    }
  }, [done, text])

  useEffect(() => {
    if (done) return
    // a soft blip per letter (not for spaces), pitched per speaker
    if (shown > 0 && text[shown - 1] !== ' ') blip(voicePitch(speaker))
    const id = window.setTimeout(() => setShown((n) => n + 1), TYPE_MS)
    return () => window.clearTimeout(id)
  }, [shown, done, speaker, text])

  const onClick = () => {
    if (done && choices) return
    if (done) onNext()
    else setShown(text.length)
  }

  return (
    <div className="hud-dialogue-wrap">
    <button type="button" className="hud-card hud-dialogue" onClick={onClick}>
      <span className="hud-name">{speaker}</span>
      <span className="hud-text">
        {text.slice(0, shown)}
        {/* invisible remainder keeps the box size steady while typing */}
        <span className="hud-ghost">{text.slice(shown)}</span>
      </span>
      <span className={done ? 'hud-next is-ready' : 'hud-next'}>
        {done ? (choices ? 'pick 1 / 2 / 3 or click' : '▸ E / click to continue') : ''}
      </span>
    </button>
    {done && choices && (
      <div className="hud-choices">
        {choices.map((c, i) => (
          <button key={i} type="button" className="hud-card hud-choice" onClick={() => onChoose(i)}>
            <kbd>{i + 1}</kbd> {c.label}
          </button>
        ))}
      </div>
    )}
    </div>
  )
}
