import { useEffect, useRef, useState } from 'react'
import { isChristmas } from '../world/core/christmas'
import { isNewYear } from '../world/core/newYear'
import { DAY_PHASES, dayHours, formatHours, setDayHour, syncDayToReal, selectDayPhase, setDayLocked, switchChristmas, switchNewYear, useDayControl } from '../world/core/daycycle'
import { debug } from '../world/core/debug'
import { motion } from '../world/core/motion'
import { autoMaxDpr, RESOLUTION_STEPS, useSettings, type CaptionSize, type ParticleDensity } from '../world/core/settings'
import type { ScrollMode } from '../world/core/wheelInput'
import { useWorld } from '../world/core/store'
import { PanelHead } from './HudPanels'
import { blurOnPointer, useDismissOnOutsideOrEsc, useMediaQuery, useDayPhaseIndex } from './hudHooks'
import { useDialogFocus } from './useDialogFocus'
import { TOUR_IDLE_S } from './useIdleTour'

// The settings panel: settings only; anything to start or visit belongs in Guide.tsx.

const PARTICLE_DENSITY_OPTIONS: ReadonlyArray<{ value: ParticleDensity; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const CAPTION_SIZE_OPTIONS: ReadonlyArray<{ value: CaptionSize; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
]

const SCROLL_OPTIONS: ReadonlyArray<{ value: ScrollMode; label: string; note: string }> = [
  { value: 'auto', label: 'Auto', note: 'A mouse wheel zooms; two fingers on a touchpad move the view, and a pinch zooms.' },
  { value: 'pan', label: 'Move', note: 'Scrolling always moves the view. Pinch, or hold Ctrl or Cmd, to zoom.' },
  { value: 'zoom', label: 'Zoom', note: 'Scrolling always zooms. Drag to move the view.' },
]

/** A setting that is on or off. */
function SettingToggle({
  label,
  note,
  on,
  disabled,
  onChange,
}: {
  label: string
  note: string
  on: boolean
  disabled?: boolean
  onChange: (on: boolean) => void
}) {
  return (
    <div className="hud-toggle-row">
      <div className="hud-toggle-copy">
        <span>{label}</span>
        <small>{note}</small>
      </div>
      <button
        type="button"
        className="hud-toggle-btn"
        aria-pressed={on}
        aria-label={label}
        disabled={disabled}
        onClick={(e) => {
          onChange(!on)
          blurOnPointer(e)
        }}
      >
        {on ? 'On' : 'Off'}
      </button>
    </div>
  )
}

/** Hand the keyboard back to the camera after a pointer used a slider, so the arrow keys pan again (keyboard users keep their focus). */
const releaseSlider = (e: { currentTarget: HTMLElement }) => e.currentTarget.blur()

/** A volume from 0 to 1. */
function VolumeSlider({ label, value, shown, onChange }: { label: string; value: number; shown?: string; onChange: (v: number) => void }) {
  const pct = Math.round(value * 100)
  return (
    <label className="hud-setting">
      <span>
        {label} <b>{shown ?? `${pct}%`}</b>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={releaseSlider}
        onPointerCancel={releaseSlider}
      />
    </label>
  )
}

/** Puts every saved setting back; asks once more before it does. */
function ResetSettings() {
  const [asked, setAsked] = useState(false)
  // Safari does not focus a tapped button, so losing focus alone would leave it armed
  useEffect(() => {
    if (!asked) return
    const t = window.setTimeout(() => setAsked(false), 5000)
    return () => window.clearTimeout(t)
  }, [asked])
  return (
    <button
      type="button"
      className="hud-help-btn"
      onBlur={() => setAsked(false)}
      onClick={() => {
        if (!asked) {
          setAsked(true)
          return
        }
        setAsked(false)
        useSettings.getState().reset()
        useWorld.getState().setMuted(useSettings.getState().muted)
      }}
    >
      {asked ? 'Put everything back? Press again' : 'Reset all settings'}
    </button>
  )
}

/** Sound, time of day, events, picture, motion and captions. Things to start or visit are in the guide's Events tab instead. */
export function SettingsPanel({ onClose, onHelp }: { onClose: () => void; onHelp?: () => void }) {
  const s = useSettings()
  const christmas = isChristmas()
  const newYear = isNewYear()
  const muted = useWorld((w) => w.muted)
  const setMuted = useWorld((w) => w.setMuted)
  const ref = useRef<HTMLDivElement>(null)
  const locked = useDayControl((d) => d.locked)
  const synced = useDayControl((d) => d.synced)
  const dusk = useDayControl((d) => d.dusk)
  const [dayMinutes, setDayMinutes] = useState(() => dayHours() * 60)
  const readDay = () => setDayMinutes(dayHours() * 60)
  useEffect(() => {
    const timer = window.setInterval(() => setDayMinutes(dayHours() * 60), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const clock = formatHours(dayMinutes / 60)
  const dayPhase = useDayPhaseIndex()
  const coarse = useMediaQuery('(pointer: coarse)')
  const finePointer = useMediaQuery('(any-pointer: fine)')
  const calm = s.calmMotion || motion.system

  useDismissOnOutsideOrEsc(true, ref, '.hud-settings-toggle', onClose)
  useDialogFocus(ref, !onHelp)

  return (
    <div
      className="hud-card hud-settings"
      ref={ref}
      // inside the compact sheet (which passes onHelp) the sheet is the dialog
      role={onHelp ? undefined : 'dialog'}
      tabIndex={-1}
      aria-label={onHelp ? undefined : 'Settings'}
    >
      {onHelp ? (
        <button type="button" className="hud-help-btn" onClick={onHelp}>
          Show touch gestures
        </button>
      ) : (
        <PanelHead title="Settings" onClose={onClose} />
      )}

      <div className="hud-settings-section">
        <h3>Sound</h3>
        <VolumeSlider
          label="Master volume"
          value={s.volume}
          shown={muted ? 'muted' : undefined}
          onChange={(v) => {
            s.setVolume(v)
            if (muted && v > 0) setMuted(false)
          }}
        />
        <VolumeSlider label="Ambience and bells" value={s.ambienceVolume} onChange={s.setAmbienceVolume} />
        <VolumeSlider label="Music box" value={s.musicVolume} onChange={s.setMusicVolume} />
      </div>

      <div className="hud-settings-section">
        <h3>Time of day</h3>
        <div className="hud-setting">
          <span>
            Clock{' '}
            <b>
              {clock} · {locked !== null ? `held: ${DAY_PHASES[locked]}` : dusk ? 'waiting at dusk' : synced ? 'your local time' : 'running'}
            </b>
          </span>
          <input
            type="range"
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
            onPointerUp={releaseSlider}
            onPointerCancel={releaseSlider}
          />
          <div className="hud-seg hud-seg-phases" role="group" aria-label="Phase of the day">
            {DAY_PHASES.map((name, i) => (
              <button
                key={name}
                type="button"
                className="hud-seg-btn"
                aria-pressed={dayPhase === i}
                onClick={(e) => {
                  selectDayPhase(i, debug.clockT)
                  readDay()
                  blurOnPointer(e)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <small>
            {locked !== null
              ? 'The clock stands still. Drag to pick another hour, or jump to a phase.'
              : dusk
                ? 'The market waits at dusk, lights on, until evening comes to your clock. Drag to pick another hour, or jump to a phase.'
                : 'Keeps passing in real time. Drag to pick another hour, or jump to a phase.'}
          </small>
          {synced ? (
            <p className="hud-sync-note" role="status">
              Following your local time
            </p>
          ) : (
            <button
              type="button"
              className="hud-seg-btn hud-sync-btn"
              onClick={(e) => {
                syncDayToReal()
                readDay()
                // this button goes away: a keyboard stays in the panel
                if (e.detail === 0) ref.current?.focus({ preventScroll: true })
              }}
            >
              Use my local time
            </button>
          )}
        </div>
        <SettingToggle
          label="Hold this time of day"
          note="Stops the clock at the hour it shows."
          on={locked !== null}
          onChange={(on) => setDayLocked(on, debug.clockT)}
        />
      </div>

      <div className="hud-settings-section">
        <h3>Events</h3>
        <SettingToggle
          label="Random events"
          note="Every minute or so one that suits the hour starts by itself. The market's own bells, lanterns and fireworks always go on."
          on={s.surprises}
          onChange={s.setSurprises}
        />
        <SettingToggle
          label="Christmas mode"
          note={
            s.christmasMode === 'off'
              ? 'Off until you reload. Comes on by itself on 24 and 25 December.'
              : 'Lights on all day and bells at midnight. Comes on by itself on 24 and 25 December.'
          }
          on={christmas}
          onChange={switchChristmas}
        />
        <SettingToggle
          label="New Year mode"
          note={
            s.newYearMode === 'off'
              ? 'Off until you reload. Comes on by itself on 31 December and 1 January.'
              : 'Counts down the last minute to midnight, then fireworks. Comes on by itself on 31 December and 1 January.'
          }
          on={newYear}
          onChange={switchNewYear}
        />
        <div className="hud-setting">
          <small>To start an event or jump to an hour of Christmas or New Year, open Places and pick Events.</small>
        </div>
      </div>

      <div className="hud-settings-section">
        <h3>Picture</h3>
        <div className="hud-setting">
          <span>
            Render scale <b>{s.resolution === 'auto' ? `auto (up to ${Math.round(autoMaxDpr(coarse) * 100) / 100}x)` : `${s.resolution}x`}</b>
          </span>
          <div className="hud-seg" role="group" aria-label="Render scale">
            {(['auto', ...RESOLUTION_STEPS] as const).map((r) => (
              <button
                key={r}
                type="button"
                className="hud-seg-btn"
                aria-pressed={s.resolution === r}
                onClick={(e) => {
                  s.setResolution(r)
                  blurOnPointer(e)
                }}
              >
                {r === 'auto' ? 'Auto' : `${r}x`}
              </button>
            ))}
          </div>
          <small>Higher is sharper but heavier. Auto lowers it when the frame rate drops.</small>
        </div>

        <div className="hud-setting">
          <span>
            Particle density <b>{s.particleDensity}</b>
          </span>
          <div className="hud-seg" role="group" aria-label="Particle density">
            {PARTICLE_DENSITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="hud-seg-btn"
                aria-pressed={s.particleDensity === opt.value}
                onClick={(e) => {
                  s.setParticleDensity(opt.value)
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
        <h3>Camera and motion</h3>
        <SettingToggle
          label="Calm motion"
          note={motion.system ? 'On because your system asks to reduce motion.' : 'Gentler wind, snow and rides; the camera does not coast.'}
          on={calm}
          disabled={motion.system}
          onChange={s.setCalmMotion}
        />
        <SettingToggle
          label="Camera inertia"
          note={calm ? 'Off while calm motion is on.' : 'Gentle coast after panning or orbiting.'}
          on={s.cameraInertia && !calm}
          disabled={calm}
          onChange={s.setCameraInertia}
        />
        {/* a phone has nothing to scroll with; a tablet may have a mouse or touchpad attached */}
        {(!coarse || finePointer) && (
          <div className="hud-setting">
            <span>
              Wheel and touchpad scroll <b>{SCROLL_OPTIONS.find((o) => o.value === s.scrollMode)?.label.toLowerCase()}</b>
            </span>
            <div className="hud-seg" role="group" aria-label="Wheel and touchpad scroll">
              {SCROLL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="hud-seg-btn"
                  aria-pressed={s.scrollMode === opt.value}
                  onClick={(e) => {
                    s.setScrollMode(opt.value)
                    blurOnPointer(e)
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <small>{SCROLL_OPTIONS.find((o) => o.value === s.scrollMode)?.note}</small>
          </div>
        )}
        <SettingToggle
          label="Follow people when idle"
          note={`After ${TOUR_IDLE_S} quiet seconds the camera goes from person to person. Any input ends it.`}
          on={s.idleTour}
          onChange={s.setIdleTour}
        />
      </div>

      <div className="hud-settings-section">
        <h3>Captions</h3>
        <div className="hud-setting">
          <span>
            Caption size <b>{s.captionSize}</b>
          </span>
          <div className="hud-seg" role="group" aria-label="Caption size">
            {CAPTION_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="hud-seg-btn"
                aria-pressed={s.captionSize === opt.value}
                onClick={(e) => {
                  s.setCaptionSize(opt.value)
                  blurOnPointer(e)
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <SettingToggle
          label="High-contrast captions"
          note="Deep ink backing for crisp readability."
          on={s.highContrastCaptions}
          onChange={s.setHighContrastCaptions}
        />
      </div>

      <div className="hud-settings-section">
        <ResetSettings />
        <p className="hud-pamphlet-note">The clock keeps the hour it shows.</p>
      </div>
    </div>
  )
}
