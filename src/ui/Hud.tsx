import { useEffect, useState } from 'react'
import { blip, voicePitch } from '../audio/ambience'
import { useWorld } from '../world/core/store'
import { Joystick } from './Joystick'
import './Hud.css'

const TYPE_MS = 24

/** DOM overlay: title card, talk prompt, and the dialogue box. */
export function Hud() {
  const nearby = useWorld((s) => s.nearbyNpc)
  const dialogue = useWorld((s) => s.dialogue)
  const advance = useWorld((s) => s.advanceDialogue)
  const interact = useWorld((s) => s.nearbyInteract)
  const photo = useWorld((s) => s.photo)
  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)

  return (
    <div className={photo ? 'hud is-photo' : 'hud'}>
      <button type="button" className="hud-card hud-sound" onClick={() => setMuted(!muted)} aria-pressed={muted}>
        {muted ? '🔇 sound off' : '🔊 sound on'} <kbd>M</kbd>
      </button>
      <div className="hud-card hud-title">
        <h1>Winter Market</h1>
        <p>WASD / arrows to walk · Shift to run · E to talk · scroll to zoom · drag to look around · right-drag or Q/R to rotate</p>
      </div>

      {nearby && !dialogue && (
        <div className="hud-card hud-prompt">
          Press <kbd>E</kbd> to talk to {nearby.name}
        </div>
      )}

      {interact && !nearby && !dialogue && (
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
        />
      )}
    </div>
  )
}

function DialogueBox({ speaker, text, onNext }: { speaker: string; text: string; onNext: () => void }) {
  const [shown, setShown] = useState(0)
  const done = shown >= text.length

  useEffect(() => {
    if (done) return
    // a soft blip per letter (not for spaces), pitched per speaker
    if (shown > 0 && text[shown - 1] !== ' ') blip(voicePitch(speaker))
    const id = window.setTimeout(() => setShown((n) => n + 1), TYPE_MS)
    return () => window.clearTimeout(id)
  }, [shown, done, speaker, text])

  const onClick = () => {
    if (done) onNext()
    else setShown(text.length)
  }

  return (
    <button type="button" className="hud-card hud-dialogue" onClick={onClick}>
      <span className="hud-name">{speaker}</span>
      <span className="hud-text">
        {text.slice(0, shown)}
        {/* invisible remainder keeps the box size steady while typing */}
        <span className="hud-ghost">{text.slice(shown)}</span>
      </span>
      <span className={done ? 'hud-next is-ready' : 'hud-next'}>{done ? '▸ E / click to continue' : ''}</span>
    </button>
  )
}
