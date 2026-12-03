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
```

Flags: `--size 960x600`, `--zoom N` (wheel-in before the tour). Writes `<stop>.png` and `report.json`
(console errors/warnings per stop, nearby NPC/prompt, fps, check results). Read the PNGs with the Read tool.

It relies on the dev-only hook `window.__hako` (`src/world/core/debug.ts`: store, layout, findPath,
`teleport(x, z)`, `debug.frames`). Stops are the `STOPS` table in the script: add one when you add a landmark.
Use the `screenshotter` agent only for a single custom look; use this for sweeps.
