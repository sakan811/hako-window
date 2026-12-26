/**
 * Camera commands from outside the canvas (the on-screen touch buttons in ui/Hud.tsx). CameraRig reads this every frame
 * and mutates nothing else here, so pressing a button never re-renders anything. `held` buttons act while pressed
 * (like the matching keys), `reset`, `snap`, `cycle`, `zoomTo` and `yawTo` are one-shots that CameraRig clears.
 */
export type CamButton = 'zoomIn' | 'zoomOut' | 'rotL' | 'rotR' | 'tiltUp' | 'tiltDown'

export const camInput = {
  held: new Set<CamButton>(),
  reset: false,
  /** -1 / +1: snap-orbit a quarter turn (like Z / X) */
  snap: 0 as -1 | 0 | 1,
  /** -1 / +1: follow the previous / next person (like [ / ]); CameraRig clears it */
  cycle: 0 as -1 | 0 | 1,
  /** ease to this zoom (desktop scale; phones scale it like their home zoom), 0 for none */
  zoomTo: 0,
  /** with zoomTo: only ever closer, never back out */
  zoomInOnly: false,
  /** turn to this yaw by the shortest way, null for none */
  yawTo: null as number | null,
  /** rad/s the camera orbits by itself (the guided tour while it stays at a stop); 0 for none */
  drift: 0,
  /** the visitor has moved the camera by hand (any key, button or gesture); the tour reads and clears it (core/tour.ts) */
  moved: false,
  /** snap the camera here at once, no easing (rabbit-hole moves: core/rabbit.ts); CameraRig applies and clears it */
  jump: null as { x: number; z: number; zoom?: number; yaw?: number; pitch?: number } | null,
}

/** The last touch tap: when, and the person it picked (null: none). CameraRig sets it on pointer up; the `click` that follows must not also open the building behind them. */
export const tapPick = { at: 0, id: null as string | null }
/** How long after a tap its `click` can still arrive (ms). */
export const TAP_CLICK_MS = 800
export const tapTookPerson = (): boolean => tapPick.id !== null && tapPick.at > 0 && performance.now() - tapPick.at < TAP_CLICK_MS
