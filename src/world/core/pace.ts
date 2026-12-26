import { debug } from './debug'

/** Seconds after the last touch or key before a phone draws at the idle rate. */
const IDLE_AFTER_MS = 5000
/** Frame time of the idle rate (30 fps), less some slack for uneven refreshes: every 2nd frame at 60 Hz, 3rd at 90, 4th at 120. */
const IDLE_FRAME_MS = 1000 / 30 - 4
/** The camera counts as travelling above this speed on screen (px/s): more than following someone on foot at the closest zoom (1.5 m/s x 120). */
const TRAVEL_PX_S = 200
/** How long the full rate is kept once the camera has slowed down. */
const TRAVEL_HOLD_MS = 500
/** Turning, tilting or zooming by 1 moves the picture about this far (px): half a phone screen. */
const TURN_PX = 300
const INPUTS = ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel'] as const

/** Whether the last frame was drawn at the idle rate, for what counts frames instead of seconds (fx/Lighting.tsx). */
export const pace = { idle: false }

let awakeUntil = 0
let paced = false

const seen = { x: 0, z: 0, zoom: 1, yaw: 0, pitch: 0 }
/** How far the picture has moved (px) since the last call. */
function travelled(): number {
  const c = debug.camera
  const px =
    Math.hypot(c.x - seen.x, c.z - seen.z) * c.zoom + (Math.abs(c.yaw - seen.yaw) + Math.abs(c.pitch - seen.pitch) + Math.abs(c.zoom - seen.zoom) / (seen.zoom || 1)) * TURN_PX
  Object.assign(seen, c)
  return px
}

/**
 * Calls `draw` once per screen refresh while the visitor is doing something or the camera travels, else 30 times a second:
 * a market that is only watched need not drain a phone. Returns the function that stops it.
 */
export function startPacer(draw: (now: number) => void): () => void {
  let raf = 0
  let last = performance.now()
  awakeUntil = last + IDLE_AFTER_MS
  const wake = () => {
    awakeUntil = performance.now() + IDLE_AFTER_MS
  }
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const since = now - last
    const idle = now > awakeUntil
    if (idle && since < IDLE_FRAME_MS) return
    if (idle) paced = true
    pace.idle = idle
    last = now
    draw(now)
    if (since > 0 && travelled() / since > TRAVEL_PX_S / 1000) awakeUntil = Math.max(awakeUntil, now + TRAVEL_HOLD_MS)
  }
  raf = requestAnimationFrame(tick)
  for (const type of INPUTS) window.addEventListener(type, wake, { capture: true, passive: true })
  return () => {
    cancelAnimationFrame(raf)
    pace.idle = false
    for (const type of INPUTS) window.removeEventListener(type, wake, { capture: true })
  }
}

/**
 * Frame rates between which PerformanceMonitor (App.tsx) leaves the quality alone; it asks once per round of samples. A round
 * with idle frames in it says nothing about what the device could do, unless it did not even keep up with those.
 */
export function rateBounds(refreshRate: number): [lower: number, upper: number] {
  if (paced) {
    paced = false
    return [24, Infinity]
  }
  // drei's own default
  return refreshRate > 100 ? [60, 100] : [40, 60]
}
