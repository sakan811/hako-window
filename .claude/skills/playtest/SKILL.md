---
name: playtest
description: Playtest the world headlessly. Points the free camera at about 140 vantage points (orbited views, the whole case, cut-away interiors), screenshots each, and runs automated checks (console errors, activities NPCs cannot reach, overlapping colliders) plus a scripted logic suite for the camera, following NPCs and cut-aways, and a phone UX/UI pass on emulated touch screens. Use to hunt visual bugs or regressions across the whole map instead of panning with --keys.
---

# Playtest

```bash
node .claude/skills/playtest/playtest.mjs --audits --out <scratchpad>/au                 # every in-page audit in all nine sections, about 1 min
node .claude/skills/playtest/playtest.mjs --logic --no-shots --out <scratchpad>/lg       # scripted logic suite, about 2 min (exit 1 on failure)
node .claude/skills/playtest/playtest.mjs --out <scratchpad>/pt                          # full screenshot tour, about 140 stops, 30-40 min (run in background)
node .claude/skills/playtest/playtest.mjs --only shrine,koi-pond --out ...               # a few stops
node .claude/skills/playtest/playtest.mjs --at 12,5[,zoom[,yaw]]                         # arbitrary point (look(x, z, zoom, yaw))
node .claude/skills/playtest/playtest.mjs --list                                         # stop names
node .claude/skills/playtest/playtest.mjs --audits --logic --keep-dev --out ...          # everything without screenshots in one boot, just over 2 min
node .claude/skills/playtest/playtest.mjs --audits --section prague,vienna --out ...     # only the sections you touched, about 20 s
```

**One section at a time.** The app mounts only the section you are in, and the overview hub has no colliders at all, so the
audits and the placement tests enter each section in turn and check only its own ground, people and activities. A section
that does not mount, or mounts without colliders, is an error, never a pass. Results are in `report.sections[id]`;
`report.checks` and `report.world` add them up (colliders carry a `section`).

**Splitting it** (optional; start `pnpm dev` first, at most 3 runs at once on 4 cores, each with its own `--out`): split the audits with
`--section` (`tokyo` / `london,hall` / `strasbourg,nuremberg` / `prague,vienna`) and the logic suite with `--tests '<regex>'`
(`'^(camera|movement|activities: every hobby)'` / `'^(watch|npcs: wanderers|controls)'` / `'rabbit: (pub|Esc|inside)'` /
`'rabbit: (xmas|warming|double)'` / `'rabbit: (konbini|flagship|tea)'`). The audits already include
the `npcs: spots` and `activities: every stand spot` tests, so those parts together are the whole suite.

`--audits` is shorthand for `--checks-only --geometry --collision --zfight --invariants`; each flag also works alone
(`--collision --no-shots`, ...). Flags: `--size` (default 960x600 with screenshots, 640x400 without), `--dpr` (render
scale, default 1), `--zoom N` (camera zoom for stops that do not set their own; default 38), `--keep-dev` (leave a dev
server the script started running, so the next run skips Vite's cold start; it prints the pid to kill). `--hour h` (hold the day clock at this
hour for the tour, e.g. 4.5). Writes `<stop>.png` and `report.json` (console errors/warnings per stop, camera state, fps, check results, and `world`: every
collider in world coordinates, activity spot and NPC route, for read-only agents to compute clearances from). Read the
PNGs with the Read tool. Timing per phase is printed on stderr as `[  12.3s] phase`.

**Why it is fast:** runs without screenshots turn the WebGL draw calls into no-ops (`draw: false` in `harness.mjs`; `--draw`
switches painting back on). Without a GPU a painted frame takes about 0.5 s, and that was nearly all of the run time; the scene,
sim, HUD and shader compile checks still run. Never use it where pixels or fps are the result. Also, the render scale is pinned to 1x instead of App's auto 2x (4x fewer pixels per headless frame);
runs without screenshots use a smaller viewport; the in-page audits run first with rendering paused (a stubbed
`document.hidden` makes App set `frameloop="never"`, so no frame competes for the CPU), and rendering resumes for
`--logic` and the tour; the geometry audit raycasts only against meshes whose footprint covers the ray (an XZ grid),
which gives the same hits as testing every mesh. Waits are counted in rendered frames, with at least 100 ms per frame.
Shared plumbing (dev server, chromium, page setup, frame waits) lives in `harness.mjs`, also used by `screenshot/shot.mjs`.

