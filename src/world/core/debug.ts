import { Raycaster } from 'three'
import { LAYOUT } from './layout'
import { findPath } from './nav'
import { resolveMovement, useWorld } from './store'
import { NPCS } from '../characters/npcData'
import { npcPoses } from '../characters/npcPoses'
import { ACTIVITIES, occupied } from '../interact/activities'

/** A camera move requested by a script; CameraRig applies it on its next frame (instantly, no easing) and clears it. */
export type LookRequest = { x: number; z: number; zoom?: number; yaw?: number; pitch?: number }

/**
 * Dev-only playtest hook (`window.__hako`), used by `.claude/skills/playtest/playtest.mjs` and the screenshot script.
 * Not installed in production builds. CameraRig consumes `debug.look` and keeps `debug.camera` current.
 */
export const debug = {
  /** Set by __hako.look(); CameraRig applies it on its next frame and clears it. */
  look: null as LookRequest | null,
  /** Live camera state, written by CameraRig every frame. */
  camera: { x: 0, z: 0, zoom: 0, yaw: 0, pitch: 0 },
  /** Incremented by CameraRig every frame, so a script can wait for N rendered frames. */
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
      activities: ACTIVITIES,
      /** Point the camera at (x, z), optionally with a zoom (6..120), yaw and pitch (radians). Releases any follow. */
      look: (x: number, z: number, zoom?: number, yaw?: number, pitch?: number) => {
        useWorld.getState().setWatching(null)
        debug.look = { x, z, zoom, yaw, pitch }
      },
      /** Follow an NPC by id (as clicking it does) and show its caption; null releases. */
      selectNpc: (id: string | null) => useWorld.getState().setWatching(id),
      /** Current camera focus, zoom, yaw and pitch, plus the followed NPC. */
      camera: () => ({ ...debug.camera, watching: useWorld.getState().watching }),
    },
  })
}
