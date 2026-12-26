import { yearBeginning } from '../world/core/newYear'
import { useWorld } from '../world/core/store'

/** From here on the seconds are shown large, one by one. */
const LAST_SECONDS = 10

/** The last minute of the year (core/events.ts `stepCountdown`), then the greeting. Its own component, so only it re-renders each second. */
export function Countdown() {
  const left = useWorld((s) => s.countdown)
  // announced once as it begins; the greeting reaches screen readers through the whisper (ui/Hud.tsx)
  return (
    <>
      <p className="hud-sr" role="status">
        {left ? 'The last minute of the year is being counted down.' : ''}
      </p>
      {left !== null && (
        <div className={`hud-card hud-countdown${left <= LAST_SECONDS ? ' is-last' : ''}`} aria-hidden="true">
          {left === 0 ? (
            <>
              <strong className="hud-countdown-greeting">Happy New Year</strong>
              <span>{yearBeginning()}</span>
            </>
          ) : (
            <>
              <span>{yearBeginning()} begins in</span>
              <strong key={left <= LAST_SECONDS ? left : 'minute'}>{left <= LAST_SECONDS ? left : left === 60 ? '1:00' : `0:${left}`}</strong>
            </>
          )}
        </div>
      )}
    </>
  )
}
