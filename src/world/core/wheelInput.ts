/**
 * Reads `wheel` events for CameraRig. Browsers send the same event for a notched mouse wheel, a two-finger touchpad
 * scroll and a touchpad pinch (as Ctrl + wheel) and never say which, so the device is guessed from the numbers. The guess
 * holds for one burst (a swipe with its momentum), and Settings can overrule it (`scrollMode`).
 */
export type ScrollMode = 'auto' | 'pan' | 'zoom'
/** pinch: follow the fingers; zoom: ease there; pan / orbit: dx, dy are how far the view is pushed (screen px). */
export type WheelAction = 'pinch' | 'zoom' | 'pan' | 'orbit'
type Device = 'wheel' | 'touchpad'

/** Events closer together than this (ms) belong to one swipe. */
const BURST_MS = 180
/** A first event smaller than this (px) is a touchpad; one notch of a mouse wheel is larger. */
const SMALL_PX = 50
/** One slow notch of a mouse wheel on macOS. */
const MAC_NOTCH = 4.000244140625

/** Sure signs of a notched mouse wheel. */
function isNotch(e: WheelEvent): boolean {
  if (e.deltaMode !== 0) return true
  const d = Math.abs(e.deltaY || e.deltaX)
  if (d === 0) return false
  if (d % MAC_NOTCH === 0) return true
  // the old wheelDelta counts 120 a notch; touchpads report 3 x the pixels there, which can also land on 120
  const old = e as WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number }
  const w = Math.abs((e.deltaY ? old.wheelDeltaY : old.wheelDeltaX) ?? 0)
  return w > 0 && w % 120 === 0 && Math.abs(w - 3 * d) > 1
}

export function createWheelReader() {
  // the last device seen, which settles the events that could be either
  let device: Device = 'wheel'
  let lastT = -Infinity
  let shift = false
  // `first`: a new burst; `travel`: px since it began
  const out = { action: 'zoom' as WheelAction, dx: 0, dy: 0, first: false, travel: 0 }

  return (e: WheelEvent, mode: ScrollMode) => {
    // read before the deltas: Firefox reports lines only to pages that ask
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 240 : 1
    const dx = e.deltaX * unit
    const dy = e.deltaY * unit
    const notch = isNotch(e)
    out.first = e.timeStamp - lastT > BURST_MS
    lastT = e.timeStamp
    if (out.first) {
      out.travel = 0
      // Shift counts from the start of a swipe: letting go of it must not turn the momentum into a pan
      shift = e.shiftKey
      if (notch) device = 'wheel'
      else if (Math.abs(dx) + Math.abs(dy) < SMALL_PX) device = 'touchpad'
    }
    // only a touchpad moves on both axes at once
    if (!notch && dx !== 0 && dy !== 0) device = 'touchpad'
    out.travel += Math.hypot(dx, dy)
    out.dx = -dx
    out.dy = -dy
    if (e.ctrlKey || e.metaKey) out.action = e.ctrlKey && !notch && Math.abs(dy) < SMALL_PX ? 'pinch' : 'zoom'
    else if (shift) {
      out.action = 'orbit'
      // a wheel has one axis, and Shift moves it to x in some browsers only: always turn
      if (device === 'wheel') {
        out.dx = -(dx || dy)
        out.dy = 0
      }
    } else if (mode === 'auto') out.action = device === 'touchpad' || dy === 0 ? 'pan' : 'zoom'
    else out.action = mode
    return out
  }
}
