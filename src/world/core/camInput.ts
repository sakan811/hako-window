/**
 * Camera commands from outside the canvas (the on-screen touch buttons in ui/Hud.tsx). CameraRig reads this every frame
 * and mutates nothing else here, so pressing a button never re-renders anything. `held` buttons act while pressed
 * (like the matching keys), `reset`, `snap`, `cycle` and `zoomTo` are one-shots that CameraRig clears.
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
}