It relies on the dev-only hook `window.__hako` (`src/world/core/debug.ts`: store, layout, findPath,
`resolveMovement`, `npcs`, `npcPoses`, `activities`, `look(x, z, zoom?, yaw?, pitch?)`, `selectNpc(id)`, `camera()`,
`debug.frames`, `debug.scene`). Stops are the `STOPS` table in the script (`name: [x, z, zoom?, yaw?]`): add one when you
add a landmark, and an `-inside` stop at zoom 78 for every walk-in building (list it in `ROOMS`: the stop goes into the building first via `__hako.enter(id)`, waits for the loading card to finish, and climbs out again at the next outdoor stop). Zoomed-in stops wait
16 frames so the cut-away walls have dropped.
**Gotchas.** The app boots on the overview hub. The tour and `--at` open each stop's district (and room) first, district by district; in your own script do the same with `goTo(page, section, room)` from `harness.mjs`. The script hard-codes `http://localhost:5173/` and reuses any server already there: another dev server (for example from a different worktree) on that port makes the run test the wrong tree. Stop it first.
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
  exact duplicates; a flood fill from each section's largest open area over the real movement code reaches all free ground (no sealed pocket of 3 m2+). The walkable area is still `WORLD`: NPCs walk it.
  Two INFO lines (random points resolved inside colliders, non-idempotent creases) are expected noise from sealed interiors.
- **Activity spots** (`--invariants`): every `ACTIVITIES` stand spot (benches: the exit spot) has >= 0.4 m edge clearance
  (distance - r) from every collider, and its target (tx, tz) differs from the stand spot. Fails with the activity id.
