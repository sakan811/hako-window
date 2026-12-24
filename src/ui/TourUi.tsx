/**
 * The guided tour's part of the HUD (core/tour.ts runs it): the card that says what is on show, the note left behind when the
 * visitor wanders off, the panel to start it or jump to a district, and the welcome of a first visit. Keys and drags: useTourInput.ts.
 */
import type { MouseEvent, RefObject } from 'react'
import { sectionDef } from '../world/core/sections'
import {
  endTour,
  nextStop,
  prevStop,
  startTour,
  toggleTour,
  TOUR_CHAPTERS,
  tourMinutes,
  useTour,
} from '../world/core/tour'
import { TOUR_STOPS } from '../world/core/tourStops'
import { BackIcon, NextIcon, PauseIcon, PlayIcon, TourIcon } from './icons'
import './TourUi.css'

const TOUR_LENGTH = tourMinutes()

/** After a mouse click a button lets go of the focus, so that Space pauses the tour instead of pressing it again. */
const press = (act: () => void) => (e: MouseEvent<HTMLElement>) => {
  if (e.detail > 0) e.currentTarget.blur()
  act()
}
/** For a button that disappears when pressed: a keyboard goes on at `next` instead of at the top of the page. */
const pressOn = (act: () => void, next: string) => (e: MouseEvent<HTMLElement>) => {
  if (e.detail === 0) requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector<HTMLElement>(next)?.focus()))
  act()
}
const MAIN = '.hud-tour-btn.is-main'

/** One bar per district, filled as far as the tour has come. */
function TourProgress({ index }: { index: number }) {
  return (
    <div
      className="hud-tour-progress"
      role="progressbar"
      aria-label="Tour progress"
      aria-valuemin={1}
      aria-valuemax={TOUR_STOPS.length}
      aria-valuenow={index + 1}
    >
      {TOUR_CHAPTERS.map((c) => (
        <i key={c.from} style={{ flexGrow: c.count }}>
          <b style={{ width: `${Math.min(1, Math.max(0, (index + 1 - c.from) / c.count)) * 100}%` }} />
        </i>
      ))}
    </div>
  )
}

