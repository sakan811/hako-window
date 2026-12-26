import { Raycaster } from 'three'
import { LAYOUT } from './layout'
import { findPath } from './nav'
import { resolveMovement, useWorld, WORLD } from './store'
import { INTERIORS } from './interiors'
import { NPCS } from '../characters/npcData'
import { npcPoses } from '../characters/npcPoses'
import { ACTIVITIES, occupied } from '../interact/activities'
import { sim } from '../sim/core'
import { cat } from '../sim/cat'
import { dog } from '../sim/dog'
import { fastForward, simReport } from '../sim/director'
import { BEATS, fireBeat, type BeatId } from './events'
import { playSight, SIGHTS } from './sights'
import { dayClock, dayPhaseAt, dayPosition, useDayControl } from './daycycle'
import { enterInterior, enterSection, leaveInterior, leaveSection, rabbit, stepOut } from './rabbit'
import { SECTIONS, sectionAt } from './sections'
import { tour } from './tour'
import { marketPhase, marketTime, phaseClock, PHASE_SECONDS, skipMarketTo } from './phase'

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
  /** Render-clock seconds (three's elapsedTime), written by fx/EventFx every frame, for the clock hooks. */
  clockT: 0,
  /** Test aid: seconds of no input before the idle tour starts (ui/useIdleTour.ts). Null in normal runs. */
  tourIdleS: null as number | null,
  /** Screenshot aid: pin the last fireworks show / lantern cluster at this age (s), or a sky sight at this share (0..1) of its time, instead of letting it run. Null in normal runs. */
  hold: null as { fireworks?: number; lanterns?: number; sight?: number } | null,
  /** Incremented by CameraRig every frame, so a script can wait for N rendered frames. */
  frames: 0,
  /** The three.js scene, set by SceneProbe in App (dev only), for footprint audits. */
  scene: null as import('three').Scene | null,
  /** The live camera, for view / occlusion probes in the playtest scripts. */
  cam: null as import('three').Camera | null,
  /** The renderer's `info` (draw calls, triangles, geometries, textures), for the playtest --metrics numbers. */
  info: null as import('three').WebGLInfo | null,
  /** three's Raycaster constructor, so audit scripts can probe the scene without importing three. */
  Raycaster,
}

/** A script's typo must fail, not leave it looking at the wrong thing: throws unless `id` is one of `ids`, naming the nearest. */
function known<T extends string>(what: string, id: T, ids: readonly string[]): T {
  if (ids.includes(id)) return id
  const parts = String(id).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2)
  const near = ids.filter((k) => parts.some((w) => k.toLowerCase().includes(w)))
  throw new Error(`no ${what} "${id}"; ${near.length ? 'did you mean' : 'there are'}: ${(near.length ? near : ids).slice(0, 20).join(', ')}`)
}

if (import.meta.env.DEV) {
  Object.assign(window, {
    __hako: {
      store: useWorld,
      layout: LAYOUT,
      debug,
      findPath,
      resolveMovement,
      world: WORLD,
      npcs: NPCS,
      npcPoses,
      occupied,
      activities: ACTIVITIES,
      /** The people simulation: live state, a plain snapshot, and `ff(secs)` to run market time without drawing. */
      sim,
      cat,
      dog,
      simReport,
      ff: (secs: number) => {
        fastForward(secs, debug.clockT)
        return simReport()
      },
      /** Point the camera at (x, z), optionally with a zoom (6..120), yaw and pitch (radians). Releases any follow. */
      look: (x: number, z: number, zoom?: number, yaw?: number, pitch?: number) => {
        if (![x, z, zoom ?? 0, yaw ?? 0, pitch ?? 0].every(Number.isFinite)) throw new Error(`look(${[x, z, zoom, yaw, pitch].join(', ')}): not all numbers`)
        useWorld.getState().setWatching(null)
        debug.look = { x, z, zoom, yaw, pitch }
      },
      /** Enter a district rabbit hole (Layer 0 -> Layer 1). */
      enterSection: (id: Parameters<typeof enterSection>[0]) => enterSection(known('section', id, SECTIONS.map((s) => s.id))),
      /** Return from a district to the Layer 0 overview hub. */
      leaveSection: () => leaveSection(),
      /** Pop one rabbit-hole layer (Building -> District -> Overview). */
      stepOut: () => stepOut(),
      /** All districts metadata. */
      sections: SECTIONS,
      /** Which district owns a world point. */
      sectionAt,
      /** Go into a building (rabbit hole, by id from core/interiors.ts): the veil closes, the world hides, the camera drops in. Takes ~1.6 s of frames. */
      enter: (id: string) => enterInterior(known('room', id, INTERIORS.filter((d) => d.enterable).map((d) => d.id))),
      /** Climb back out to the front of the door. */
      leave: () => leaveInterior(),
      /** Rabbit-hole state: the building you are in ('' outside) and the transition phase. */
      rabbit,
      /** Follow an NPC by id (as clicking it does) and show its caption; null releases. */
      selectNpc: (id: string | null) => useWorld.getState().setWatching(id === null ? null : known('person', id, [...new Set([...NPCS.map((n) => n.id), ...sim.agents.keys()])])),
      /** The evening clock's beats (core/events.ts). */
      beats: BEATS,
      /** Fire one beat now (e.g. 'fireworks', 'lantern-release', 'hall-bell', 'phase-chime'). */
      fireBeat: (id: BeatId) => fireBeat(known('beat', id, BEATS.map((b) => b.id)), debug.clockT, marketPhase(debug.clockT)),
      /** The sights (core/sights.ts), and going to one by id as the guide's Events tab does. */
      sights: SIGHTS,
      playSight: (id: string) => {
        known('sight', id, SIGHTS.map((s) => s.id))
        const s = SIGHTS.find((x) => x.id === id)
        if (s) playSight(s, debug.clockT)
      },
      /** The guided tour (core/tour.ts): its stops, state and controls. */
      tour,
      /** Pin the fireworks show / lantern cluster at an age in seconds, or a sky sight at 0..1 of its time (headless frames are slow); null releases. */
      holdEvents: (h: { fireworks?: number; lanterns?: number; sight?: number } | null) => {
        debug.hold = h
      },
      /** Jump the market clock to `secs` into phase `phase` (0..2): schedules switch at once; beats in between do not fire. */
      skipToPhase: (phase: number, secs = 1) => skipMarketTo(phase, secs, debug.clockT),
      /** Freeze the market clock at `secs` into `phase` (slow headless frames would otherwise run a phase out); null releases. */
      pinPhase: (phase: number | null, secs = 10) => {
        phaseClock.pin = phase === null ? null : phase * PHASE_SECONDS + secs
      },
      /** Freeze the day / night cycle at u (0..1, six phases of 2/8/2/2/8/2 real hours: 0.08 evening, 0.25 night, 0.42 pre-dawn, 0.58 sunrise, 0.75 day, 0.92 golden hour); null releases. */
      pinDay: (u: number | null) => {
        dayClock.pin = u
        useDayControl.setState({ locked: u === null ? null : dayPhaseAt(u), synced: u === null && Math.abs(dayClock.offset) < 1e-6 })
      },
      /** Position in the day / night cycle (0..1). */
      dayAt: () => dayPosition(debug.clockT),
      /** Market phase and seconds into it. */
      phase: () => ({ phase: marketPhase(debug.clockT), secs: marketTime(debug.clockT) % PHASE_SECONDS }),
      /** Current camera focus, zoom, yaw and pitch, plus the followed NPC. */
      camera: () => ({ ...debug.camera, watching: useWorld.getState().watching }),
    },
  })
}
