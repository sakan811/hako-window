---
name: playtest
description: Playtest the world headlessly. Points the free camera at about 140 vantage points (orbited views, the whole case, cut-away interiors), screenshots each, and runs automated checks (console errors, activities NPCs cannot reach, overlapping colliders) plus a scripted logic suite for the camera, following NPCs and cut-aways, and a phone UX/UI pass on emulated touch screens. Use to hunt visual bugs or regressions across the whole map instead of panning with --keys.
---

# Playtest

```bash
node .claude/skills/playtest/playtest.mjs --audits --section prague,vienna --out <scratchpad>/au   # the sections you touched, about 20 s; all nine without --section, about 1 min
node .claude/skills/playtest/playtest.mjs --logic --no-shots --out <scratchpad>/lg                 # scripted logic suite, about 2 min (exit 1 on failure)
node .claude/skills/playtest/playtest.mjs --audits --logic --keep-dev --out <scratchpad>/all       # both in one boot, no screenshots
node .claude/skills/playtest/playtest.mjs --only shrine,koi-pond --out <scratchpad>/pt             # screenshots of a few stops; names with --list
node .claude/skills/playtest/playtest.mjs --at 12,5,60 --out <scratchpad>/pt                       # any point: x,z[,zoom[,yaw]]
node .claude/skills/playtest/playtest.mjs --out <scratchpad>/pt                                    # full tour, about 140 stops, 30-40 min: run it in the background
```

The run prints failures only; `--verbose` adds the harmless rest (steps, small floats, walkable solids). Everything is in
`report.json`: console errors per stop, `sections[id]`, and `world`, which has every collider, activity spot and NPC route in
world coordinates. Query it with `jq` or `node -e`; do not open it whole. Other flags: `--help`.

## Which script answers what

| Question | Script (all in `.claude/skills/playtest/`) |
| --- | --- |
| Void, floating solids, rail leaks, z-fights, blocked people | `playtest.mjs --audits` |
| Camera, following, rooms, keys | `playtest.mjs --logic` (`--tests '<regex>'` for some of them) |
| What people do over two evenings | `sim.mjs --section tokyo` |
| Touch layout on phones | `phone.mjs --only p320,l844 --no-shots` |
| Guided tour | `tour.mjs` |
| Events a visitor can pick | `sights.mjs` |
| Which midnights ring | `newyear.mjs` |
| Clocks, light jumps, teleports | `telemetry.mjs` |
| The map as data (layout, colliders, heights) | `world.mjs` |
| Brightness, load and hidden people per angle | `views.mjs`, or `playtest.mjs --fast --metrics --no-png` |

When to run each, what it checks and how to split it over processes: [`reference.md`](reference.md), one section per script.

## Gotchas
- **One section is mounted at a time** and the overview hub has no colliders. The scripts enter each section themselves; in your own use `goTo(page, section, room)` from `harness.mjs`.
- **Port 5173:** a server already there is reused, even one from another worktree, and then the run tests the wrong tree. Stop it first.
- Nothing is painted without screenshots: never judge pixels or fps from such a run (`--draw` paints).
- Waits are counted in rendered frames, not wall-clock time.

## Changing it
In-page audits are in `audits/` (one per file, self-contained: they run in the browser), the logic suite in `logic.mjs`, the
tour stops in `stops.mjs`; `playtest.mjs` runs them and writes the report. Add a stop for a landmark and an `-inside` stop for a
walk-in building. When you fix a bug, add the check that would have caught it. A new flag goes in the comment at the top of the
script, or it is refused.

See also: `/visual-hunt` (tour reviewed by Haiku agents), `/logic-hunt` (suite plus code audits), `/stress-test` (both, then fix).