/** What the tour is showing, with its controls. */
export function TourCard({ onStops }: { onStops: () => void }) {
  const mode = useTour((s) => s.mode)
  const index = useTour((s) => s.index)
  const stop = TOUR_STOPS[index]!
  const chapter = TOUR_CHAPTERS.find((c) => index >= c.from && index < c.from + c.count)
  const playing = mode === 'playing'
  const last = index === TOUR_STOPS.length - 1
  return (
    <section className="hud-card hud-tour" aria-label="Guided tour">
      <TourProgress index={index} />
      <div role="status">
        <div className="hud-tour-copy" key={stop.id}>
          <span className="hud-tour-where">
            {chapter ? `${chapter.name} · ${index - chapter.from + 1} of ${chapter.count}` : 'Guided tour'}
          </span>
          <h2>{stop.title}</h2>
          <p>{stop.text}</p>
        </div>
      </div>
      <div className="hud-tour-controls">
        <button type="button" className="hud-tour-btn" aria-label="Previous stop" title="Previous stop ([)" disabled={index === 0} onClick={press(prevStop)}>
          <BackIcon size={20} />
        </button>
        <button
          type="button"
          className="hud-tour-btn is-main"
          aria-label={playing ? 'Pause tour' : 'Play tour'}
          title={playing ? 'Pause (Space)' : 'Play (Space)'}
          onClick={press(toggleTour)}
        >
          {playing ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
        </button>
        <button type="button" className="hud-tour-btn" aria-label={last ? 'Finish tour' : 'Next stop'} title={last ? 'Finish (])' : 'Next stop (])'} onClick={press(nextStop)}>
          <NextIcon size={20} />
        </button>
        <span className="hud-tour-gap" />
        <button type="button" className="hud-tour-btn is-text hud-tour-toggle" onClick={press(onStops)}>
          Districts
        </button>
        <button type="button" className="hud-tour-btn is-text" title="End the tour here (Esc)" aria-label="End tour" onClick={pressOn(endTour, '.hud-tour-toggle')}>
          <span>
            End<span className="hud-tour-long"> tour</span>
          </span>
        </button>
      </div>
    </section>
  )
}

/** Left behind while the visitor looks round on their own. */
export function TourAway() {
  const index = useTour((s) => s.index)
  return (
    <div className="hud-card hud-tour-away" role="status">
      <button type="button" className="hud-tour-resume" onClick={pressOn(toggleTour, MAIN)}>
        <PlayIcon size={16} />
        <span>
          <strong>Back to the tour</strong>
          <small>Waiting at {TOUR_STOPS[index]!.title}</small>
        </span>
      </button>
      <button type="button" className="hud-close-btn" aria-label="End tour" onClick={pressOn(endTour, '.hud-tour-toggle')}>
        ×
      </button>
    </div>
  )
}

/** Start, carry on, or join the tour at a district. */
export function TourPanel({ panelRef, dialog, onClose }: { panelRef: RefObject<HTMLDivElement | null>; dialog: boolean; onClose: () => void }) {
  const mode = useTour((s) => s.mode)
  const index = useTour((s) => s.index)
  const begun = index > 0
  const start = (i: number) => {
    startTour(i)
    onClose()
  }
  const carryOn = () => {
    if (mode === 'off') startTour(index)
    else if (mode !== 'playing') toggleTour()
    onClose()
  }
  return (
    <div
      className="hud-card hud-tour-panel"
      ref={panelRef}
      role={dialog ? 'dialog' : undefined}
      tabIndex={dialog ? -1 : undefined}
      aria-label={dialog ? 'Guided tour' : undefined}
    >
      {dialog && (
        <div className="hud-panel-head">
          <h2>Guided tour</h2>
          <button type="button" className="hud-close-btn" aria-label="Close guided tour" onClick={onClose}>
            ×
          </button>
        </div>
      )}
      <p className="hud-pamphlet-note">
        Every district and every room in about {TOUR_LENGTH} minutes. Pause, skip or wander off whenever you like; the tour waits for you.
      </p>
      <button type="button" className="hud-primary-btn" onClick={carryOn}>
        <TourIcon size={18} />
        {begun ? `Carry on at ${TOUR_STOPS[index]!.title}` : 'Start the tour'}
      </button>
      {begun && (
        <button type="button" className="hud-help-btn" onClick={() => start(0)}>
          Start from the beginning
        </button>
      )}
      <div className="hud-tour-chapters" role="group" aria-label="Join the tour at a district">
        {TOUR_CHAPTERS.map((c) => {
          const here = begun && index >= c.from && index < c.from + c.count
          return (
            <button key={c.from} type="button" className={`hud-dir-item${here ? ' is-active' : ''}`} onClick={() => start(c.from)}>
              <span className="hud-dir-row">
                <span className="hud-dir-name">{c.name}</span>
                <span className="hud-dir-tag">
                  {c.count} stops · {tourMinutes(c.from, c.from + c.count)} min
                </span>
              </span>
              <span className="hud-dir-sub">{sectionDef(c.section)?.subtitle}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** First visit on a desktop: what this is, and two ways to begin. */
export function WelcomeCard({ minutes, resume, onTour, onExplore }: { minutes: number; resume: boolean; onTour: () => void; onExplore: () => void }) {
  return (
    <aside className="hud-card hud-welcome" aria-label="Welcome">
      <div className="hud-welcome-copy">
        <h2>Welcome to Fuyu Market</h2>
        <p>Click a district to step into it, or let the tour show you round. Drag to look about, scroll to zoom.</p>
      </div>
      <div className="hud-welcome-actions">
        <button type="button" className="hud-primary-btn" onClick={pressOn(onTour, MAIN)}>
          <TourIcon size={18} />
          {resume ? 'Carry on with the tour' : 'Take the tour'} · {minutes} min
        </button>
        <button type="button" className="hud-help-btn" onClick={onExplore}>
          Look around myself
        </button>
      </div>
    </aside>
  )
}
