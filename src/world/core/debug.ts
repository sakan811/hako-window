import { Raycaster } from 'three'
import { LAYOUT } from './layout'
import { findPath } from './nav'
import { resolveMovement, useWorld } from './store'
import { NPCS } from '../characters/npcData'
import { npcPoses } from '../characters/npcPoses'
import { ACTIVITIES, interactableWins, occupied } from '../interact/activities'

/**
 * Dev-only playtest hook (`window.__hako`), used by `.claude/skills/playtest/playtest.mjs`.
 * Not installed in production builds. Player consumes `debug.teleport`, CameraRig stays untouched.
 */
export const debug = {
  /** Set by __hako.teleport(); Player applies it on its next frame and clears it. */
  teleport: null as { x: number; z: number } | null,
  /** Incremented by Player every frame, so a script can wait for N rendered frames. */
  frames: 0,
  /** The three.js scene, set by SceneProbe in App (dev only), for footprint audits. */
  scene: null as import('three').Scene | null,
  /** three's Raycaster constructor, so audit scripts can probe the scene without importing three. */
  Raycaster,
}

if (import.meta.env.DEV) {
  Object.assign(window, {
    __hako: {
      store: useWorld,
      layout: LAYOUT,
      debug,
      findPath,
      resolveMovement,
      npcs: NPCS,
      npcPoses,
      occupied,
      interactableWins: () => interactableWins(useWorld.getState()),
      activities: ACTIVITIES,
      teleport: (x: number, z: number) => {
        debug.teleport = { x, z }
      },
    },
  })
}
