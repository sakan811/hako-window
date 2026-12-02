import { useEffect, useState } from 'react'
import { useWorld } from '../world/core/store'
import './Hud.css'

const TYPE_MS = 24

/** DOM overlay: title card, talk prompt, and the dialogue box. */
export function Hud() {
  const nearby = useWorld((s) => s.nearbyNpc)
  const dialogue = useWorld((s) => s.dialogue)
  const advance = useWorld((s) => s.advanceDialogue)

  return (
    <div className="hud">
      <div className="hud-card hud-title">
        <h1>Winter Market</h1>
        <p>WASD / arrows to walk · Shift to run · E to talk · scroll to zoom · drag to look around · right-drag or Q/R to rotate</p>
      </div>

      {nearby && !dialogue && (
        <div className="hud-card hud-prompt">
          Press <kbd>E</kbd> to talk to {nearby.name}
        </div>
      )}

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
    const id = window.setTimeout(() => setShown((n) => n + 1), TYPE_MS)
    return () => window.clearTimeout(id)
  }, [shown, done])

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
