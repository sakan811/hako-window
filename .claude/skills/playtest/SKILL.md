---
name: playtest
description: Playtest the world headlessly. Points the free camera at ~60 vantage points (orbited views, the whole case, cut-away interiors), screenshots each, and runs automated checks (console errors, activities NPCs cannot reach, overlapping colliders) plus a scripted logic suite for the camera, following NPCs and cut-aways. Use to hunt visual bugs or regressions across the whole map instead of panning with --keys.
---

# Playtest

```bash
node .claude/skills/playtest/playtest.mjs --audits --out <scratchpad>/au                 # every in-page audit, ~40 s (cold dev server included)
node .claude/skills/playtest/playtest.mjs --logic --no-shots --out <scratchpad>/lg       # scripted logic suite, about 4 min (exit 1 on failure)
node .claude/skills/playtest/playtest.mjs --out <scratchpad>/pt                          # full screenshot tour, 57 stops, 15-20 min (run in background)
node .claude/skills/playtest/playtest.mjs --only shrine,koi-pond --out ...               # a few stops
node .claude/skills/playtest/playtest.mjs --at 12,5[,zoom[,yaw]]                         # arbitrary point (look(x, z, zoom, yaw))
node .claude/skills/playtest/playtest.mjs --list                                         # stop names
node .claude/skills/playtest/playtest.mjs --audits --logic --keep-dev --out ...          # everything without screenshots in one boot
```

`--audits` is shorthand for `--checks-only --geometry --collision --zfight --invariants`; each flag also works alone
(`--collision --no-shots`, ...). Flags: `--size` (default 960x600 with screenshots, 640x400 without), `--dpr` (render
scale, default 1), `--zoom N` (camera zoom for stops that do not set their own; default 38), `--keep-dev` (leave a dev
server the script started running, so the next run skips Vite's cold start; it prints the pid to kill). Writes
`<stop>.png` and `report.json` (console errors/warnings per stop, camera state, fps, check results, and `world`: every
collider in world coordinates, activity spot and NPC route, for read-only agents to compute clearances from). Read the
PNGs with the Read tool. Timing per phase is printed on stderr as `[  12.3s] phase`.

**Why it is fast:** the render scale is pinned to 1x instead of App's auto 2x (4x fewer pixels per headless frame);
runs without screenshots use a smaller viewport; the in-page audits run first with rendering paused (a stubbed
`document.hidden` makes App set `frameloop="never"`, so no frame competes for the CPU), and rendering resumes for
`--logic` and the tour; the geometry audit raycasts only against meshes whose footprint covers the ray (an XZ grid),
which gives the same hits as testing every mesh. Waits are counted in rendered frames, never fixed delays.
Shared plumbing (dev server, chromium, page setup, frame waits) lives in `harness.mjs`, also used by `screenshot/shot.mjs`.

It relies on the dev-only hook `window.__hako` (`src/world/core/debug.ts`: store, layout, findPath,
`resolveMovement`, `npcs`, `npcPoses`, `activities`, `look(x, z, zoom?, yaw?, pitch?)`, `selectNpc(id)`, `camera()`,
`debug.frames`, `debug.scene`). Stops are the `STOPS` table in the script (`name: [x, z, zoom?, yaw?]`): add one when you
add a landmark, and an `-inside` stop at zoom 90 (past `CUTAWAY_ZOOM`) for every walk-in building. Zoomed-in stops wait
16 frames so the cut-away walls have dropped.
Use the `screenshotter` agent only for a single custom look; use this for sweeps.

See also: `/visual-hunt` (screenshot tour reviewed by Haiku agents), `/logic-hunt` (scripted suite + code audits), `/stress-test` (both, then fix and verify).

## Checks that must hold (the "boring" verifiers)

`--collision` and `--invariants` run in-page on the real scene and the real `resolveMovement`; no rendering needed.

- **Rail leaks** (`--collision`): every long thin bar at shin..chest height (fence rails) is sampled every 0.15 m along its
  centre line. A point where an NPC (radius 0.4) can stand is a gap they can cross, so it fails. Deliberately walkable railings
  (koi bridge) and reviewed minor fixtures live in the `ALLOW` list inside the script, with a reason. Add to it only after
  looking at the prop. It also prints "walkable solid" clusters (props whose footprint has no collider) as warnings.
- **Fuzz invariants** (`--invariants`, seeded so failures reproduce):
  random walks from open ground never end inside a collider or jump across one; colliders are not outside the world or
  exact duplicates; a flood fill from the hallway (`LAYOUT.cameraStart`) over the real movement code reaches all free ground (no sealed pocket of 3 m2+). The walkable area is still `WORLD`: NPCs walk it.
  Two INFO lines (random points resolved inside colliders, non-idempotent creases) are expected noise from sealed interiors.
- **Activity spots** (`--invariants`): every `ACTIVITIES` stand spot (benches: the exit spot) has >= 0.4 m edge clearance
  (distance - r) from every collider, and its target (tx, tz) differs from the stand spot. Fails with the activity id.
- **NPC routes** (`--logic`): every spot/waypoint of every route and schedule, and every straight leg between consecutive
  waypoints, keeps >= 0.4 m edge clearance from all colliders (NPCs' own body colliders excluded), and each point is
  reachable with `findPath` from the hallway. Every activity stand spot is reachable the same way (also in `report.checks.unreachable`).
- **Camera** (`--logic`): W / arrows pan screen-relative at several yaws, the focus stays inside `LAYOUT.diorama`,
  zooming far out frames the case, Home resets. **Watching**: `selectNpc` converges the focus on the NPC, the HUD caption
  shows their name and lines, Esc / a pan key release. **Cut-away**: pub, konbini and Xmas cottage drop their camera-side
  walls (counted as opaque meshes above 2.3 m on the camera side of the footprint) at zoom 100 and stand again at zoom 30.
  **Console**: the run ends with no console error.
- Needs `window.__hako.debug.scene` (set by `SceneProbe` in `App.tsx`, dev only).
- Add a rule here whenever a bug class is fixed, so it cannot come back: "be wild in the goal, boring in the check".
- Run long suites in the background without a short timeout. A killed browser reports every remaining test as FAIL.

## People simulation

`node .claude/skills/playtest/sim.mjs [--secs 540] [--verbose]` fast-forwards the market without drawing and checks what people did (conversations, purchases, audiences, games, meetings, stories, nobody frozen or overlapping, no unreachable goals). Run it after changing anything in `src/world/sim/`, NPC data, activities or colliders.

`node .claude/skills/playtest/telemetry.mjs [--secs 540]` measures bugs that happen over time as numbers (no video needed): the day clock rate against the render clock, per-step jumps in every light value over a sweep of the whole day, agent teleports / NaN / leaving the case each simulated second, and a scene census (objects, materials, lights). Run it after touching the clocks (`core/phase.ts`, `core/daycycle.ts`), the sim, or lighting. Only `syncMarketClock` (called once per frame from EventFx) may move the market clock; never call it with a local time.