- **NPC routes** (`--audits` and `--logic`): every spot/waypoint of every route and schedule, and every straight leg between consecutive
  waypoints (a wander route loops, so the leg from the last point back to the first counts too), keeps >= 0.4 m edge clearance from all colliders (NPCs' own body colliders excluded), and each point is
  reachable with `findPath` from the section's open ground. Residents who never leave a solid landmark room (no `roams`) are skipped, and sellers may stand up to 2.2 m from reachable ground. Every activity stand spot is reachable the same way (also in `report.checks.unreachable`).
- **Camera** (`--logic`): W / arrows pan screen-relative at several yaws, the focus stays inside `LAYOUT.diorama`,
  a drag on the overview moves the case and zooming out centres it again, zooming far out frames the case, Home resets to the framing of the layer you are on (hub or section). **Watching**: `selectNpc` converges the focus on the NPC, the HUD caption
  shows their name and lines, Esc / a pan key release. **Rabbit holes** (`rabbit:` tests): buildings stay closed from outside at any zoom; going in hides the rest of the world, drops the camera-side
  walls (counted as opaque meshes above 2.3 m on the camera side of the footprint), stepping out shows the world and the building again, I / Esc go in and out, and the camera stays on the room table.
  **Console**: the run ends with no console error.
- Needs `window.__hako.debug.scene` (set by `SceneProbe` in `App.tsx`, dev only).
- Add a rule here whenever a bug class is fixed, so it cannot come back: "be wild in the goal, boring in the check".
- Run long suites in the background without a short timeout. A killed browser reports every remaining test as FAIL.

## Phone UX / UI

```bash
node .claude/skills/playtest/phone.mjs --out <scratchpad>/ph                 # 7 phone sizes, portrait and landscape, ~90 s each on a GPU (~5 min without: run one device per process)
node .claude/skills/playtest/phone.mjs --only p320,l844 --no-shots               # same steps and audits, nothing painted: under 2 min a device without a GPU
node .claude/skills/playtest/phone.mjs --only p320,l844 --out <scratchpad>/ph
```

Run it after touching `src/ui/`, `characters/CameraRig.tsx`, `core/camInput.ts` or `fx/PhotoMode.tsx`. Devices are
`p320 p360 p375 p390 p430` (portrait) and `l667 l844` (landscape), with real touch events. It walks the gesture card,
the dock sheets (close button, scrim, swipe), following a person and the caption, the view pad, recenter, pan / pinch /
twist / tilt / double-tap / tap-to-follow, photo mode (saving through a stand-in share sheet) and the card from
Settings. Each screen is audited for touch targets under 44 px, covered, off-screen or overlapping controls, clipped or
tiny text and page scroll. Exit 1 on any failure; screenshots and `report.json` go to `--out` (default
`/tmp/hako-phone`). The audit cannot judge what reads badly, so look at the PNGs too. Emulation only: iOS Safari,
notch insets and the real share sheet need a device.

## People simulation

`node .claude/skills/playtest/sights.mjs [--only clock,mochi] [--shots DIR]` picks every event in `core/sights.ts` as the settings panel does and checks that the camera gets there, it begins and people come (about a minute; `--shots` draws each one, about 40 s each). Restart the dev server after editing `src/`: it imports modules by path and a hot reload leaves two copies.

`node .claude/skills/playtest/newyear.mjs` fakes the visitor's clock and checks which nights are counted down and which midnight
rings (New Year, Christmas, the nights around them, a mode left on). Run it after touching `core/season.ts`, `newYear.ts`, `christmas.ts` or `events.ts`.

`node .claude/skills/playtest/tour.mjs [--only pub,shrine] [--shots DIR] [--size 1280x720] [--part 1/2] [--url http://localhost:5173]` checks the guided tour (`core/tour.ts`, `tourStops.ts`): every named area and room has a stop, it reaches each one by itself, and it waits when the visitor takes the camera (about 2 minutes headless without a GPU; exit 1 on failure). `--shots` draws each stop instead, about 8 s each (split with `--part`), and skips the coverage and waiting checks; `--only` also skips the waiting checks. Run it after adding a named area or room, or changing the tour.

`node .claude/skills/playtest/sim.mjs [--section tokyo] [--secs 540] [--verbose]` fast-forwards the market without drawing, once inside each of the nine sections with its colliders loaded (three at a time, about 2.5 min; one section about 40 s), and checks what people did (conversations, purchases, audiences, games, meetings, stories, nobody frozen, overlapping or inside a prop, no unreachable goals). Run it after changing anything in `src/world/sim/`, NPC data, activities or colliders.

`node .claude/skills/playtest/telemetry.mjs [--secs 540]` measures bugs that happen over time as numbers (no video needed): the day clock rate against the render clock, per-step jumps in every light value over a sweep of the whole day, agent teleports / NaN / leaving the case each simulated second, and a scene census (objects, materials, lights). Run it after touching the clocks (`core/phase.ts`, `core/daycycle.ts`), the sim, or lighting. Only `syncMarketClock` (called once per frame from EventFx) may move the market clock; never call it with a local time.

## Fast numeric tour (no PNGs, no image review)
`node .claude/skills/playtest/playtest.mjs --fast --metrics --no-png --size 640x400 [--only a,b]` prints one table row per stop and stores the same numbers in `report.json`:
fps, `luma` (mean brightness 0..1), `dark` / `hot` (share of near-black / blown-out pixels), `edgeLuma`, `calls` / `tris` (renderer load for one whole frame, all passes), `npcsNear` (people within 14 m of the focus), and `outliers` (dark > 50 %, hot > 15 % or luma < 0.08). The HUD is in the frame, so `hot` has a ~0.09 floor. Compare runs against each other; open PNGs (drop `--no-png`) only for stops the numbers flag. About 3x faster per stop than the full tour (2 settle frames instead of 7, 6 instead of 16 when zoomed in, no extra wait, no PNG write or review agents).

## World dump (the map as data)
`node .claude/skills/playtest/world.mjs [--out FILE] [--cell 2]` (about 40 s, no screenshots) writes the live world as one ~55 KB JSON, default `/tmp/hako-world.json`: `bounds` (WORLD clamp, diorama), `layout` (LAYOUT verbatim), `colliders` as `[id, x, z, r]`, `activities`, `npcs` (live x / z, hobbies, route kinds), a `heightmap` (top y of everything drawn per `cell` m, rows are z from `zMin`, columns are x from `xMin`; the glass top at y 30 shows up) and `scene` counts (meshes, instanced, triangles, geometries, materials). Read it instead of the source when reasoning about placement, clearances or density.

## Views from every angle and animation, as data
`node .claude/skills/playtest/views.mjs [--yaws 4] [--anim] [--only case,hallway,london,tokyo,pub-in,konbini-in,cottage-in] [--out FILE]` (about 15 s per view headless; 8 orbit angles for `case`, `--yaws` for the rest; it opens the district or room each view belongs to, and `case` is the overview hub, where nobody is drawn) writes `/tmp/hako-views.json` and prints a table. Per view: frame brightness (`luma`, `dark`, `hot`, `edgeLuma`), renderer load (`calls`, `tris`), `npcsOn` (people drawn in the frustum), `npcsHidden` (no clear ray from the camera to their head) and `occluders` (`[x, z, topY, people hidden]`: the trees, walls and roofs hiding people from that angle). `--anim` samples 10 rendered frames at the last district view of the run (`animation.at`) and lists every cluster of objects that moved or rotated (`movingObjects`: x, z, mesh count, travel and rotation per sample: swinging signs, wheels, smoke, lamps) and each person's movement (`people`: distance, moving flag, yaw change). Use it with `world.mjs` (static layout, colliders, heightmap) so a model knows both what the world looks like from each side and what is alive in it.
