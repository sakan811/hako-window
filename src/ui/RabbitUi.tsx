import { interiorDef } from '../world/core/interiors'
import { useRabbit } from '../world/core/rabbit'
import { sectionDef } from '../world/core/sections'
import { useWorld } from '../world/core/store'
import './RabbitUi.css'

/**
 * The multi-layer rabbit-hole overlay (world/core/rabbit.ts):
 * - Layer 0 (Overview Hub): hovering a district shows "click to explore <District>".
 * - Layer 1 (District):     hovering a building shows "click to go inside <Building>".
 * - Transitions wipe a paper loading card over the screen while lazy chunks load and swap.
 */
export function RabbitUi() {
  const veil = useRabbit((s) => s.veil)
  const label = useRabbit((s) => s.label)
  const sub = useRabbit((s) => s.sub)
  const hover = useRabbit((s) => s.hover)
  const hoverKind = useRabbit((s) => s.hoverKind)
  const section = useRabbit((s) => s.section)
  const inside = useRabbit((s) => s.inside)

  const hoverSectionName = hoverKind === 'section' && hover ? sectionDef(hover)?.name : undefined
  const hoverBuildingName = hoverKind === 'building' && hover ? interiorDef(hover)?.name : undefined
  const insideName = inside ? interiorDef(inside)?.name : undefined
  const sectionName = section ? sectionDef(section)?.name : undefined

  const photo = useWorld((s) => s.photo)
  const hint =
    photo
      ? ''
      : !veil && !inside && hoverBuildingName
      ? `click to go inside ${hoverBuildingName}`
      : !veil && !section && hoverSectionName
        ? `click to explore ${hoverSectionName}`
        : ''

  const liveStatus = veil
    ? label
    : insideName
      ? `Inside ${insideName}. Press Escape to step back outside.`
      : sectionName
        ? `Exploring ${sectionName}. Press Escape to return to the map.`
        : 'Overview map. Click a district to explore.'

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
          <span className="rabbit-sub">{sub || 'loading…'}</span>
        </div>
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {liveStatus}
      </p>
      {hint && <div className="hud-card rabbit-hint">{hint}</div>}
    </div>
  )
}
