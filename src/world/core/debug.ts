import { LAYOUT } from './layout'
import { findPath } from './nav'
import { useWorld } from './store'

/**
 * Dev-only playtest hook (`window.__hako`), used by `.claude/skills/playtest/playtest.mjs`.
 * Not installed in production builds. Player consumes `debug.teleport`, CameraRig stays untouched.
 */
export const debug = {
  /** Set by __hako.teleport(); Player applies it on its next frame and clears it. */
  teleport: null as { x: number; z: number } | null,
  /** Incremented by Player every frame, so a script can wait for N rendered frames. */
  frames: 0,
}

if (import.meta.env.DEV) {
  Object.assign(window, {
    __hako: {
      store: useWorld,
      layout: LAYOUT,
      debug,
      findPath,
      teleport: (x: number, z: number) => {
        debug.teleport = { x, z }
      },
    },
  })
}
