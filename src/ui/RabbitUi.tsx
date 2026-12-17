import { interiorDef } from '../world/core/interiors'
import { leaveInterior, useRabbit } from '../world/core/rabbit'
import './RabbitUi.css'

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * The rabbit-hole overlay (world/core/rabbit.ts): the paper "loading" card that wipes over the screen as you go into or
 * out of a building, the "click to go inside" hint over a hovered building, and the name plate with a way out while inside.
 */
export function RabbitUi() {
  const veil = useRabbit((s) => s.veil)
  const label = useRabbit((s) => s.label)
  const hover = useRabbit((s) => s.hover)
  const inside = useRabbit((s) => s.inside)
  const hoverName = hover ? interiorDef(hover)?.name : undefined
  const insideName = inside ? interiorDef(inside)?.name : undefined
  return (
    <div className="rabbit-ui">
      <div className={`rabbit-veil${veil ? ' is-closed' : ''}`} aria-hidden={!veil}>
        <div className="rabbit-card">
          <span className="rabbit-ring" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <strong>{label}</strong>
          <span className="rabbit-sub">loading the room…</span>
        </div>
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {veil ? label : insideName ? `Inside ${insideName}. Press Escape to step back outside.` : ''}
      </p>
      {hoverName && !inside && !veil && <div className="hud-card rabbit-hint">click to go inside {hoverName}</div>}
      {insideName && (
        <div className="hud-card rabbit-plate">
          <span>{capital(insideName)}</span>
          <button type="button" onClick={() => leaveInterior()}>
            step outside <kbd>Esc</kbd>
          </button>
        </div>
      )}
    </div>
  )
}
