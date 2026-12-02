/** Analog stick input from touch controls: x right, y up (screen). Mutated by the joystick, read per frame by Player. */
export const stick = { x: 0, y: 0 }

/** Dialogue typewriter state: the HUD sets `done`; `finish` (set by the HUD) completes the current line instantly. */
export const typing: { done: boolean; finish: (() => void) | null } = { done: true, finish: null }
