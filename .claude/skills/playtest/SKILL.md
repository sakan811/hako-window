---
name: playtest
description: Playtest the world headlessly. Teleports the player to ~50 vantage points, screenshots each, and runs automated checks (console errors, unreachable interactables, overlapping colliders). Use to hunt visual bugs or regressions across the whole map instead of walking with --keys.
---

# Playtest

```bash
node .claude/skills/playtest/playtest.mjs --out <scratchpad>/pt            # full tour, ~5 min headless
node .claude/skills/playtest/playtest.mjs --only shrine,koi-pond --out ... # a few stops
node .claude/skills/playtest/playtest.mjs --at 12,5                        # arbitrary point
node .claude/skills/playtest/playtest.mjs --checks-only                    # no screenshots, seconds
node .claude/skills/playtest/playtest.mjs --list                           # stop names
node .claude/skills/playtest/playtest.mjs --logic --no-shots               # scripted gameplay/logic suite (exit 1 on failure)
node .claude/skills/playtest/playtest.mjs --collision --no-shots           # footprint audit: can the player walk through fence rails / solid props?
node .claude/skills/playtest/playtest.mjs --invariants --no-shots          # seeded fuzz: movement never tunnels, no sealed pockets, colliders sane
node .claude/skills/playtest/playtest.mjs --zfight --no-shots              # coplanar flat surfaces (< 8 mm apart) that would flicker
node .claude/skills/playtest/playtest.mjs --logic --collision --invariants --zfight --no-shots   # everything without screenshots, ~3 min
```

Flags: `--size 960x600`, `--zoom N` (wheel-in before the tour). Writes `<stop>.png` and `report.json`
(console errors/warnings per stop, nearby NPC/prompt, fps, check results). Read the PNGs with the Read tool.

It relies on the dev-only hook `window.__hako` (`src/world/core/debug.ts`: store, layout, findPath,
`resolveMovement`, `npcs`, `teleport(x, z)`, `debug.frames`). Stops are the `STOPS` table in the script: add one when you add a landmark.
Use the `screenshotter` agent only for a single custom look; use this for sweeps.

See also: `/visual-hunt` (screenshot tour reviewed by Haiku agents), `/logic-hunt` (scripted suite + code audits), `/stress-test` (both, then fix and verify).

## Checks that must hold (the "boring" verifiers)

`--collision` and `--invariants` run in-page on the real scene and the real `resolveMovement`; no rendering needed.

- **Rail leaks** (`--collision`): every long thin bar at shin..chest height (fence rails) is sampled every 0.15 m along its
  centre line. A point where the player can stand is a gap they can cross, so it fails. Deliberately walkable railings
  (koi bridge) and reviewed minor fixtures live in the `ALLOW` list inside the script, with a reason. Add to it only after
  looking at the prop. It also prints "walkable solid" clusters (props whose footprint has no collider) as warnings.
- **Fuzz invariants** (`--invariants`, seeded so failures reproduce):
  random walks from open ground never end inside a collider or teleport across one; colliders are not outside the world or
  exact duplicates; a flood fill over the real movement code reaches all free ground (no sealed pocket of 3 m2+).
  Two INFO lines (random points resolved inside colliders, non-idempotent creases) are expected noise from sealed interiors.
- **Activity spots** (`--invariants`): every `ACTIVITIES` stand spot (benches: the exit spot) has >= 0.4 m edge clearance
  (distance - r) from every collider, and its target (tx, tz) differs from the stand spot. Fails with the activity id.
- **NPC routes** (`--logic`): every spot/waypoint and every straight leg between consecutive waypoints keeps >= 0.4 m edge
  clearance from all colliders (idle NPCs' own body colliders excluded), and each point is reachable from spawn.
- Needs `window.__hako.debug.scene` (set by `SceneProbe` in `App.tsx`, dev only).
- Add a rule here whenever a bug class is fixed, so it cannot come back: "be wild in the goal, boring in the check".
- Run long suites in the background without a short timeout. A killed browser reports every remaining test as FAIL.
